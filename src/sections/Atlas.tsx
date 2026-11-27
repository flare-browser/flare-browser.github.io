import { useCallback, useEffect, useRef, useState } from 'react'
import { Section } from '../components/Section'
import { asset } from '../site'

/** Real Flare windows (scripts/capture-features.mjs). `focus` is the object-position that keeps the interesting part in a
 *  cropped tile; `wide`/`tall` give a tile two columns or two rows. */
type Tile = {
  id: string
  title: string
  body: string
  alt: string
  width: number
  height: number
  focus?: string
  /** Scale about `focus`, to frame a detail of a full-window capture. */
  zoom?: number
  size?: 'wide' | 'tall' | 'hero'
}
const tiles: Tile[] = [
  {
    id: 'sidebar',
    title: 'A sidebar for your tabs',
    body: 'Favorites up top, pinned tabs next, today’s tabs below. Each Space keeps its own set.',
    alt: 'Flare with a Wikipedia article open; the sidebar shows a Favorite, a pinned tab and two tabs.',
    width: 2560,
    height: 1600,
    focus: '0% 30%',
    size: 'hero',
  },
  {
    id: 'theme',
    title: 'A colour for each Space',
    body: 'Pick a tint, and light or dark, for each Space.',
    alt: 'The Space theme editor: a colour field, light and dark modes, swatches and a texture slider.',
    width: 764,
    height: 972,
    focus: '50% 30%',
    size: 'tall',
  },
  {
    id: 'command',
    title: 'One box for everything',
    body: '⌘T finds an open tab, a pinned tab or a search, as you type.',
    alt: 'The command bar over a page, matching a pinned tab, a search and suggestions for “teenage”.',
    width: 2560,
    height: 1600,
    focus: '32% 52%',
    size: 'wide',
    zoom: 1.35,
  },
  {
    id: 'find',
    title: 'Find, at a glance',
    body: 'Every match is marked down the scrollbar.',
    alt: 'Find on page for “rocket”: 1 of 87, with matches highlighted and marked along the scrollbar.',
    width: 2560,
    height: 1600,
    focus: '100% 0%',
    zoom: 2.4,
  },
  {
    id: 'capture',
    title: 'Screenshots built in',
    body: 'Drag over part of a page, or take the visible area or the whole page.',
    alt: 'The capture bar over a page: drag to capture, Visible, Full Page, Portrait and Cancel.',
    width: 2560,
    height: 1600,
    focus: '58% 0%',
    zoom: 2.1,
  },
  {
    id: 'quick',
    title: 'Quick Window',
    body: '⌥⌘N opens a small window for one quick look.',
    alt: 'A Quick Window: one address field reading “Search or enter address”.',
    width: 1120,
    height: 840,
    focus: '50% 40%',
  },
  {
    id: 'shortcuts',
    title: 'Your keys',
    body: 'Change any menu shortcut, or give one a key.',
    alt: 'The Keyboard Shortcuts window: Check for Updates, Settings, Set as Default Browser and more, each with a key or Add Shortcut.',
    width: 1120,
    height: 1200,
    focus: '50% 0%',
  },
  {
    id: 'library-spaces',
    title: 'The Library',
    body: 'Spaces, downloads, media, Site Styles and archived tabs, in one window.',
    alt: 'The Library showing the Home Space and its tabs, with Media, Downloads, Spaces, Site Styles and Archived Tabs.',
    width: 2560,
    height: 1600,
    focus: '0% 45%',
    zoom: 1.5,
  },
  {
    id: 'private',
    title: 'Private windows',
    body: 'Nothing is kept once you close it.',
    alt: 'A private window: “Flare won’t save your history, cookies or site data from this window once you close it.”',
    width: 2560,
    height: 1600,
    focus: '74% 58%',
    zoom: 1.9,
  },
  {
    id: 'settings',
    title: 'Nothing to sign in to',
    body: 'Your card is drawn on your Mac. No account, no sync.',
    alt: 'Settings, Account: a local identity card, and “Your data stays on this Mac. Flare has no account and no sync.”',
    width: 1368,
    height: 1300,
    focus: '0% 20%',
    zoom: 1.15,
  },
]

export function Atlas() {
  const [open, setOpen] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const swipe = useRef<number | null>(null)
  const show = useCallback((i: number) => setOpen((i + tiles.length) % tiles.length), [])

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open !== null && !d.open) d.showModal()
    if (open === null && d.open) d.close()
  }, [open])
  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') show(open + 1)
      if (e.key === 'ArrowLeft') show(open - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, show])

  const tile = open === null ? null : tiles[open]
  return (
    <Section
      id="atlas"
      mark="§2"
      label="Around the app"
      fact="Real captures · Flare 1.0"
      title="And the little things."
      full={
        <>
          <ul className="atlas" aria-label="More of Flare">
            {tiles.map((t, i) => (
              <li key={t.id} className={`atlas-tile${t.size ? ` atlas-${t.size}` : ''}`}>
                <button
                  type="button"
                  onClick={() => show(i)}
                  aria-label={`${t.title}: look closer`}
                >
                  <span className="atlas-shot">
                    <img
                      src={asset(`features/${t.id}.webp`)}
                      alt=""
                      loading={i < 4 ? 'eager' : 'lazy'}
                      decoding="async"
                      draggable={false}
                      style={
                        {
                          objectPosition: t.focus,
                          transformOrigin: t.focus,
                          '--z': t.zoom ?? 1,
                        } as React.CSSProperties
                      }
                    />
                  </span>
                  <span className="atlas-text">
                    <b>{t.title}</b>
                    <span>{t.body}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <dialog
            ref={dialog}
            className="atlas-viewer"
            aria-label={tile ? tile.title : 'Capture'}
            onClose={() => setOpen(null)}
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(null)
            }}
            onPointerDown={(e) => (swipe.current = e.clientX)}
            onPointerUp={(e) => {
              if (swipe.current === null || open === null) return
              const dx = e.clientX - swipe.current
              swipe.current = null
              if (Math.abs(dx) > 60) show(open + (dx < 0 ? 1 : -1))
            }}
          >
            {tile && (
              <figure key={tile.id}>
                <img
                  src={asset(`features/${tile.id}-full.webp`)}
                  alt={tile.alt}
                  width={tile.width}
                  height={tile.height}
                  draggable={false}
                />
                <figcaption>
                  <b>{tile.title}</b> {tile.body}
                </figcaption>
              </figure>
            )}
            <div className="atlas-nav">
              <button
                type="button"
                onClick={() => open !== null && show(open - 1)}
                aria-label="Previous"
              >
                ←
              </button>
              <span aria-live="polite">{open !== null ? `${open + 1} / ${tiles.length}` : ''}</span>
              <button
                type="button"
                onClick={() => open !== null && show(open + 1)}
                aria-label="Next"
              >
                →
              </button>
              <button type="button" className="atlas-close" onClick={() => setOpen(null)}>
                Close
              </button>
            </div>
          </dialog>
        </>
      }
    >
      <p className="lede">
        Flare is full of small things that make a day of browsing easier. Open any of them for a
        closer look.
      </p>
    </Section>
  )
}
