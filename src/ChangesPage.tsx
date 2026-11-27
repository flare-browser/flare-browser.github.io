import { SiteShell } from './components/SiteShell'
import { useDownload } from './download'
import releases from './releases.json'
import { BRAND, SOURCE } from './site'

/** Still to do, summarised from `docs/ROADMAP.md`. */
const next = [
  ['Passwords', 'Passkeys, automatic suggestions, payment autofill and password import.'],
  ['Sync', 'Keeping your Spaces in step across your Macs.'],
  ['Notarized builds', 'Apple notarization, so no download ever needs an extra step.'],
  ['Ad and tracker blocking', 'Built in, without an extension.'],
  ['Reader view', 'A clean reading layout for articles.'],
  ['Extensions', 'Installing from the Chrome Web Store and wider extension support.'],
  ['Developer tools', 'DevTools docked in the window, and real device emulation.'],
]

/** Release notes are short Markdown: paragraphs and `- ` lists. */
function Notes({ text }: { text: string }) {
  return (
    <>
      {text
        .trim()
        .split(/\n\s*\n/)
        .map((block, i) => {
          const lines = block.split('\n')
          const clean = (line: string) => line.replace(/^[-*]\s+/, '').replace(/[*_`]/g, '')
          return lines.every((line) => /^[-*]\s/.test(line)) ? (
            <ul key={i}>
              {lines.map((line, j) => (
                <li key={j}>{clean(line)}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{clean(block)}</p>
          )
        })}
    </>
  )
}

/** Inside the shell, so it can open the shell's download dialog. */
function DownloadButton({ version }: { version: string }) {
  const download = useDownload()
  return (
    <button className="button button-small" onClick={download}>
      Download {version}
    </button>
  )
}

export default function ChangesPage() {
  return (
    <SiteShell page="changes">
      <main id="main" className="changes-page">
        <section className="hero hero-missing hero-page on-dark" aria-labelledby="hero-title">
          <div className="wrap hero-top">
            <div className="row">
              <span className="mark">§0</span>
              <span>What’s new</span>
              <span className="fill" aria-hidden="true"></span>
              <span>From GitHub Releases</span>
            </div>
            <div className="grid hero-grid">
              <h1 id="hero-title" className="c-full">
                What’s new in {BRAND}.
              </h1>
              <p className="c-title hero-sub">
                Every release, newest first. This page is rebuilt from GitHub Releases each time the
                site is published.
              </p>
            </div>
          </div>
        </section>

        <section className="doc-section changes" aria-label="Releases">
          <div className="wrap">
            <ol className="release-list">
              {releases.map((r, i) => (
                <li key={r.version} className="release">
                  <div className="release-meta-col">
                    <p className="release-version">{r.version}</p>
                    <p className="mono">
                      <time dateTime={r.date}>{r.date}</time>
                    </p>
                    {r.prerelease && <p className="release-tag mono">Preview</p>}
                  </div>
                  <div className="release-body">
                    <h2>{r.title}</h2>
                    <Notes text={r.notes} />
                    <p className="release-links">
                      {i === 0 && <DownloadButton version={r.version} />}
                      {r.url && <a href={r.url}>Release on GitHub</a>}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="next-up">
              <h2>Still to come</h2>
              <dl>
                {next.map(([area, what]) => (
                  <div key={area}>
                    <dt>{area}</dt>
                    <dd>{what}</dd>
                  </div>
                ))}
              </dl>
              <p>
                <a className="arrow-link" href={`${SOURCE}/blob/main/docs/ROADMAP.md`}>
                  The full roadmap on GitHub
                </a>
              </p>
            </div>
          </div>
        </section>
      </main>
    </SiteShell>
  )
}
