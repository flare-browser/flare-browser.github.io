import { useEffect, useState } from 'react'
import { FlareMark } from '../components/Brand'
import { CopyCommand } from '../components/CopyCommand'
import { Icon } from '../components/Icon'
import { installCommand, useDownload } from '../download'
import { BRAND, release, SOURCE } from '../site'

type Repo = { stars: number; pushed: string }

/** Public numbers from GitHub, fetched in the visitor's browser. Hidden when GitHub can't answer (or the repo is private). */
function useRepo() {
  const [repo, setRepo] = useState<Repo | null>(null)
  useEffect(() => {
    const path = new URL(SOURCE).pathname
    const ask = new AbortController()
    fetch(`https://api.github.com/repos${path}`, { signal: ask.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        // Show the numbers only if GitHub sent both in the shape we expect.
        if (typeof j?.stargazers_count === 'number' && typeof j?.pushed_at === 'string')
          setRepo({ stars: j.stargazers_count, pushed: j.pushed_at })
      })
      .catch(() => {})
    return () => ask.abort()
  }, [])
  return repo
}

export function GetIt() {
  const download = useDownload()
  const repo = useRepo()
  const size = (release.sizeBytes / 1048576).toFixed(1)
  return (
    <section id="get" className="get on-dark" aria-labelledby="get-title">
      <div className="wrap">
        <div className="get-body">
          <FlareMark size={88} />
          <h2 id="get-title">Get {BRAND}</h2>
          <p className="get-sub">
            Free and open source. macOS 13 or later, on a Mac with Apple silicon.
          </p>
          <div className="get-actions">
            <button className="button" onClick={download}>
              Download for Mac
              <Icon name="download" size={16} />
            </button>
            <a className="button button-ghost" href={SOURCE}>
              Star it on GitHub
            </a>
          </div>
          <ul className="get-stats">
            <li>
              <b>{release.version}</b> preview
            </li>
            <li>
              <b>{size} MB</b> download
            </li>
            <li>
              <b>Chromium</b> engine
            </li>
            <li>
              <b>MIT</b> license
            </li>
            {repo && (
              <li>
                <b>{repo.stars.toLocaleString('en')}</b> GitHub stars
              </li>
            )}
            {repo && (
              <li>
                last commit <b>{repo.pushed.slice(0, 10)}</b>
              </li>
            )}
          </ul>
          <div className="get-install">
            <p>
              Or paste this into Terminal. It installs {BRAND} and opens it, with no macOS warning:
            </p>
            <CopyCommand command={installCommand()} />
            <p>With Homebrew:</p>
            <CopyCommand command="brew install --cask flare-browser/flare/flare" />
          </div>
        </div>
      </div>
    </section>
  )
}
