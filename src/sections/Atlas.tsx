import { useCallback, useEffect, useRef, useState } from 'react'
import { Section } from '../components/Section'
import { asset } from '../site'
import {
  CommandScene,
  FindScene,
  LibraryScene,
  PrivateScene,
  SidebarScene,
  ThemeScene,
} from './AtlasScenes'

/** Each tile draws its part of Flare in HTML (`AtlasScenes.tsx`); opening it shows the real capture
 *  (scripts/capture-features.mjs). `wide`/`tall` give a tile two columns or two rows. */
type Tile = {
  id: string
  title: string
  body: string
  alt: string
  width: number
  height: number
  Scene: () => React.JSX.Element
  size?: 'wide' | 'tall' | 'hero'
}
const tiles: Tile[] = [
  {
    id: 'sidebar',
    Scene: SidebarScene,
    title: 'A sidebar for your tabs',
    body: 'Favorites and pinned tabs stay put. Today’s tabs gather below them until you clear them.',
    alt: 'Flare with a Wikipedia article open; the sidebar shows a Favorite, a pinned tab and two tabs.',
    width: 2560,
    height: 1600,
    size: 'hero',
  },
  {
    id: 'theme',
    Scene: ThemeScene,
    title: 'A colour for each Space',
    body: 'Choose from swatches or a colour field, then light or dark.',
    alt: 'The Space theme editor: a colour field, light and dark modes, swatches and a texture slider.',
    width: 764,
    height: 972,
    size: 'tall',
  },
  {
    id: 'command',
    Scene: CommandScene,
    title: 'Find a tab by typing',
    body: 'A few letters are enough: “nightr” finds the pinned Night Radio tab.',
    alt: 'The command bar over a page, matching a pinned tab, a search and suggestions for “teenage”.',
    width: 2560,
    height: 1600,
    size: 'wide',
  },
  {
    id: 'find',
    Scene: FindScene,
    title: 'Find, at a glance',
    body: 'Matches light up on the page, with a count: 1 of 87.',
    alt: 'Find on page for “rocket”: 1 of 87, with matches highlighted and marked along the scrollbar.',
    width: 2560,
    height: 1600,
  },
  {
    id: 'library-spaces',
    Scene: LibraryScene,
    title: 'The Library',
    body: 'The Home Space and its tabs, next to Media, Downloads, Site Styles and archived tabs.',
    alt: 'The Library showing the Home Space and its tabs, with Media, Downloads, Spaces, Site Styles and Archived Tabs.',
    width: 2560,
    height: 1600,
  },
  {
    id: 'private',
    Scene: PrivateScene,
    title: 'Private windows',
    body: 'It says up front what it won’t keep: history, cookies and site data.',
    alt: 'A private window: “Flare won’t save your history, cookies or site data from this window once you close it.”',
    width: 2560,
    height: 1600,
    size: 'wide',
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
      title="The details."
      sub="Small parts of Flare 1.0, sketched with made-up sites. Open any of them to see the real capture."
    >
      {
        <>
          <ul className="atlas" aria-label="More of Flare">
            {tiles.map((t, i) => (
              <li key={t.id} className={`atlas-tile${t.size ? ` atlas-${t.size}` : ''}`}>
                <button
                  type="button"
                  onClick={() => show(i)}
                  aria-label={`${t.title}: look closer`}
                >
                  <span className="atlas-shot" aria-hidden="true">
                    <t.Scene />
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
                  src={asset(`captures/${tile.id}-full.webp`)}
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
    </Section>
  )
}
