import type { ReactNode } from 'react'
import { Section } from '../components/Section'
import { CommandDemo, PeekDemo, SpacesDemo, SplitDemo, StylesDemo } from '../demos/Demos'
import { BRAND, SOURCE } from '../site'

type Card = {
  id: string
  title: string
  body: string
  hint: string
  demo: ReactNode
  size?: 'wide'
}

const cards: Card[] = [
  {
    id: 'spaces',
    size: 'wide',
    title: 'Spaces',
    body: 'One for work, one for home, one for the side project. Each keeps its own tabs, Favorites and colour.',
    hint: 'Click a Space, or use ← →',
    demo: <SpacesDemo />,
  },
  {
    id: 'command',
    title: 'One box for everything',
    body: '⌘T, then type. It finds an open tab, a pinned tab, a Space or a search.',
    hint: 'Type, then ↑ ↓ and Return',
    demo: <CommandDemo />,
  },
  {
    id: 'split',
    title: 'Split view',
    body: 'Drag a tab onto a page to put them side by side. Up to four share a window.',
    hint: 'Drag the divider, add a pane',
    demo: <SplitDemo />,
  },
  {
    id: 'peek',
    title: 'Peek',
    body: 'Shift-click a link and it opens in a card over the page. Close it and you’re back.',
    hint: 'Click a link (Shift-click in the app)',
    demo: <PeekDemo />,
  },
  {
    id: 'styles',
    title: 'Site Styles',
    body: 'Restyle any site with your own CSS, or point at the parts to hide.',
    hint: 'Flip the switch',
    demo: <StylesDemo />,
  },
]

export function Best() {
  return (
    <Section
      id="best"
      dark
      title="What it does best."
      sub={
        <>
          Try them here: these are small sketches built in HTML, with made-up sites. Flare runs on
          Chromium, so real sites work as they do in Chrome. And if you miss something,{' '}
          <a href={SOURCE}>the source is yours</a>.
        </>
      }
    >
      <ul className="cards" aria-label={`${BRAND} features`}>
        {cards.map((card) => (
          <li
            key={card.id}
            id={`card-${card.id}`}
            className={`card${card.size ? ` card-${card.size}` : ''}`}
            data-reveal
          >
            <div className="card-text">
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </div>
            <div className="card-media">{card.demo}</div>
            <p className="card-hint">
              <span aria-hidden="true">↳</span> {card.hint}
            </p>
          </li>
        ))}
      </ul>
      <p className="more-link">
        <a href="#everything">See everything {BRAND} does →</a>
      </p>
    </Section>
  )
}
