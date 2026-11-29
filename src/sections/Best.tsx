import type { ReactNode } from 'react'
import { Section } from '../components/Section'
import { PeekDemo, SpacesDemo, SplitDemo, StylesDemo } from '../demos/Demos'
import { BRAND } from '../site'

type Feature = {
  id: string
  name: string
  title: string
  body: string
  hint: string
  demo: ReactNode
}

/** Four features, one row each; the sketch alternates sides. Copy is Flare's own from the original tabs. */
const features: Feature[] = [
  {
    id: 'spaces',
    name: 'Spaces',
    title: 'A Space for each part of your day.',
    body: 'Each Space keeps its own tabs, Favorites and colour. Swipe the sidebar, or press its letter, to move between them.',
    hint: 'Press H, L or S, or swipe the sidebar',
    demo: <SpacesDemo />,
  },
  {
    id: 'split',
    name: 'Split view',
    title: 'Four sites, one window.',
    body: 'Drag one tab onto another to put them side by side. Up to four pages share a window.',
    hint: 'Drag the divider, then add a pane',
    demo: <SplitDemo />,
  },
  {
    id: 'peek',
    name: 'Peek',
    title: 'Look before you open.',
    body: 'Shift-click a link to open it in a card over the page. Close it and you’re back where you were.',
    hint: 'Click a link (Shift-click in the app)',
    demo: <PeekDemo />,
  },
  {
    id: 'styles',
    name: 'Site Styles',
    title: 'Make any site read your way.',
    body: 'Restyle any site with your own CSS, or point and click to hide the parts you never read.',
    hint: 'Flip the switch',
    demo: <StylesDemo />,
  },
]

export function Best() {
  return (
    <Section
      id="best"
      dark
      title="Four things you’ll use every day."
      sub={`Each one is a working sketch with made-up sites, not a screenshot. ${BRAND} runs on Chromium, so real pages look the way they do in Chrome.`}
    >
      <ol className="reel" aria-label={`${BRAND} features`}>
        {features.map((f, i) => (
          <li key={f.id} id={`card-${f.id}`} className="reel-row" data-reveal>
            <div className="reel-text">
              <span className="reel-n">
                0{i + 1} · {f.name}
              </span>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
              <p className="reel-hint">
                <span aria-hidden="true">↳</span> {f.hint}
              </p>
            </div>
            <div className="reel-demo">{f.demo}</div>
          </li>
        ))}
      </ol>
      <p className="more-link">
        <a href="#everything">Everything else it does ↓</a>
      </p>
    </Section>
  )
}
