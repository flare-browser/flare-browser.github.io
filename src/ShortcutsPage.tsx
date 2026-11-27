import { useEffect, useMemo, useState } from 'react'
import { SiteShell } from './components/SiteShell'
import { BRAND } from './site'
import { pressed, shortcutGroups, signatures } from './shortcuts'

const rows = shortcutGroups.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.name, sigs: signatures(item.keys) })),
)

/** Splits `⌥⌘P` into one chip per key, and keeps words like "click" or "to" as plain text. */
function Keys({ keys }: { keys: string }) {
  return (
    <span className="keys">
      {keys.split(' ').map((part, i) =>
        part === '/' || part === 'to' ? (
          <span key={i} className="keys-or">
            {part === '/' ? 'or' : 'to'}
          </span>
        ) : (
          <span key={i} className="keys-combo">
            {[...part.replace('-click', '')].map((key, j) => (
              <kbd key={j}>{key}</kbd>
            ))}
            {part.endsWith('-click') && <span className="keys-click">click</span>}
          </span>
        ),
      )}
    </span>
  )
}

export default function ShortcutsPage() {
  const [query, setQuery] = useState(''),
    [hit, setHit] = useState<string | null>(null),
    [last, setLast] = useState('')

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest('input, textarea')) return
      if (!event.metaKey && !event.ctrlKey && !event.altKey) return
      const sig = pressed(event)
      if (!sig) return
      const row = rows.find((r) => r.sigs.includes(sig))
      setLast(sig)
      setHit(row ? row.keys : null)
      if (row) {
        event.preventDefault()
        document
          .querySelector(`[data-keys="${CSS.escape(row.keys)}"]`)
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const q = query.trim().toLowerCase()
  const groups = useMemo(
    () =>
      shortcutGroups
        .map((group) => ({
          ...group,
          items: group.items.filter(
            (item) =>
              !q || item.does.toLowerCase().includes(q) || item.keys.toLowerCase().includes(q),
          ),
        }))
        .filter((group) => group.items.length),
    [q],
  )
  const found = rows.find((r) => r.keys === hit)

  return (
    <SiteShell page="shortcuts">
      <main id="main" className="shortcuts-page">
        <section className="hero hero-missing hero-page on-dark" aria-labelledby="hero-title">
          <div className="wrap hero-top">
            <div className="row">
              <span className="mark">§0</span>
              <span>{BRAND} shortcuts</span>
              <span className="fill" aria-hidden="true"></span>
              <span>{rows.length} shortcuts · change them in Help ▸ Keyboard Shortcuts</span>
            </div>
            <div className="grid hero-grid">
              <h1 id="hero-title" className="c-full">
                Keep your hands on the keys.
              </h1>
              <p className="c-title hero-sub">
                Press a shortcut and this page finds it. Your current browser keeps a few for
                itself, like ⌘T and ⌘W, so you can search for those instead.
              </p>
            </div>
          </div>
        </section>

        <section className="doc-section shortcuts" aria-label="Shortcuts">
          <div className="wrap">
            <div className="shortcut-bar">
              <label className="shortcut-search">
                <span className="visually-hidden">Search shortcuts</span>
                <input
                  type="search"
                  placeholder="Search, for example “split” or “Peek”"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <p className="shortcut-readout" role="status" aria-live="polite">
                {found ? (
                  <>
                    <span className="mono">{last}</span> · {found.does}
                  </>
                ) : last ? (
                  <>
                    <span className="mono">{last}</span> isn’t a {BRAND} shortcut.
                  </>
                ) : (
                  'Try ⌘D or ⇧⌘J.'
                )}
              </p>
            </div>
            {groups.length === 0 && (
              <p className="shortcut-empty">No shortcut matches “{query}”.</p>
            )}
            <div className="shortcut-groups">
              {groups.map((group) => (
                <section key={group.name} className="shortcut-group" aria-label={group.name}>
                  <h2>{group.name}</h2>
                  <dl>
                    {group.items.map((item) => (
                      <div
                        key={item.keys}
                        data-keys={item.keys}
                        className={hit === item.keys ? 'shortcut is-hit' : 'shortcut'}
                      >
                        <dt>
                          <Keys keys={item.keys} />
                        </dt>
                        <dd>
                          {item.does}
                          {item.note && <span className="shortcut-note">{item.note}</span>}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
            <p className="shortcut-foot">
              To change a shortcut, open Help ▸ Keyboard Shortcuts in {BRAND}. Extension shortcuts
              can be set there too.
            </p>
          </div>
        </section>
      </main>
    </SiteShell>
  )
}
