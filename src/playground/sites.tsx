import { useState } from 'react'
import { asset, photos } from '../site'
import type { PageId } from './pages'

/** A link inside a page. Click opens it in the pane; Shift-click or a long press opens it in Peek. */
function Go({ to, children }: { to: PageId; children: React.ReactNode }) {
  return (
    <a className="pg-link" href={`#${to}`} data-go={to}>
      {children}
    </a>
  )
}

/** The clutter a Boost removes. Every invented site has some. */
function Clutter({ children }: { children: React.ReactNode }) {
  return (
    <div className="pg-clutter" aria-hidden="true">
      {children}
    </div>
  )
}

export function Launch() {
  return (
    <div className="site site-launch">
      <Clutter>
        <span>Subscribe for launch alerts</span>
        <b>Join</b>
      </Clutter>
      <header className="site-top">
        <strong>LAUNCH LOG</strong>
        <nav>
          <span>Missions</span>
          <span>Pads</span>
        </nav>
      </header>
      <div className="launch-hero">
        <img src={asset(photos.liftoff.src)} alt="" loading="lazy" draggable={false} />
        <div>
          <small>Mission 07 · Night launch</small>
          <h3>Liftoff at 02:03 local.</h3>
        </div>
      </div>
      <dl className="launch-stats">
        <div>
          <dt>T+</dt>
          <dd>00:02:41</dd>
        </div>
        <div>
          <dt>Max-Q</dt>
          <dd>passed</dd>
        </div>
        <div>
          <dt>Stage sep</dt>
          <dd>nominal</dd>
        </div>
      </dl>
      <p>
        The crew logged every minute of the climb. Read the <Go to="notes">field notes</Go> or
        browse the <Go to="board">photo board</Go>.
      </p>
    </div>
  )
}

export function Type() {
  return (
    <article className="site site-type">
      <Clutter>
        <span>We use cookies to improve your reading.</span>
        <b>Accept all</b>
      </Clutter>
      <header className="site-top">
        <strong>On Type</strong>
        <span>Issue 12</span>
      </header>
      <aside className="type-promo">
        <Clutter>
          <span>Sponsored · Fonts for every brand</span>
        </Clutter>
      </aside>
      <h3>The quiet craft of setting text.</h3>
      <p className="type-dek">Why a good page disappears, and the reader stays.</p>
      <p>
        Typography is the work of making words easy to live with. A measure of about sixty
        characters, a little air between lines and a steady rhythm let the eye move without noticing
        it moves.
      </p>
      <p>
        Most of the craft is restraint. Pick one family, two weights and a scale, then let the
        content set the pace. See how designers collect references on the{' '}
        <Go to="board">pinboard</Go>, or keep your own in <Go to="notes">field notes</Go>.
      </p>
      <p>
        Screens added new problems: unknown widths, sidebars, banners. A Boost lets you fix the page
        you read every day, once, on your own Mac.
      </p>
    </article>
  )
}

export function Board() {
  const tiles: [string, string, string][] = [
    ['Arc over the cape', photos.arc.src, '70% 30%'],
    ['Plume, long exposure', photos.plume.src, '50% 40%'],
    ['Pad at night', photos.liftoff.src, '30% 60%'],
  ]
  return (
    <div className="site site-board">
      <Clutter>
        <span>Get the app for a better experience</span>
        <b>Open</b>
      </Clutter>
      <header className="site-top">
        <strong>pinboard</strong>
        <span>Launch references · 24 blocks</span>
      </header>
      <div className="board-grid">
        {tiles.map(([label, src, at]) => (
          <figure key={label}>
            <img
              src={asset(src)}
              alt=""
              loading="lazy"
              draggable={false}
              style={{ objectPosition: at }}
            />
            <figcaption>{label}</figcaption>
          </figure>
        ))}
        <figure className="board-text">
          <blockquote>“Leave room for the thing you didn’t plan.”</blockquote>
          <figcaption>Text block</figcaption>
        </figure>
        <figure className="board-swatch">
          <span style={{ background: '#4a0d16' }}></span>
          <span style={{ background: '#b3122e' }}></span>
          <span style={{ background: '#ff8a98' }}></span>
          <span style={{ background: '#f4f1ea' }}></span>
          <figcaption>Palette</figcaption>
        </figure>
        <figure className="board-text">
          <blockquote>
            Read <Go to="type">On Type</Go> for the essay behind this board.
          </blockquote>
          <figcaption>Link</figcaption>
        </figure>
      </div>
    </div>
  )
}

export function Notes() {
  const [done, setDone] = useState([true, false, false, true])
  const items = [
    'Pin the launch log',
    'Split notes beside the article',
    'Peek a link without leaving',
    'Boost the page you read daily',
  ]
  return (
    <div className="site site-notes">
      <header className="site-top">
        <strong>Field Notes</strong>
        <span>Saved on this Mac</span>
      </header>
      <h3>Today</h3>
      <ul>
        {items.map((item, i) => (
          <li key={item}>
            <label>
              <input
                type="checkbox"
                checked={done[i]}
                onChange={() => setDone(done.map((v, j) => (j === i ? !v : v)))}
              />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
      <p>
        Next: compare the <Go to="launch">launch log</Go> with <Go to="radio">night radio</Go>.
      </p>
      <Clutter>
        <span>Upgrade to Notes Pro to sync</span>
      </Clutter>
    </div>
  )
}

export function Radio() {
  const [on, setOn] = useState(false)
  return (
    <div className="site site-radio">
      <Clutter>
        <span>Ad · 0:15 · Skip in 5</span>
      </Clutter>
      <header className="site-top">
        <strong>NIGHT RADIO</strong>
        <span>Live · 94.1</span>
      </header>
      <div className={on ? 'radio-player is-on' : 'radio-player'}>
        <button type="button" onClick={() => setOn(!on)} aria-pressed={on}>
          {on ? 'Pause' : 'Play'}
        </button>
        <div className="radio-bars" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} style={{ '--d': `${(i * 37) % 90}0ms` } as React.CSSProperties}></span>
          ))}
        </div>
        <div>
          <strong>Low Orbit Hours</strong>
          <small>Ambient for late work</small>
        </div>
      </div>
      <p>
        Tonight’s show follows the <Go to="launch">launch</Go>. Nothing plays until you press Play.
      </p>
    </div>
  )
}
