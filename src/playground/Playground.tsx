import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { MAX_PANES, edgeAt, insert, leaf, leaves, remove, resize } from './layout'
import type { Edge, Node, Split } from './layout'
import { useDownload } from '../download'
import { pages } from './pages'
import { Board, Launch, Notes, Radio, Type } from './sites'
import type { PageId } from './pages'

/**
 * The same rules as the app: a tab keeps its own page and history, a split is one sidebar row,
 * choosing a tab that isn't in the split shows it alone, and a link loads in the pane it was
 * clicked in. Shift-click Peeks.
 */
type Tab = { id: string; page: PageId; pinned?: boolean; back: PageId[]; fwd: PageId[] }
type Group = { id: string; root: Node; last: string }
type Space = { name: string; tabs: Tab[]; groups: Group[]; selected: string }
type SpaceKey = 'H' | 'L' | 'S'
type Over = { kind: 'pane'; tab: string; edge: Edge } | { kind: 'row'; tab: string }
type Drag = { tab: string; x: number; y: number; moved: boolean; over?: Over }

const names: Record<SpaceKey, string> = { H: 'Home', L: 'Launch', S: 'Studio' }

/** The guided tour: five things to try, in order. Each step ends when the viewer does it. */
type Goal = 'link' | 'peek' | 'split' | 'boost' | 'space'
const GOALS: [Goal, string, string][] = [
  ['link', 'Follow a link', 'Click an underlined link inside a page. It opens in the same pane.'],
  ['peek', 'Peek', 'Shift-click a link to Peek without leaving the page.'],
  ['split', 'Split', 'Drag a tab from the sidebar onto a page to put the two side by side.'],
  ['boost', 'Boost', 'Press Boost in the toolbar to restyle this page with a Site Style.'],
  ['space', 'Spaces', 'Switch Spaces from the bottom of the sidebar, or with ⌃1 to ⌃9.'],
]
const LIMIT = 'Four panes is the limit.'

const tab = (id: string, page: PageId, pinned = false): Tab => ({
  id,
  page,
  pinned,
  back: [],
  fwd: [],
})
const pair = (a: string, b: string, dir: 'row' | 'col', ratio: number): Split => ({
  kind: 'split',
  id: `split-${a}`,
  dir,
  ratio,
  a: leaf(a),
  b: leaf(b),
})

function initial(): Record<SpaceKey, Space> {
  return {
    H: {
      name: 'Home',
      tabs: [
        tab('h1', 'board', true),
        tab('h2', 'launch'),
        tab('h3', 'type'),
        tab('h4', 'notes'),
        tab('h5', 'radio'),
      ],
      groups: [{ id: 'g-home', root: pair('h2', 'h3', 'row', 0.55), last: 'h3' }],
      selected: 'h3',
    },
    L: {
      name: 'Launch',
      tabs: [tab('l1', 'radio', true), tab('l2', 'launch'), tab('l3', 'notes')],
      groups: [{ id: 'g-launch', root: pair('l2', 'l3', 'col', 0.6), last: 'l2' }],
      selected: 'l2',
    },
    S: {
      name: 'Studio',
      tabs: [tab('s1', 'board', true), tab('s2', 'type'), tab('s3', 'radio')],
      groups: [],
      selected: 's1',
    },
  }
}

const groupOf = (s: Space, id: string) => s.groups.find((g) => leaves(g.root).includes(id))

/** Move `source` beside `target`, out of any split it was in. A string is the refusal. */
function placeBeside(s: Space, source: string, target: string, edge: Edge): Space | string {
  if (source === target) return s
  const into = groupOf(s, target)
  const moving = into && leaves(into.root).includes(source)
  if (into && !moving && leaves(into.root).length >= MAX_PANES) return LIMIT
  const groups = s.groups
    .map((g) => (leaves(g.root).includes(source) ? { ...g, root: remove(g.root, source)! } : g))
    .filter((g) => g.root.kind === 'split' || g.root.id === target)
  const i = groups.findIndex((g) => leaves(g.root).includes(target))
  const group =
    i >= 0
      ? { ...groups[i], root: insert(groups[i].root, target, source, edge), last: source }
      : {
          id: `g-${source}-${target}`,
          root: insert(leaf(target), target, source, edge),
          last: source,
        }
  return {
    ...s,
    groups: i >= 0 ? groups.map((g, n) => (n === i ? group : g)) : [...groups, group],
    selected: source,
  }
}

const pageViews = { launch: Launch, type: Type, board: Board, notes: Notes, radio: Radio }
let made = 0

/** An interactive sketch of Flare's window: drag tabs to split, resize, Peek, Boost, switch Spaces. */
export function Playground({ children }: { children?: ReactNode }) {
  const [spaces, setSpaces] = useState(initial)
  const [key, setKey] = useState<SpaceKey>('H')
  const [boosted, setBoosted] = useState<PageId[]>([])
  const [peek, setPeek] = useState<PageId | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [sidebar, setSidebar] = useState(true)
  const [said, say] = useState('')
  const [tried, setTried] = useState<Goal[]>([])
  const done = (g: Goal) => setTried((t) => (t.includes(g) ? t : [...t, g]))
  const goal = GOALS.find(([g]) => !tried.includes(g))
  const download = useDownload()
  const dragRef = useRef<Drag | null>(null)
  const suppressClick = useRef(false)
  const space = spaces[key]
  const byId = (id: string) => space.tabs.find((t) => t.id === id)!
  const selected = byId(space.selected)
  const group = groupOf(space, selected.id)
  const shown = group?.root ?? leaf(selected.id)
  const paneIds = leaves(shown)
  const title = (id: string) => pages[byId(id).page].title

  const put = (next: Space, message: string) => {
    setSpaces((all) => ({ ...all, [key]: next }))
    say(message)
  }

  function select(id: string) {
    if (id === space.selected) return
    const groups = space.groups.map((g) => (leaves(g.root).includes(id) ? { ...g, last: id } : g))
    setSpaces((all) => ({ ...all, [key]: { ...space, groups, selected: id } }))
  }

  function besides(source: string, target: string, edge: Edge) {
    const next = placeBeside(space, source, target, edge)
    if (typeof next === 'string') return say(next)
    const count = leaves(groupOf(next, source)?.root ?? leaf(source)).length
    put(next, `${title(source)} split ${edge}. ${count} panes.`)
    done('split')
  }

  function openBeside(id: string) {
    besides(id, selected.id, paneIds.length % 2 === 1 ? 'right' : 'bottom')
  }

  function unsplit(id: string) {
    const groups = space.groups
      .map((g) => (leaves(g.root).includes(id) ? { ...g, root: remove(g.root, id)! } : g))
      .filter((g) => g.root.kind === 'split')
    const rest = paneIds.filter((p) => p !== id)
    put(
      { ...space, groups, selected: id === space.selected ? rest[0] : space.selected },
      `${title(id)} taken out of the split. It stays in the sidebar.`,
    )
  }

  function navigate(id: string, page: PageId) {
    const tabs = space.tabs.map((t) =>
      t.id === id ? { ...t, page, back: [...t.back, t.page], fwd: [] } : t,
    )
    put({ ...space, tabs, selected: id }, `${pages[page].title} loaded in this pane.`)
    done('link')
  }

  function history(step: -1 | 1) {
    const t = selected
    const from = step < 0 ? t.back : t.fwd
    if (!from.length) return
    const page = from[from.length - 1]
    const moved =
      step < 0
        ? { ...t, page, back: t.back.slice(0, -1), fwd: [...t.fwd, t.page] }
        : { ...t, page, fwd: t.fwd.slice(0, -1), back: [...t.back, t.page] }
    const tabs = space.tabs.map((x) => (x.id === t.id ? moved : x))
    put({ ...space, tabs }, `${step < 0 ? 'Back to' : 'Forward to'} ${pages[page].title}.`)
  }

  function promote(page: PageId) {
    const t = tab(`n${++made}`, page)
    put(
      { ...space, tabs: [...space.tabs, t], selected: t.id },
      `${pages[page].title} opened in a new tab.`,
    )
  }

  // Dragging: pointer events, so mouse, pen and touch all work.
  function startDrag(event: ReactPointerEvent<HTMLElement>, id: string) {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { tab: id, x: event.clientX, y: event.clientY, moved: false }
  }
  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    const d = dragRef.current
    if (!d) return
    const moved = d.moved || Math.hypot(event.clientX - d.x, event.clientY - d.y) > 6
    if (!moved) return
    let over: Over | undefined
    const hit = document.elementFromPoint(event.clientX, event.clientY)
    const pane = hit?.closest<HTMLElement>('[data-pane]')
    const row = hit?.closest<HTMLElement>('[data-row]')
    if (pane)
      over = {
        kind: 'pane',
        tab: pane.dataset.pane!,
        edge: edgeAt(pane.getBoundingClientRect(), event.clientX, event.clientY),
      }
    else if (row && row.dataset.row !== d.tab) over = { kind: 'row', tab: row.dataset.row! }
    const nextDrag = { ...d, x: event.clientX, y: event.clientY, moved: true, over }
    dragRef.current = nextDrag
    setDrag(nextDrag)
  }
  function endDrag() {
    const d = dragRef.current
    dragRef.current = null
    setDrag(null)
    if (!d?.moved) return
    // Swallow the click that follows this pointerup, and only that one.
    suppressClick.current = true
    window.setTimeout(() => (suppressClick.current = false), 0)
    if (!d.over || d.over.tab === d.tab) return
    besides(d.tab, d.over.tab, d.over.kind === 'pane' ? d.over.edge : 'right')
  }
  const dragProps = (id: string) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => startDrag(e, id),
    onPointerMove: moveDrag,
    onPointerUp: endDrag,
    onPointerCancel: () => {
      dragRef.current = null
      setDrag(null)
    },
  })
  const refused = (target: string) => {
    if (!drag) return false
    const into = groupOf(space, target)
    return !!into && !leaves(into.root).includes(drag.tab) && leaves(into.root).length >= MAX_PANES
  }

  // Links inside the invented pages: click loads in this pane, Shift-click or a long press peeks.
  const press = useRef<number | undefined>(undefined)
  function linkClick(event: React.MouseEvent, id: string) {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-go]')
    if (!link) return
    event.preventDefault()
    const page = link.dataset.go as PageId
    if (suppressClick.current) return
    if (event.shiftKey) {
      setPeek(page)
      say(`Peeking at ${pages[page].title}. Escape closes it.`)
      done('peek')
    } else navigate(id, page)
  }
  function linkPress(event: ReactPointerEvent) {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-go]')
    if (!link || event.pointerType === 'mouse') return
    window.clearTimeout(press.current)
    press.current = window.setTimeout(() => {
      suppressClick.current = true
      window.setTimeout(() => (suppressClick.current = false), 1500)
      setPeek(link.dataset.go as PageId)
      done('peek')
    }, 450)
  }
  const cancelPress = () => window.clearTimeout(press.current)

  const peekRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!peek) return
    peekRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPeek(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [peek])

  function reset() {
    setSpaces(initial())
    setKey('H')
    setBoosted([])
    setPeek(null)
    setSidebar(true)
    setTried([])
    say('Playground reset.')
  }

  const boostedHere = boosted.includes(selected.page)
  const toggleBoost = () => {
    setBoosted(
      boostedHere ? boosted.filter((p) => p !== selected.page) : [...boosted, selected.page],
    )
    say(`Boost ${boostedHere ? 'off' : 'on'} for ${pages[selected.page].host}.`)
    if (!boostedHere) done('boost')
  }

  function renderNode(node: Node): ReactNode {
    if (node.kind === 'leaf') return renderPane(byId(node.id))
    return (
      <div className={`pg-split pg-split-${node.dir}`} key={node.id}>
        <div className="pg-cell" style={{ flex: `${node.ratio} 1 0px` }}>
          {renderNode(node.a)}
        </div>
        <Divider
          node={node}
          onResize={(r) =>
            setSpaces((all) => {
              const s = all[key]
              const groups = s.groups.map((g) =>
                g.id === group?.id ? { ...g, root: resize(g.root, node.id, r) } : g,
              )
              return { ...all, [key]: { ...s, groups } }
            })
          }
        />
        <div className="pg-cell" style={{ flex: `${1 - node.ratio} 1 0px` }}>
          {renderNode(node.b)}
        </div>
      </div>
    )
  }

  function renderPane(t: Tab) {
    const page = pages[t.page]
    const View = pageViews[t.page]
    const over = drag?.over?.kind === 'pane' && drag.over.tab === t.id ? drag.over.edge : null
    const blocked = over && refused(t.id)
    return (
      <section
        key={t.id}
        className={t.id === selected.id && paneIds.length > 1 ? 'pg-pane is-active' : 'pg-pane'}
        data-pane={t.id}
        aria-label={`${page.title} pane`}
        onPointerDown={() => select(t.id)}
      >
        <header className="pg-pane-head" {...dragProps(t.id)}>
          <Glyph page={t.page} />
          <span className="pg-pane-title">{page.title}</span>
          {boosted.includes(t.page) && <span className="pg-badge">Boost</span>}
          <span className="pg-more" aria-hidden="true">
            ···
          </span>
          {paneIds.length > 1 && (
            <button
              type="button"
              className="pg-icon"
              aria-label={`Take ${page.title} out of the split`}
              title="Take out of the split"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => unsplit(t.id)}
            >
              ×
            </button>
          )}
        </header>
        <div
          className={boosted.includes(t.page) ? 'pg-body is-boosted' : 'pg-body'}
          onClick={(e) => linkClick(e, t.id)}
          onPointerDown={linkPress}
          onPointerUp={cancelPress}
          onPointerLeave={cancelPress}
        >
          <View />
        </div>
        {over && (
          <div
            className={`pg-drop pg-drop-${over}${blocked ? ' is-blocked' : ''}`}
            aria-hidden="true"
          >
            <span>{blocked ? 'Four panes is the limit' : `Release to split ${over}`}</span>
          </div>
        )}
      </section>
    )
  }

  // One sidebar row per tab, except a split, which is one row at its first tab.
  const rows = (list: Tab[]) =>
    list.flatMap((t) => {
      const g = groupOf(space, t.id)
      if (!g) return [tabRow(t)]
      const first = space.tabs.find((x) => leaves(g.root).includes(x.id))
      return first?.id === t.id ? [splitRow(g)] : []
    })

  const dropTarget = (id: string) => drag?.over?.kind === 'row' && drag.over.tab === id

  function splitRow(g: Group) {
    const ids = leaves(g.root)
    const isSelected = ids.includes(selected.id)
    const label = ids.map(title).join(' | ')
    return (
      <li
        key={g.id}
        className={`pg-tab pg-tab-split${isSelected ? ' is-active' : ''}${dropTarget(g.last) ? ' is-target' : ''}`}
        data-row={g.last}
      >
        <button
          type="button"
          className="pg-tab-main"
          aria-label={`Split: ${label}`}
          aria-current={isSelected || undefined}
          onClick={() => select(g.last)}
        >
          <span className="pg-split-glyphs">
            {ids.map((id) => (
              <Glyph key={id} page={byId(id).page} />
            ))}
          </span>
          <span>{ids.length > 2 ? title(g.last) : label}</span>
        </button>
        {dropTarget(g.last) && <span className="pg-tab-drop">Add to this split</span>}
      </li>
    )
  }

  function tabRow(t: Tab) {
    const isSelected = t.id === selected.id
    const full = paneIds.length >= MAX_PANES
    return (
      <li
        key={t.id}
        className={`pg-tab${isSelected ? ' is-active' : ''}${dropTarget(t.id) ? ' is-target' : ''}${t.pinned ? ' is-pinned' : ''}`}
        data-row={t.id}
        data-tab={t.page}
      >
        <button
          type="button"
          className="pg-tab-main"
          {...dragProps(t.id)}
          aria-current={isSelected || undefined}
          onClick={() => !suppressClick.current && select(t.id)}
          aria-label={`${pages[t.page].title}. Drag onto a page to split.`}
        >
          <Glyph page={t.page} />
          <span>{pages[t.page].title}</span>
          {t.page === 'radio' && <span className="pg-sound" aria-hidden="true"></span>}
        </button>
        <button
          type="button"
          className="pg-icon pg-beside"
          aria-label={`Open ${pages[t.page].title} beside the current page`}
          disabled={isSelected || full}
          onClick={() => openBeside(t.id)}
        >
          <SplitIcon />
        </button>
        {dropTarget(t.id) && <span className="pg-tab-drop">Split with this tab</span>}
      </li>
    )
  }

  return (
    <div className="pg">
      <div className="pg-stage">
        <div
          className={`pg-window pg-space-${key}${goal ? ` pg-goal-${goal[0]}` : ''}${sidebar ? '' : ' no-sidebar'}${drag?.moved ? ' is-dragging' : ''}${paneIds.length === 1 ? ' is-single' : ''}`}
        >
          <div className="pg-sidebar" aria-label={`${space.name} space`} role="region">
            <div className="pg-lights" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <p className="pg-space-name">⌄ {space.name}</p>
            <ul className="pg-tabs pg-pinned">{rows(space.tabs.filter((t) => t.pinned))}</ul>
            <hr />
            <ul className="pg-tabs">{rows(space.tabs.filter((t) => !t.pinned))}</ul>
            <div className="pg-spaces" role="group" aria-label="Spaces">
              {(Object.keys(names) as SpaceKey[]).map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={k === key}
                  aria-label={`${names[k]} space`}
                  onClick={() => {
                    setKey(k)
                    setPeek(null)
                    say(`${names[k]} space.`)
                    if (k !== key) done('space')
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
          <div className="pg-main">
            <div className="pg-toolbar">
              <button
                type="button"
                className="pg-icon"
                aria-label={sidebar ? 'Hide sidebar' : 'Show sidebar'}
                aria-pressed={!sidebar}
                onClick={() => setSidebar(!sidebar)}
              >
                <SidebarIcon />
              </button>
              <span className="pg-nav">
                <button
                  type="button"
                  className="pg-icon"
                  aria-label="Back"
                  disabled={!selected.back.length}
                  onClick={() => history(-1)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="pg-icon"
                  aria-label="Forward"
                  disabled={!selected.fwd.length}
                  onClick={() => history(1)}
                >
                  ›
                </button>
              </span>
              <div className="pg-address" aria-label="Address">
                <span aria-hidden="true">🔒︎</span> {pages[selected.page].host}
              </div>
              <button
                type="button"
                className="pg-boost"
                aria-pressed={boostedHere}
                onClick={toggleBoost}
                title="Your own CSS for this site"
              >
                <BoostIcon />
                Boost
              </button>
            </div>
            <div className="pg-content">
              {renderNode(shown)}
              {peek && (
                <div
                  className="pg-peek-shade"
                  onClick={(e) => e.target === e.currentTarget && setPeek(null)}
                >
                  <div
                    className="pg-peek"
                    role="dialog"
                    aria-label={`Peek: ${pages[peek].title}`}
                    ref={peekRef}
                    tabIndex={-1}
                  >
                    <header className="pg-pane-head">
                      <Glyph page={peek} />
                      <span className="pg-pane-title">{pages[peek].host}</span>
                      <button
                        type="button"
                        className="pg-chip"
                        onClick={() => {
                          promote(peek)
                          setPeek(null)
                        }}
                      >
                        Open in New Tab
                      </button>
                      <button
                        type="button"
                        className="pg-icon"
                        aria-label="Close Peek"
                        onClick={() => setPeek(null)}
                      >
                        ×
                      </button>
                    </header>
                    <div className={boosted.includes(peek) ? 'pg-body is-boosted' : 'pg-body'}>
                      {(() => {
                        const View = pageViews[peek]
                        return <View />
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        {children}
      </div>
      {drag?.moved && (
        <div className="pg-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <Glyph page={byId(drag.tab).page} /> {title(drag.tab)}
        </div>
      )}
      <div className="pg-controls">
        <div className="pg-tour">
          <ol className="pg-steps" aria-label={`Tour: ${tried.length} of ${GOALS.length} tried`}>
            {GOALS.map(([g, name]) => (
              <li
                key={g}
                className={tried.includes(g) ? 'is-done' : g === goal?.[0] ? 'is-now' : ''}
              >
                {name}
                {tried.includes(g) && <span className="visually-hidden"> (done)</span>}
              </li>
            ))}
          </ol>
          {goal ? (
            <p className="pg-tour-text">
              <b>
                Try {GOALS.indexOf(goal) + 1} of {GOALS.length}.
              </b>{' '}
              {goal[2]}
            </p>
          ) : (
            <p className="pg-tour-text is-finished">
              <b>That's the tour.</b> The real app does all of this with real websites.{' '}
              <button type="button" className="pg-finish" onClick={download}>
                Download for Mac
              </button>
            </p>
          )}
        </div>
        <button type="button" className="pg-reset" onClick={reset}>
          Reset
        </button>
      </div>
      <p className="visually-hidden" aria-live="polite">
        {said}
      </p>
    </div>
  )
}

function Divider({ node, onResize }: { node: Split; onResize: (ratio: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const row = node.dir === 'row'
  function move(event: ReactPointerEvent) {
    if (!ref.current?.hasPointerCapture(event.pointerId)) return
    const box = ref.current.parentElement!.getBoundingClientRect()
    onResize(row ? (event.clientX - box.left) / box.width : (event.clientY - box.top) / box.height)
  }
  return (
    <div
      ref={ref}
      className={`pg-divider pg-divider-${node.dir}`}
      role="separator"
      tabIndex={0}
      aria-orientation={row ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(node.ratio * 100)}
      aria-valuemin={20}
      aria-valuemax={80}
      aria-label="Resize panes"
      onPointerDown={(e) => {
        e.stopPropagation()
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={move}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -0.05, ArrowUp: -0.05, ArrowRight: 0.05, ArrowDown: 0.05 }[e.key]
        if (step === undefined) return
        e.preventDefault()
        onResize(node.ratio + step)
      }}
    ></div>
  )
}

function Glyph({ page }: { page: PageId }) {
  return (
    <span className="pg-glyph" style={{ background: pages[page].tint }} aria-hidden="true">
      {pages[page].glyph}
    </span>
  )
}
const SplitIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="none" stroke="currentColor" />
    <path d="M8 2.5v11" stroke="currentColor" />
  </svg>
)
const SidebarIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="none" stroke="currentColor" />
    <path d="M6 2.5v11" stroke="currentColor" />
  </svg>
)
const BoostIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path d="M2 4.5h12M2 11.5h12" stroke="currentColor" strokeLinecap="round" />
    <circle cx="10.5" cy="4.5" r="1.7" fill="currentColor" />
    <circle cx="5.5" cy="11.5" r="1.7" fill="currentColor" />
  </svg>
)
