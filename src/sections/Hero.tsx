import { useState } from 'react'
import { Ticks } from '../components/Figure'
import { Icon } from '../components/Icon'
import { useDownload } from '../download'
import { asset, BRAND, photos, SOURCE, TAGLINE } from '../site'
import { Playground } from '../playground/Playground'
import type { Scene, SceneAsk } from '../playground/Playground'

/** Chapters that drive the playground. `hand` says how to do the same thing by hand. */
const chapters: { scene: Scene; name: string; line: string; hand: string }[] = [
  {
    scene: 'split',
    name: 'Split',
    line: 'Four sites, one window.',
    hand: 'By hand: drag a tab from the sidebar onto the edge of a page.',
  },
  {
    scene: 'peek',
    name: 'Peek',
    line: 'Look before you open.',
    hand: 'By hand: Shift-click, or long-press, any link on a page.',
  },
  {
    scene: 'spaces',
    name: 'Spaces',
    line: 'A Space for each part of your day.',
    hand: 'By hand: press H, L or S at the foot of the sidebar.',
  },
  {
    scene: 'boost',
    name: 'Boost',
    line: 'Strip a page back to the words.',
    hand: 'By hand: press Boost in the toolbar. In the app these are Site Styles, your own CSS for a site.',
  },
]

export function Hero() {
  const download = useDownload()
  const [ask, setAsk] = useState<SceneAsk | undefined>()
  const active = chapters.find((c) => c.scene === ask?.name)
  const play = (scene: Scene) => setAsk((a) => ({ name: scene, n: (a?.n ?? 0) + 1 }))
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
          </div>
        </div>
        <div className="chapters-wrap" id="try">
          <div className="row">
            <span className="mark">§1</span>
            <span>Try it</span>
            <span className="fill" aria-hidden="true"></span>
            <span>A sketch in HTML, with made-up sites</span>
          </div>
          <ol className="chapters" aria-label="Show a feature in the sketch">
            {chapters.map((c, i) => (
              <li key={c.scene}>
                <button
                  type="button"
                  className="chapter"
                  aria-pressed={active?.scene === c.scene}
                  aria-controls="playground"
                  onClick={() => play(c.scene)}
                >
                  <span className="chapter-n">0{i + 1}</span>
                  <span className="chapter-name">{c.name}</span>
                  <span className="chapter-line">{c.line}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="hero-stage">
        <div className="wrap hero-stage-inner" data-ink-region>
          <figure className="frame frame-dark hero-figure pg-figure" id="playground">
            <Playground scene={ask}>
              <Ticks />
            </Playground>
            <figcaption aria-live="polite">
              <span>Fig. 1</span> ·{' '}
              {active
                ? active.hand
                : 'A sandbox with made-up sites. Pick a chapter above, or click, drag and wander; the real app is below.'}
            </figcaption>
          </figure>
          <p className="photo-credit hero-credit">{photos.arc.credit}</p>
        </div>
      </div>
    </section>
  )
}
