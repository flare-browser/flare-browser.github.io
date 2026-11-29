import type { CSSProperties, ReactNode } from 'react'
import { Icon } from '../components/Icon'

/*
  Crisp HTML versions of the atlas tiles, drawn from the real captures in `public/captures/` (the viewer still opens
  those). They sit inside the tile's button, so nothing here is focusable or announced: the tile's title says it.
  Invented sites only, the same names as the hero playground.
*/

type Site = { title: string; host: string; glyph: string; tint: string }
const site = {
  launch: { title: 'Launch Log', host: 'launchlog.example', glyph: 'L', tint: '#7d5064' },
  type: { title: 'On Type', host: 'ontype.example', glyph: 'T', tint: '#1a171c' },
  board: { title: 'Pinboard', host: 'pinboard.example', glyph: 'P', tint: '#b9708f' },
  notes: { title: 'Field Notes', host: 'fieldnotes.example', glyph: 'N', tint: '#4d6b4a' },
  radio: { title: 'Night Radio', host: 'nightradio.example', glyph: 'R', tint: '#3b3f8f' },
} satisfies Record<string, Site>

function Glyph({ s }: { s: Site }) {
  return (
    <i className="sc-glyph" style={{ '--tint': s.tint } as CSSProperties}>
      {s.glyph}
    </i>
  )
}

function Row({ s, on, children }: { s: Site; on?: boolean; children?: ReactNode }) {
  return (
    <span className={`sc-row${on ? ' is-on' : ''}`}>
      <Glyph s={s} />
      <span className="sc-row-title">{s.title}</span>
      {children}
    </span>
  )
}

function Lights() {
  return (
    <span className="sc-lights">
      <i />
      <i />
      <i />
    </span>
  )
}

/** Text bars; `marks` puts find highlights at those bar indices. */
function Bars({ n, marks = [], current }: { n: number; marks?: number[]; current?: number }) {
  return (
    <span className="sc-bars">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ width: `${i % 5 === 4 ? 48 : 72 + ((i * 37) % 26)}%` }}>
          {marks.includes(i) && (
            <b
              className={i === current ? 'is-current' : undefined}
              style={{ left: `${12 + ((i * 29) % 52)}%` }}
            />
          )}
        </span>
      ))}
    </span>
  )
}

function Sidebar({ dim }: { dim?: boolean }) {
  return (
    <span className={`sc-side${dim ? ' is-dim' : ''}`}>
      <span className="sc-side-top">
        <Lights />
        <Icon name="sidebar" size={13} />
      </span>
      <span className="sc-search">
        <Icon name="search" size={11} />
        Search anything
      </span>
      <span className="sc-favs">
        {[site.board, site.radio, site.type].map((s) => (
          <span key={s.title}>
            <Glyph s={s} />
          </span>
        ))}
      </span>
      <Row s={site.board} />
      <span className="sc-today">↓ Clear Today</span>
      <span className="sc-row sc-new">
        <Icon name="plus" size={12} />
        New Tab
      </span>
      <Row s={site.notes} />
      <Row s={site.launch} on />
      <span className="sc-side-foot">
        <Icon name="library" size={13} />
        <span className="sc-dots">
          <i className="is-on" />
          <i />
          <i />
        </span>
        <Icon name="plus" size={13} />
      </span>
    </span>
  )
}

function Toolbar({ host }: { host: string }) {
  return (
    <span className="sc-toolbar">
      <Icon name="back" size={12} />
      <Icon name="forward" size={12} />
      <Icon name="refresh" size={11} />
      <span className="sc-url">
        <Icon name="lock" size={9} />
        {host}
      </span>
    </span>
  )
}

/** The Launch Log page, as a white sheet. */
function Page({ marks, current }: { marks?: number[]; current?: number }) {
  return (
    <span className="sc-page">
      <span className="sc-page-head">
        <b>Launch Log</b>
        <span>Flights · Vehicles · Archive</span>
      </span>
      <span className="sc-page-body">
        <span className="sc-page-text">
          <em>Heavy lift, 1967–1973</em>
          <Bars n={11} marks={marks} current={current} />
        </span>
        <span className="sc-page-photo" />
      </span>
    </span>
  )
}

export function SidebarScene() {
  return (
    <span className="sc sc-window sc-sidebar">
      <Sidebar />
      <span className="sc-main">
        <Toolbar host="launchlog.example" />
        <Page />
      </span>
    </span>
  )
}

const swatches = [
  '#fff',
  '#ebebeb',
  '#d4d4d4',
  '#b5b5b5',
  '#8a8a8a',
  '#666',
  '#3d3d3d',
  '#1f1f1f',
  '#000',
]

export function ThemeScene() {
  return (
    <span className="sc sc-theme">
      <span className="sc-pad">
        <span className="sc-modes">
          <span className="is-on">
            <Icon name="sparkle" size={13} />
          </span>
          <span>
            <Icon name="sun" size={13} />
          </span>
          <span>
            <Icon name="moon" size={13} />
          </span>
        </span>
        <span className="sc-handles">
          <i />
          <i />
        </span>
        <span className="sc-pad-foot">
          <span>−</span>
          <span>+</span>
          <span className="sc-advanced">Advanced</span>
        </span>
      </span>
      <span className="sc-swatches">
        <span className="sc-chev">‹</span>
        {swatches.map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
        <span className="sc-chev">›</span>
      </span>
      <span className="sc-texture">
        <svg viewBox="0 0 200 30" preserveAspectRatio="none">
          <path d="M2 18 Q14 4 26 15 T50 15 T74 15 T98 15 T122 15" />
          <path className="sc-wave-rest" d="M122 15 T146 15 T170 15" />
        </svg>
        <span className="sc-knob" />
        <span className="sc-grain" />
      </span>
    </span>
  )
}

export function CommandScene() {
  return (
    <span className="sc sc-window sc-command">
      <Sidebar dim />
      <span className="sc-main is-dim">
        <Toolbar host="launchlog.example" />
        <Page />
      </span>
      <span className="sc-palette">
        <span className="sc-input">
          <Icon name="search" size={14} />
          <span>
            nightr<mark>adio.example</mark>
            <i className="sc-caret" />
          </span>
          <kbd>Esc</kbd>
        </span>
        <span className="sc-group">Pinned</span>
        <span className="sc-row is-on">
          <Glyph s={site.radio} />
          <span className="sc-row-title">Night Radio</span>
          <span className="sc-meta">Home · https://nightradio.example/</span>
          <kbd className="sc-switch">Switch to pinned ↩</kbd>
        </span>
        <span className="sc-group">Search</span>
        <span className="sc-row">
          <Icon name="search" size={12} />
          <span className="sc-row-title">Search for “nightr”</span>
        </span>
        <span className="sc-group">Suggestion</span>
        <span className="sc-row">
          <Icon name="search" size={12} />
          <span className="sc-row-title">night radio schedule</span>
        </span>
      </span>
    </span>
  )
}

const findMarks = [1, 3, 4, 7, 9]
export function FindScene() {
  return (
    <span className="sc sc-find">
      <span className="sc-findbar">
        <Icon name="search" size={11} />
        <span className="sc-find-q">rocket</span>
        <span className="sc-find-n">1 of 87</span>
        <span className="sc-find-arrows">
          <span>⌃</span>
          <span>⌄</span>
        </span>
        <span className="sc-find-done">Done</span>
      </span>
      <span className="sc-find-page">
        <Page marks={findMarks} current={3} />
        <span className="sc-scroll">
          {[6, 11, 14, 22, 27, 31, 38, 46, 52, 57, 63, 71, 78, 84, 90].map((top, i) => (
            <i
              key={top}
              className={i === 1 ? 'is-current' : undefined}
              style={{ top: `${top}%` }}
            />
          ))}
          <span className="sc-thumb" />
        </span>
      </span>
    </span>
  )
}

const rail: { label: string; icon: ReactNode; on?: boolean }[] = [
  { label: 'Media', icon: <Icon name="image" size={14} /> },
  { label: 'Downloads', icon: <Icon name="download" size={14} /> },
  { label: 'Spaces', icon: <Icon name="stack" size={14} />, on: true },
  { label: 'Site Styles', icon: <Icon name="brush" size={14} /> },
  { label: 'Archived', icon: <Icon name="archive" size={14} /> },
]
export function LibraryScene() {
  return (
    <span className="sc sc-library">
      <span className="sc-rail">
        {rail.map((r) => (
          <span key={r.label} className={r.on ? 'is-on' : undefined}>
            {r.icon}
            {r.label}
          </span>
        ))}
      </span>
      <span className="sc-board">
        <b className="sc-board-title">Spaces</b>
        <span className="sc-columns">
          <span className="sc-column">
            <span className="sc-column-head">
              <b>H</b> Home <em>Default</em>
            </span>
            <Row s={site.board} />
            <span className="sc-tidy">
              <span />
              Tidy · Clear
            </span>
            <Row s={site.notes} />
            <Row s={site.launch} on />
          </span>
          <span className="sc-column is-ghost">
            <span className="sc-column-head">
              <b>S</b> Studio
            </span>
            <Row s={site.type} />
            <Row s={site.radio} />
          </span>
        </span>
      </span>
    </span>
  )
}

export function PrivateScene() {
  return (
    <span className="sc sc-window sc-private">
      <span className="sc-side">
        <span className="sc-side-top">
          <Lights />
          <Icon name="sidebar" size={13} />
        </span>
        <span className="sc-search">
          <Icon name="search" size={11} />
          Search anything
        </span>
        <span className="sc-row sc-new">
          <Icon name="plus" size={12} />
          New Tab
        </span>
      </span>
      <span className="sc-main sc-private-main">
        <span className="sc-incognito">
          <b>Incognito</b>
          <span>
            Flare won’t save your history, cookies or site data from this window once you close it.
          </span>
          <strong>Press ⌘L to search or type an address.</strong>
        </span>
      </span>
    </span>
  )
}
