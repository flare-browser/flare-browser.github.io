import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { Icon } from '../components/Icon'

/*
  Small HTML sketches of Flare features for the home page cards. They load made-up sites only (the same invented
  names as the hero playground) and follow the app's rules: a split holds at most four panes (`SplitDocument.maxPanes`), and Peek's button opens
  the page as a new tab. Every pointer action has a keyboard path.
*/

type Site = { title: string; host: string; glyph: string; tint: string }
const sites: Record<string, Site> = {
  launch: { title: 'Launch Log', host: 'launchlog.example', glyph: 'L', tint: '#c43d1b' },
  type: { title: 'On Type', host: 'ontype.example', glyph: 'T', tint: '#1a171c' },
  board: { title: 'Pinboard', host: 'pinboard.example', glyph: 'P', tint: '#b9708f' },
  notes: { title: 'Field Notes', host: 'fieldnotes.example', glyph: 'N', tint: '#4d6b4a' },
  radio: { title: 'Night Radio', host: 'nightradio.example', glyph: 'R', tint: '#3b3f8f' },
  docs: { title: 'Grid Docs', host: 'griddocs.example', glyph: 'G', tint: '#2f6f8f' },
  bake: { title: 'Sourdough Diary', host: 'sourdough.example', glyph: 'S', tint: '#a8742c' },
  map: { title: 'Trail Map', host: 'trailmap.example', glyph: 'M', tint: '#5a7d3a' },
}

function Glyph({ site, size = 16 }: { site: Site; size?: number }) {
  return (
    <span
      className="d-glyph"
      style={{ '--tint': site.tint, width: size, height: size } as CSSProperties}
      aria-hidden="true"
    >
      {site.glyph}
    </span>
  )
}

/** Grey bars standing in for a page's text. */
function Lines({ n = 4, short = false }: { n?: number; short?: boolean }) {
  return (
    <span className="d-lines" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ width: `${short && i === n - 1 ? 45 : 70 + ((i * 37) % 30)}%` }} />
      ))}
    </span>
  )
}

/* ---------- Spaces: one sidebar that swipes between Spaces, as in the app ---------- */

const spaces = [
  {
    key: 'H',
    name: 'Home',
    hue: '#c43d1b',
    favorites: [sites.board, sites.bake, sites.map],
    pinned: [sites.board],
    tabs: [sites.type, sites.notes, sites.radio],
  },
  {
    key: 'L',
    name: 'Launch',
    hue: '#3b3f8f',
    favorites: [sites.launch, sites.radio, sites.docs],
    pinned: [sites.radio, sites.launch],
    tabs: [sites.notes],
  },
  {
    key: 'S',
    name: 'Studio',
    hue: '#4d6b4a',
    favorites: [sites.docs, sites.board, sites.type],
    pinned: [sites.docs],
    tabs: [sites.type, sites.map],
  },
]

export function SpacesDemo() {
  const [active, setActive] = useState(0)
  const swipe = useRef<number | null>(null)
  const go = (i: number) => setActive((i + spaces.length) % spaces.length)
  const onKey = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    go(active + step)
  }
  const space = spaces[active]
  return (
    <div
      className="d-spaces"
      style={{ '--hue': space.hue } as CSSProperties}
      onKeyDown={onKey}
      onPointerDown={(e) => (swipe.current = e.clientX)}
      onPointerUp={(e) => {
        if (swipe.current === null) return
        const dx = e.clientX - swipe.current
        swipe.current = null
        if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1))
      }}
    >
      <div className="d-sidebar">
        <span className="d-lights" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <div className="d-track" style={{ '--at': active } as CSSProperties} aria-live="polite">
          {spaces.map((s, i) => (
            <div
              key={s.key}
              className="d-panel"
              aria-hidden={i !== active}
              aria-label={i === active ? `${s.name} Space` : undefined}
              role={i === active ? 'region' : undefined}
            >
              <span className="d-space-name">⌄ {s.name}</span>
              <span className="d-favs" aria-hidden="true">
                {s.favorites.map((site) => (
                  <span key={site.title}>
                    <Glyph site={site} size={14} />
                  </span>
                ))}
              </span>
              <span className="d-rows">
                {s.pinned.map((site) => (
                  <span key={site.title} className="d-row">
                    <Glyph site={site} size={13} />
                    {site.title}
                  </span>
                ))}
                <span className="d-rule" />
                {s.tabs.map((site, j) => (
                  <span key={site.title} className={`d-row${j === 0 ? ' is-on' : ''}`}>
                    <Glyph site={site} size={13} />
                    {site.title}
                  </span>
                ))}
              </span>
            </div>
          ))}
        </div>
        <div className="d-switcher" role="group" aria-label="Spaces">
          {spaces.map((s, i) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={i === active}
              aria-label={`${s.name} Space`}
              onClick={() => go(i)}
            >
              {s.key}
            </button>
          ))}
        </div>
      </div>
      <div className="d-spaces-page" aria-hidden="true">
        <span className="d-page-host">
          <Glyph site={space.tabs[0]} size={12} /> {space.tabs[0].host}
        </span>
        <span className="d-pane-hero" style={{ '--tint': space.tabs[0].tint } as CSSProperties} />
        <Lines n={5} short />
      </div>
    </div>
  )
}

/* ---------- Split view ---------- */

const paneSites = [sites.type, sites.launch, sites.notes, sites.radio]

export function SplitDemo() {
  const [count, setCount] = useState(2)
  const [left, setLeft] = useState(55)
  const area = useRef<HTMLDivElement>(null)
  const drag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = area.current
    if (!el) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      setLeft(Math.min(78, Math.max(22, ((e.clientX - box.left) / box.width) * 100)))
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const onKey = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 4 : event.key === 'ArrowLeft' ? -4 : 0
    if (!step) return
    event.preventDefault()
    setLeft((l) => Math.min(78, Math.max(22, l + step)))
  }
  const panes = paneSites.slice(0, count)
  return (
    <div className="d-split">
      <div
        className={`d-split-area d-split-${count}`}
        ref={area}
        style={{ '--left': `${left}%` } as CSSProperties}
      >
        {panes.map((site, i) => (
          <div key={site.title} className="d-pane" style={{ gridArea: `p${i}` }}>
            <span className="d-pane-bar">
              <Glyph site={site} size={12} />
              {site.title}
            </span>
            <span className="d-pane-hero" style={{ '--tint': site.tint } as CSSProperties} />
            <Lines n={count === 2 ? 10 : count > 2 && i > 0 ? 2 : 4} short />
          </div>
        ))}
        <div
          className="d-divider"
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label="Resize panes"
          aria-valuemin={22}
          aria-valuemax={78}
          aria-valuenow={Math.round(left)}
          onPointerDown={drag}
          onKeyDown={onKey}
        />
      </div>
      <div className="d-split-tools">
        <button type="button" onClick={() => setCount((c) => c - 1)} disabled={count <= 2}>
          Remove pane
        </button>
        <span aria-live="polite">{count} of 4 panes</span>
        <button type="button" onClick={() => setCount((c) => c + 1)} disabled={count >= 4}>
          <Icon name="plus" size={13} /> Add pane
        </button>
      </div>
    </div>
  )
}

/* ---------- Peek ---------- */

export function PeekDemo() {
  const [peek, setPeek] = useState<Site | null>(null)
  const [opened, setOpened] = useState('')
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (peek) close.current?.focus()
  }, [peek])
  const link = (site: Site, text: string) => (
    <a
      href={`#peek-${site.glyph}`}
      onClick={(e) => {
        e.preventDefault()
        setOpened('')
        setPeek(site)
      }}
    >
      {text}
    </a>
  )
  return (
    <div
      className="d-peek"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setPeek(null)
      }}
    >
      <div className="d-page" aria-hidden={peek ? 'true' : undefined}>
        <span className="d-page-host">
          <Glyph site={sites.type} size={12} /> ontype.example
        </span>
        <b className="d-page-title">The quiet craft of setting text.</b>
        <p>
          A measure of about sixty characters lets the eye move without noticing. See how others
          keep {link(sites.board, 'a pinboard')} of references, or{' '}
          {link(sites.notes, 'field notes')} of their own.
        </p>
        <Lines n={3} short />
      </div>
      {peek && (
        <div className="d-peek-card" role="dialog" aria-label={`Peek: ${peek.title}`}>
          <span className="d-peek-bar">
            <Glyph site={peek} size={13} />
            <span>{peek.host}</span>
            <button
              type="button"
              aria-label="Open in new tab"
              onClick={() => {
                setOpened(`${peek.title} opened in a new tab.`)
                setPeek(null)
              }}
            >
              <Icon name="external" size={13} />
            </button>
            <button type="button" aria-label="Close Peek" ref={close} onClick={() => setPeek(null)}>
              <Icon name="close" size={13} />
            </button>
          </span>
          <span className="d-pane-hero" style={{ '--tint': peek.tint } as CSSProperties} />
          <b>{peek.title}</b>
          <Lines n={3} short />
        </div>
      )}
      <p className="d-status" aria-live="polite">
        {opened || (peek ? 'Esc closes it; the page stays put.' : '')}
      </p>
    </div>
  )
}

/* ---------- Site Styles ---------- */

export function StylesDemo() {
  const [on, setOn] = useState(false)
  return (
    <div className={`d-styles${on ? ' is-styled' : ''}`}>
      <div className="d-styles-bar">
        <span>
          <Glyph site={sites.type} size={12} /> ontype.example
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          className="d-switch"
          onClick={() => setOn(!on)}
        >
          <span className="visually-hidden">Reading style for ontype.example</span>
          <span aria-hidden="true">{on ? 'Reading style' : 'Original'}</span>
          <span className="d-switch-track" aria-hidden="true" />
        </button>
      </div>
      <div className="d-styles-page" aria-hidden="true">
        <span className="d-cookie">
          We use cookies to improve your reading. <i>Accept all</i>
        </span>
        <div className="d-styles-cols">
          <div className="d-styles-main">
            <b>The quiet craft of setting text.</b>
            <span className="d-ad">Sponsored · Fonts for every brand</span>
            <Lines n={5} short />
          </div>
          <div className="d-styles-side">
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    </div>
  )
}
