import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { Section } from '../components/Section'
import { asset, importSources } from '../site'
import { useReducedMotion } from '../useMotion'

type Source = (typeof importSources)[number]['name']
type Page = { title: string; tint: string }
type Folder = { name: string; pages: Page[] }

/**
 * A sketch of what Flare's importer (`Sources/Engine/BrowserImporter.swift`) makes: each browser becomes one Space
 * named "<browser> Bookmarks", with its top-level bookmark folders pinned inside. The pages are examples.
 */
const library: Record<Source, { space: string; folders: Folder[] }> = {
  Safari: {
    space: 'Safari Bookmarks',
    folders: [
      {
        name: 'Favorites Bar',
        pages: [
          { title: 'Wikipedia', tint: '#6b6b6b' },
          { title: 'Are.na', tint: '#1a1a1a' },
          { title: 'Apple Maps', tint: '#3a8f4b' },
        ],
      },
      {
        name: 'Reading List',
        pages: [
          { title: 'How to read a paper', tint: '#b3122e' },
          { title: 'Astronomy Picture of the Day', tint: '#0b3d91' },
        ],
      },
    ],
  },
  Chrome: {
    space: 'Google Chrome Bookmarks',
    folders: [
      {
        name: 'Bookmarks Bar',
        pages: [
          { title: 'GitHub', tint: '#24292f' },
          { title: 'Figma', tint: '#a259ff' },
          { title: 'Calendar', tint: '#1a73e8' },
        ],
      },
      { name: 'Other Bookmarks', pages: [{ title: 'MDN Web Docs', tint: '#15141a' }] },
    ],
  },
  Firefox: {
    space: 'Firefox Bookmarks',
    folders: [
      {
        name: 'Bookmarks Toolbar',
        pages: [
          { title: 'Hacker News', tint: '#ff6600' },
          { title: 'OpenStreetMap', tint: '#5f9e52' },
        ],
      },
      { name: 'Bookmarks Menu', pages: [{ title: 'Recipes', tint: '#c2410c' }] },
    ],
  },
  Brave: {
    space: 'Brave Bookmarks',
    folders: [
      {
        name: 'Bookmarks Bar',
        pages: [
          { title: 'Teenage Engineering', tint: '#111111' },
          { title: 'NASA', tint: '#0b3d91' },
          { title: 'Spotify', tint: '#1a9e4b' },
        ],
      },
    ],
  },
}
const pageCount = (name: Source) =>
  library[name].folders.reduce((sum, folder) => sum + folder.pages.length, 0)
const logo = (name: Source) => asset(importSources.find((s) => s.name === name)!.logo)
const behind = ['Passwords', 'Cookies', 'Extensions', 'History']
const DOT = 34 // footer dot pitch in px, matches .import-dots button width + gap

export function Move() {
  const reduced = useReducedMotion()
  const [picked, setPicked] = useState<Source[]>([])
  const [active, setActive] = useState(0) // 0 is Home; 1… are the imported Spaces
  const [drag, setDrag] = useState(0) // live swipe offset in px
  const [dropping, setDropping] = useState<Source | null>(null) // a chip being dragged
  const [over, setOver] = useState(false) // …and over the sidebar
  const [nudge, setNudge] = useState(0) // replays the "stays behind" wiggle
  const [said, setSaid] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const flyFrom = useRef<{ name: Source; rect: DOMRect } | null>(null)
  const chips = useRef(new Map<Source, HTMLButtonElement>())
  const spaces = picked.length + 1

  const go = (index: number) => {
    setActive(Math.max(0, Math.min(spaces - 1, index)))
    setDrag(0)
  }
  const add = (name: Source, from?: DOMRect) => {
    if (picked.includes(name)) return
    const chip = chips.current.get(name)
    if (from || chip) flyFrom.current = { name, rect: from ?? chip!.getBoundingClientRect() }
    setPicked((p) => [...p, name])
    setActive(picked.length + 1)
    setDrag(0)
    setNudge((n) => n + 1)
    setSaid(
      `${library[name].space} added: ${library[name].folders.length} folders, ${pageCount(name)} pages.`,
    )
  }
  const remove = (name: Source) => {
    const at = picked.indexOf(name) + 1
    setPicked((p) => p.filter((n) => n !== name))
    setActive((a) => (a === at ? at - 1 : a > at ? a - 1 : a))
    setSaid(`${library[name].space} removed.`)
  }
  const toggle = (name: Source) => (picked.includes(name) ? remove(name) : add(name))

  // The picked browser flies into its new Space's dot in the sidebar footer, and the dot pops.
  useLayoutEffect(() => {
    const from = flyFrom.current
    flyFrom.current = null
    if (!from || reduced || !('animate' in Element.prototype)) return
    const dot = panel.current?.querySelector<HTMLElement>(`[data-dot="${from.name}"]`)
    if (!dot) return
    const to = dot.getBoundingClientRect()
    const bird = document.createElement('img')
    bird.src = logo(from.name)
    bird.alt = ''
    bird.className = 'import-bird'
    document.body.append(bird)
    const x0 = from.rect.left + 10
    const y0 = from.rect.top + from.rect.height / 2 - 12
    const x1 = to.left + to.width / 2 - 12
    const y1 = to.top + to.height / 2 - 12
    const lift = Math.min(y0, y1) - 80
    dot.style.opacity = '0'
    bird
      .animate(
        [
          { transform: `translate(${x0}px, ${y0}px) scale(1)` },
          {
            transform: `translate(${(x0 + x1) / 2}px, ${lift}px) scale(1.6) rotate(-14deg)`,
            offset: 0.45,
          },
          { transform: `translate(${x1}px, ${y1}px) scale(0.7) rotate(0deg)` },
        ],
        { duration: 680, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
      )
      .finished.catch(() => undefined)
      .then(() => {
        bird.remove()
        dot.style.opacity = ''
        dot.animate(
          [{ transform: 'scale(0.6)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
          { duration: 460, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' },
        )
      })
  }, [picked, reduced])

  // Swipe between Spaces: drag with a pointer or finger, or swipe with two fingers on a trackpad.
  const swipe = useRef<{ x: number; y: number; t: number; id: number; axis?: 'x' | 'y' } | null>(
    null,
  )
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button, summary')) return
    swipe.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId }
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipe.current
    if (!s || s.id !== e.pointerId) return
    let dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (!s.axis) {
      if (Math.hypot(dx, dy) < 6) return
      s.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (s.axis === 'x') e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (s.axis !== 'x') return
    if ((active === 0 && dx > 0) || (active === spaces - 1 && dx < 0)) dx *= 0.3 // rubber band
    setDrag(dx)
  }
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipe.current
    swipe.current = null
    if (!s || s.id !== e.pointerId || s.axis !== 'x') return
    const dx = e.clientX - s.x
    const width = viewport.current?.clientWidth ?? 300
    const fast = Math.abs(dx) / Math.max(1, e.timeStamp - s.t) > 0.45
    if (Math.abs(dx) > width * 0.22 || (fast && Math.abs(dx) > 24)) go(active + (dx < 0 ? 1 : -1))
    else setDrag(0)
  }
  useEffect(() => {
    const node = viewport.current
    if (!node) return
    let sum = 0
    let locked = false
    let timer = 0
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      if (locked) return
      sum += e.deltaX
      window.clearTimeout(timer)
      timer = window.setTimeout(() => (sum = 0), 160)
      if (Math.abs(sum) > 50) {
        setActive((a) => Math.max(0, Math.min(spaces - 1, a + (sum > 0 ? 1 : -1))))
        sum = 0
        locked = true
        window.setTimeout(() => (locked = false), 480)
      }
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [spaces])
  const onKey = (e: KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 }
    if (!(e.key in moves)) return
    e.preventDefault()
    go(active + moves[e.key])
  }

  // Drag a browser onto the sidebar to import it. A press without movement stays an ordinary click.
  const press = useRef<{ name: Source; x: number; y: number; moved: boolean } | null>(null)
  const inPanel = (x: number, y: number) => {
    const r = panel.current!.getBoundingClientRect()
    return x > r.left && x < r.right && y > r.top && y < r.bottom
  }
  const chipDown = (name: Source) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || e.pointerType === 'touch' || picked.includes(name)) return
    press.current = { name, x: e.clientX, y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const chipMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current
    if (!p) return
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) return
    if (!p.moved) {
      p.moved = true
      setDropping(p.name)
      go(0)
    }
    const at = `translate(${e.clientX - 22}px, ${e.clientY - 22}px)`
    if (ghost.current) ghost.current.style.transform = at
    else requestAnimationFrame(() => ghost.current && (ghost.current.style.transform = at))
    setOver(inPanel(e.clientX, e.clientY))
  }
  const endDrag = () => {
    press.current = null
    setDropping(null)
    setOver(false)
  }
  const chipUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current
    if (!p?.moved) {
      press.current = null
      return
    }
    endDrag()
    if (inPanel(e.clientX, e.clientY))
      add(p.name, new DOMRect(e.clientX - 22, e.clientY - 22, 44, 44))
    // The click that follows a drag must not toggle the browser again.
    const button = e.currentTarget
    const swallow = (c: Event) => c.stopPropagation()
    button.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => button.removeEventListener('click', swallow, { capture: true }), 0)
  }

  const total = picked.reduce((sum, name) => sum + pageCount(name), 0)
  return (
    <Section
      id="move"
      mark="§2"
      label="Moving in"
      fact="Safari · Chrome · Firefox · and more"
      title="Bring your Spaces with you."
    >
      <p className="lede">
        Bring your bookmarks over from Safari, Chrome, Firefox, Brave, Edge, Vivaldi, Opera or Zen.
        Each browser becomes a Space. Passwords, cookies, extensions and history stay behind.
      </p>
      <div className="import-demo">
        <div>
          <p className="import-ask">
            Tap a browser, or drag it onto the sidebar. Then swipe between your Spaces.
          </p>
          <ul className="sources" aria-label="Browsers you can import from">
            {importSources.map((source) => (
              <li key={source.name}>
                <button
                  type="button"
                  ref={(el) => {
                    if (el) chips.current.set(source.name, el)
                  }}
                  aria-pressed={picked.includes(source.name)}
                  className={dropping === source.name ? 'lifting' : undefined}
                  onClick={() => toggle(source.name)}
                  onPointerDown={chipDown(source.name)}
                  onPointerMove={chipMove}
                  onPointerUp={chipUp}
                  onPointerCancel={endDrag}
                  onDragStart={(e) => e.preventDefault()}
                >
                  <img
                    src={asset(source.logo)}
                    alt=""
                    width="24"
                    height="24"
                    loading="lazy"
                    draggable={false}
                  />
                  <span>{source.name}</span>
                  <svg className="source-tick" viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M2.5 6.5l2.2 2.2 4.8-5" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
          <div className="import-behind">
            <span className="import-behind-label">Stays behind</span>
            <ul key={nudge} className={nudge ? 'nudged' : undefined}>
              {behind.map((thing, i) => (
                <li key={thing} style={{ '--i': i } as CSSProperties}>
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M3.5 5.5V4a2.5 2.5 0 0 1 5 0v1.5M2.5 5.5h7v5h-7z" />
                  </svg>
                  {thing}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div
          ref={panel}
          className={`import-space${over ? ' over' : ''}${dropping ? ' awaiting' : ''}`}
        >
          <p className="visually-hidden" aria-live="polite">
            {said}
          </p>
          <div
            ref={viewport}
            className="import-viewport"
            role="group"
            aria-roledescription="carousel"
            aria-label="Spaces in your sidebar. Use the left and right arrow keys to switch."
            tabIndex={0}
            onKeyDown={onKey}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              swipe.current = null
              setDrag(0)
            }}
          >
            <div
              className={`import-track${drag ? ' dragging' : ''}`}
              style={{ transform: `translateX(calc(${-active * 100}% + ${drag}px))` }}
            >
              <section
                className="import-slide"
                aria-label="Home"
                aria-hidden={active !== 0}
                inert={active !== 0}
              >
                <p className="import-space-head">
                  <span className="import-home" aria-hidden="true" />
                  Home
                </p>
                {picked.length === 0 ? (
                  <div className="import-drop">
                    <span className="import-drop-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" />
                      </svg>
                    </span>
                    <span className="import-empty">
                      {dropping ? 'Let go to bring it in.' : 'Nothing yet.'}
                    </span>
                    <small>Choose a browser and its bookmarks land here as a new Space.</small>
                  </div>
                ) : (
                  <ul className="import-overview">
                    {picked.map((name, s) => (
                      <li key={name}>
                        <button type="button" onClick={() => go(s + 1)}>
                          <img src={logo(name)} alt="" width="16" height="16" />
                          {library[name].space}
                          <span className="import-count">{pageCount(name)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              {picked.map((name, s) => (
                <section
                  key={name}
                  className="import-slide"
                  aria-label={library[name].space}
                  aria-hidden={active !== s + 1}
                  inert={active !== s + 1}
                >
                  <p className="import-space-head">
                    <img src={logo(name)} alt="" width="14" height="14" />
                    {library[name].space}
                  </p>
                  <ul className="import-folders">
                    {library[name].folders.map((folder, f) => (
                      <li key={folder.name} className="import-folder">
                        <details open>
                          <summary
                            className="import-item"
                            style={{ '--i': f * 4 } as CSSProperties}
                          >
                            <svg className="import-chevron" viewBox="0 0 12 12" aria-hidden="true">
                              <path d="M4.5 3l3 3-3 3" />
                            </svg>
                            <svg
                              className="import-folder-icon"
                              viewBox="0 0 16 16"
                              aria-hidden="true"
                            >
                              <path d="M1.5 4h4.5l1.5 1.5h7v7.5h-13z" />
                            </svg>
                            {folder.name}
                            <span className="import-count">{folder.pages.length}</span>
                          </summary>
                          <ul>
                            {folder.pages.map((page, i) => (
                              <li
                                key={page.title}
                                className="import-item import-page"
                                style={{ '--i': f * 4 + i + 1 } as CSSProperties}
                              >
                                <span className="import-favicon" style={{ background: page.tint }}>
                                  {page.title[0]}
                                </span>
                                <span className="import-title">{page.title}</span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
          <div className="import-footer">
            <div className="import-dots" role="tablist" aria-label="Spaces">
              <span
                className="import-pill"
                aria-hidden="true"
                style={{ transform: `translateX(${active * DOT}px)` }}
              />
              <button
                type="button"
                role="tab"
                aria-selected={active === 0}
                aria-label="Home"
                onClick={() => go(0)}
              >
                H
              </button>
              {picked.map((name, s) => (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  data-dot={name}
                  aria-selected={active === s + 1}
                  aria-label={library[name].space}
                  onClick={() => go(s + 1)}
                >
                  <img src={logo(name)} alt="" width="14" height="14" />
                </button>
              ))}
            </div>
            <span className="import-total">
              {picked.length > 0 && (
                <>
                  <b key={total}>{total}</b> pages
                </>
              )}
            </span>
          </div>
        </div>
      </div>
      {dropping && (
        <div ref={ghost} className="import-ghost" aria-hidden="true">
          <img src={logo(dropping)} alt="" width="26" height="26" />
        </div>
      )}
    </Section>
  )
}
