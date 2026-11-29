import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { Icon } from '../components/Icon'
import { useInView, useReducedMotion } from '../useMotion'

/*
  Small HTML sketches of Flare features for the home page cards. They load made-up sites only (the same invented
  names as the hero playground) and follow the app's rules: the command bar's row labels come from
  `Sources/Core/Palette.swift`, a split holds at most four panes (`SplitDocument.maxPanes`), and Peek's button opens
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

/* ---------- Spaces ---------- */

const spaces = [
  {
    name: 'Work',
    hue: '#c43d1b',
    favorites: [sites.docs, sites.board, sites.type],
    pinned: [sites.docs, sites.board],
    tabs: [sites.type, sites.launch],
  },
  {
    name: 'Home',
    hue: '#4d6b4a',
    favorites: [sites.bake, sites.map, sites.radio],
    pinned: [sites.bake],
    tabs: [sites.map, sites.radio, sites.notes],
  },
  {
    name: 'Side project',
    hue: '#3b3f8f',
    favorites: [sites.launch, sites.notes, sites.docs],
    pinned: [sites.launch, sites.notes],
    tabs: [sites.docs],
  },
]

export function SpacesDemo() {
  const [active, setActive] = useState(0)
  const onKey = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    setActive((a) => (a + step + spaces.length) % spaces.length)
  }
  return (
    <div className="d-spaces" onKeyDown={onKey}>
      {spaces.map((space, i) => (
        <button
          key={space.name}
          type="button"
          className="d-space"
          aria-pressed={i === active}
          aria-label={`${space.name} Space`}
          onClick={() => setActive(i)}
          style={{ '--hue': space.hue, '--d': Math.abs(i - active) } as CSSProperties}
        >
          <span className="d-space-name">
            <span className="d-space-dot" aria-hidden="true" />
            {space.name}
          </span>
          <span className="d-favs" aria-hidden="true">
            {space.favorites.map((site) => (
              <span key={site.title}>
                <Glyph site={site} size={14} />
              </span>
            ))}
          </span>
          <span className="d-rows" aria-hidden="true">
            {space.pinned.map((site) => (
              <span key={site.title} className="d-row">
                <Glyph site={site} size={13} />
                {site.title}
              </span>
            ))}
            <span className="d-rule" />
            {space.tabs.map((site, j) => (
              <span key={site.title} className={`d-row${j === 0 ? ' is-on' : ''}`}>
                <Glyph site={site} size={13} />
                {site.title}
              </span>
            ))}
          </span>
        </button>
      ))}
    </div>
  )
}

/* ---------- Command bar ---------- */

type Row = { site?: Site; title: string; sub: string; intent: string; icon?: 'search' | 'layers' }
const index: Row[] = [
  {
    site: sites.radio,
    title: 'Night Radio',
    sub: 'Pinned · nightradio.example',
    intent: 'Switch to pinned',
  },
  {
    site: sites.notes,
    title: 'Field Notes',
    sub: 'Home · fieldnotes.example',
    intent: 'Switch to tab',
  },
  {
    site: sites.launch,
    title: 'Launch Log',
    sub: 'Work · launchlog.example',
    intent: 'Switch to tab',
  },
  { site: sites.type, title: 'On Type', sub: 'Work · ontype.example', intent: 'Switch to tab' },
  {
    site: sites.board,
    title: 'Pinboard',
    sub: 'Pinned · pinboard.example',
    intent: 'Switch to pinned',
  },
  {
    site: sites.map,
    title: 'Night sky trail map',
    sub: 'Archived yesterday',
    intent: 'Restore tab',
  },
  { title: 'Side project', sub: 'Space', intent: 'Switch Space', icon: 'layers' },
]
const START = 'night'

export function CommandDemo() {
  const reduced = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const seen = useInView(box, 0.5)
  const [query, setQuery] = useState(reduced ? START : '')
  const [active, setActive] = useState(0)
  const [done, setDone] = useState('')
  const touched = useRef(false)

  // Types the first query once the card is on screen, unless the visitor got there first.
  useEffect(() => {
    if (!seen || reduced || touched.current) return
    let i = 0
    const timer = setInterval(() => {
      if (touched.current) return clearInterval(timer)
      i += 1
      setQuery(START.slice(0, i))
      if (i >= START.length) clearInterval(timer)
    }, 110)
    return () => clearInterval(timer)
  }, [seen, reduced])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return index.slice(0, 4)
    const hits = index.filter((row) => row.title.toLowerCase().includes(q)).slice(0, 3)
    return [
      ...hits,
      {
        title: `Search for “${query.trim()}”`,
        sub: 'Your search engine',
        intent: 'Search',
        icon: 'search',
      } as Row,
    ]
  }, [query])
  const current = Math.min(active, rows.length - 1)

  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((current + step + rows.length) % rows.length)
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      setDone(`${rows[current].intent}: ${rows[current].title}`)
    }
  }

  return (
    <div className="d-command" ref={box}>
      <label className="d-command-field">
        <Icon name="search" size={15} />
        <span className="visually-hidden">Search tabs, pinned tabs and the web</span>
        <input
          value={query}
          onChange={(e) => {
            touched.current = true
            setQuery(e.target.value)
            setActive(0)
            setDone('')
          }}
          onFocus={() => (touched.current = true)}
          onKeyDown={onKey}
          placeholder="Search or enter address"
          spellCheck={false}
          autoComplete="off"
          aria-controls="d-command-list"
          aria-activedescendant={`d-command-${current}`}
        />
        <kbd>esc</kbd>
      </label>
      <ul id="d-command-list" className="d-command-list" role="listbox" aria-label="Results">
        {rows.map((row, i) => (
          <li
            key={row.title}
            id={`d-command-${i}`}
            role="option"
            aria-selected={i === current}
            className="d-command-row"
            onPointerEnter={() => setActive(i)}
            onClick={() => setDone(`${row.intent}: ${row.title}`)}
          >
            {row.site ? (
              <Glyph site={row.site} size={18} />
            ) : (
              <span className="d-command-icon">
                <Icon name={row.icon ?? 'search'} size={14} />
              </span>
            )}
            <span className="d-command-title">
              <b>{row.title}</b>
              <span>{row.sub}</span>
            </span>
            <span className="d-command-intent">{row.intent}</span>
          </li>
        ))}
      </ul>
      <p className="d-status" aria-live="polite">
        {done}
      </p>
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
            <Lines n={count > 2 && i > 0 ? 2 : 4} short />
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
