import { Ticks } from '../components/Figure'
import { Icon } from '../components/Icon'
import { InkNote } from '../components/InkNote'
import { Seal } from '../components/Seal'
import { useDownload } from '../download'
import { asset, BRAND, photos, SOURCE, TAGLINE } from '../site'
import { Playground } from '../playground/Playground'

export function Hero() {
  const download = useDownload()
  return (
    <section id="hero" className="hero on-dark" aria-labelledby="hero-title">
      <img
        className="halftone hero-art"
        src={asset(photos.arc.src)}
        width={photos.arc.width}
        height={photos.arc.height}
        alt=""
        fetchPriority="high"
      />
      <div className="wrap hero-top">
        <div className="row">
          <span className="mark">§0</span>
          <span>{BRAND}</span>
          <span className="fill" aria-hidden="true"></span>
          <span>Dev preview · macOS 13+ · MIT</span>
        </div>
        <div className="grid hero-grid">
          <h1 id="hero-title" className="hero-h1">
            {TAGLINE.split(' ').map((word, i) => (
              <span key={i} style={{ '--i': i } as React.CSSProperties}>
                {word}{' '}
              </span>
            ))}
          </h1>
          <div className="hero-aside">
            <p className="hero-sub">
              A free, open-source browser for the Mac. No account, nothing sent home.
            </p>
            <div className="hero-actions">
              <button className="button" onClick={download}>
                Download for Mac
                <Icon name="download" size={16} />
              </button>
              <a className="button button-ghost" href={SOURCE}>
                View source
              </a>
            </div>
            <ul className="hero-jump" aria-label="Jump to a feature">
              {[
                ['Split view', '#proof'],
                ['Peek', '#proof'],
                ['Site Styles', '#proof'],
                ['Command bar', '#atlas'],
                ['Import', '#move'],
              ].map(([name, href]) => (
                <li key={name}>
                  <a href={href}>{name}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="hero-stage">
        <div className="wrap hero-stage-inner" data-ink-region>
          <InkNote
            text="yours. not leased."
            target=".seal"
            className="ink-hero ink-note-right ink-note-light"
            bend={-24}
          />
          <figure className="frame frame-dark hero-figure pg-figure">
            <Playground>
              <Ticks />
            </Playground>
            <figcaption>
              <span>Fig. 1</span> · A sandbox with made-up sites. Click, drag and wander; the real
              app is below.
            </figcaption>
          </figure>
          <Seal />
          <p className="photo-credit hero-credit">{photos.arc.credit}</p>
        </div>
      </div>
    </section>
  )
}
