import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Brand, FlareMark } from './Brand'
import { Icon } from './Icon'
import { ThemeToggle } from './ThemeToggle'
import { DownloadContext } from '../download'
import { useReveal } from '../useReveal'
import { asset, BASE, BRAND, DOWNLOAD_URL, photos, release, SOURCE } from '../site'

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    box.current?.querySelector<HTMLButtonElement>('button')?.focus()
    return () => {
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [])
  return createPortal(
    <div
      className="modal-shade"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="modal"
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
          if (event.key !== 'Tab') return
          const items = box.current?.querySelectorAll<HTMLElement>('a[href],button,summary')
          if (!items?.length) return
          const first = items[0],
            last = items[items.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }}
      >
        <button className="modal-close" aria-label={`Close ${title}`} onClick={onClose}>
          <Icon name="close" />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  )
}

export type Page = 'home' | 'developers' | 'shortcuts' | 'changes' | 'missing'

export function SiteShell({ children, page = 'home' }: { children: ReactNode; page?: Page }) {
  const [menu, setMenu] = useState(false),
    [download, setDownload] = useState(false)
  useReveal()
  const open = () => {
    setMenu(false)
    setDownload(true)
  }
  return (
    <DownloadContext.Provider value={open}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header on-dark">
        <div
          className="header-inner wrap"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setMenu(false)
          }}
        >
          <a className="brand" href={BASE} aria-label={`${BRAND} home`}>
            <Brand />
          </a>
          <button
            className="menu-toggle"
            aria-label="Toggle navigation"
            aria-expanded={menu}
            aria-controls="main-navigation"
            onClick={() => setMenu(!menu)}
          >
            <Icon name={menu ? 'close' : 'sidebar'} />
          </button>
          <nav
            id="main-navigation"
            className={menu ? 'header-nav is-open' : 'header-nav'}
            aria-label="Main navigation"
          >
            <a href={asset('shortcuts/')} aria-current={page === 'shortcuts' ? 'page' : undefined}>
              Shortcuts
            </a>
            <a href={asset('changes/')} aria-current={page === 'changes' ? 'page' : undefined}>
              What's new
            </a>
            <a
              href={asset('developers/')}
              aria-current={page === 'developers' ? 'page' : undefined}
            >
              Developers
            </a>
            <ThemeToggle />
            <button className="button button-small" onClick={open}>
              Download
            </button>
          </nav>
        </div>
      </header>
      {children}
      <footer className="site-footer on-dark">
        <img
          className="halftone footer-art"
          src={asset(photos.plume.src)}
          width={photos.plume.width}
          height={photos.plume.height}
          alt=""
          loading="lazy"
        />
        <div className="footer-inner wrap">
          <div className="row">
            <span className="mark">§7</span>
            <span>Signature</span>
            <span className="fill" aria-hidden="true"></span>
            <span className="footer-build">
              Build {release.version} · {release.buildDate} · sha256{' '}
              <code>{release.sha256.slice(0, 12)}</code>
            </span>
          </div>
          <p className="signature">
            <span>Made in the open.</span> <span>Owned by you.</span>
          </p>
          <div className="footer-meta">
            <a className="brand" href={BASE}>
              <Brand />
            </a>
            <nav className="footer-links" aria-label="Footer">
              <a href={SOURCE}>Source</a>
              <a href={`${SOURCE}/blob/main/LICENSE`}>MIT License</a>
              <a href={asset('shortcuts/')}>Shortcuts</a>
              <a href={asset('changes/')}>What's new</a>
              <a href={`${SOURCE}/blob/main/docs/ROADMAP.md`}>Roadmap</a>
              <a href={`${SOURCE}/blob/main/CONTRIBUTING.md`}>Contribute</a>
              <button onClick={open}>Download</button>
            </nav>
            <p className="photo-credit">{photos.plume.credit}</p>
          </div>
        </div>
      </footer>
      {download && <DownloadDialog onClose={() => setDownload(false)} />}
    </DownloadContext.Provider>
  )
}

/** The one-line install: curl doesn't mark files as downloaded, so macOS doesn't stop the first launch. */
const installCommand = () =>
  `curl -fsSL ${new URL(asset('install.sh'), window.location.href).href} | sh`

function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="install-line">
      <code>{command}</code>
      <button
        type="button"
        className="button button-small"
        onClick={() =>
          navigator.clipboard?.writeText(command).then(
            () => setCopied(true),
            () => {},
          )
        }
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
      <span className="visually-hidden" role="status">
        {copied ? 'Command copied' : ''}
      </span>
    </div>
  )
}

export function DownloadDialog({ onClose }: { onClose: () => void }) {
  const size = (release.sizeBytes / 1048576).toFixed(1)
  return (
    <Modal title={`${BRAND} download`} onClose={onClose}>
      <FlareMark size={56} />
      <h2>Take {BRAND} home.</h2>
      <p>
        Free preview for Macs with Apple silicon, macOS 13 or later. Version {release.version} ·{' '}
        {size} MB.
      </p>

      <section className="install-way" aria-labelledby="install-easy">
        <h3 id="install-easy">
          Easiest: one line in Terminal <span className="install-tag">No warnings</span>
        </h3>
        <ol className="install-steps">
          <li>Open Terminal (press ⌘ Space, type Terminal, press Return).</li>
          <li>Paste this line and press Return.</li>
        </ol>
        <CopyCommand command={installCommand()} />
        <p className="release-facts">
          It downloads {BRAND}, checks it against the published checksum, puts it in Applications
          and opens it. No password needed. Later updates install from inside the app.{' '}
          <a href={asset('install.sh')}>Read the script</a>
        </p>
      </section>

      <section className="install-way" aria-labelledby="install-zip">
        <h3 id="install-zip">Or download the app</h3>
        <a className="button button-ghost-ink" href={DOWNLOAD_URL} download>
          Download .zip
          <Icon name="download" size={16} />
        </a>
        <div className="first-open">
          <p>
            <b>The first time you open it</b>, macOS says “{BRAND}” Not Opened, because the preview
            isn't notarized by Apple yet. It happens once:
          </p>
          <ol className="install-steps">
            <li>
              Open the app from your Downloads folder, then click <b>Done</b> (not Move to Trash).
            </li>
            <li>
              Click this button, which opens <b>Privacy & Security</b> in System Settings:{' '}
              <a
                className="button button-small"
                href="x-apple.systempreferences:com.apple.preference.security"
              >
                Open Privacy & Security
              </a>
            </li>
            <li>
              Scroll down, click <b>Open Anyway</b> next to {BRAND} and enter your Mac password. The
              button stays there for about an hour.
            </li>
          </ol>
          <p>
            On macOS 13 and 14 it's simpler: Control-click the app, choose Open, then Open again.
          </p>
        </div>
      </section>

      <details>
        <summary>Install with Homebrew</summary>
        <pre>brew install --cask flare-browser/flare/flare</pre>
        <p>
          Homebrew keeps it in Applications. {BRAND} updates itself from {BRAND} ▸ Check for
          Updates.
        </p>
      </details>
      <div className="download-links">
        <a href={SOURCE}>Read the source on GitHub</a>
        <a href={asset('downloads/release.json')}>Checksums and build details</a>
      </div>
      <details>
        <summary>Build it yourself</summary>
        <pre>{`./Tools/fetch-chromium.sh\nexport CEF_ROOT="$PWD/build/dependencies/cef_binary_…"\n./Tools/build-chromium.sh`}</pre>
        <p>
          Needs Apple's Command Line Tools, CMake, Python 3 and ripgrep. The README has the details.
        </p>
      </details>
    </Modal>
  )
}
