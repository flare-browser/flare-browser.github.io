import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Compare } from '../components/Compare'
import { Figure } from '../components/Figure'
import { Section } from '../components/Section'
import { BRAND, figures } from '../site'

const plates = [
  {
    id: 'split',
    label: 'Split',
    fig: figures.split4,
    title: 'Four sites, one window.',
    body: 'Drag one tab onto another to put them side by side. Up to four pages share a window.',
  },
  {
    id: 'peek',
    label: 'Peek',
    fig: figures.peek,
    title: 'Look before you open.',
    body: "Shift-click a link to open it in a card over the page. Close it and you're back where you were.",
  },
  {
    id: 'boosts',
    label: 'Site Styles',
    fig: figures.wikiAfter,
    title: 'Make any site read your way.',
    body: 'Restyle any site with your own CSS, or point and click to hide parts. Drag the handle to see Wikipedia before and after.',
  },
]

export function Plates() {
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const select = (i: number) => {
    const next = (i + plates.length) % plates.length
    setActive(next)
    tabs.current[next]?.focus()
  }
  const onKey = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowRight: active + 1,
      ArrowLeft: active - 1,
      Home: 0,
      End: plates.length - 1,
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    select(moves[event.key])
  }
  return (
    <Section
      id="proof"
      mark="§1"
      label="What it does"
      fact="Chromium engine · real websites"
      title="Three things you’ll use every day."
      full={
        <div className="plates">
          <div className="tablist" role="tablist" aria-label="Features" onKeyDown={onKey}>
            {plates.map((plate, i) => (
              <button
                key={plate.id}
                ref={(el) => {
                  tabs.current[i] = el
                }}
                id={`tab-${plate.id}`}
                role="tab"
                aria-selected={i === active}
                aria-controls={`panel-${plate.id}`}
                tabIndex={i === active ? 0 : -1}
                className="tab"
                onClick={() => setActive(i)}
              >
                <span className="mark">0{i + 1}</span> {plate.label}
              </button>
            ))}
          </div>
          {plates.map((plate, i) => (
            <div
              key={plate.id}
              id={`panel-${plate.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${plate.id}`}
              hidden={i !== active}
              className="grid panel"
            >
              <div className="c-title panel-copy">
                <h3>{plate.title}</h3>
                <p>{plate.body}</p>
              </div>
              <div className="c-body">
                <Figure
                  fig={plate.id === 'boosts' ? { ...plate.fig, marks: [] } : plate.fig}
                  n={i + 3}
                  media={
                    plate.id === 'boosts' ? (
                      <Compare
                        before={figures.wikiBefore}
                        after={figures.wikiAfter}
                        label="Drag to compare Wikipedia before and after the Site Style"
                      />
                    ) : undefined
                  }
                />
              </div>
            </div>
          ))}
        </div>
      }
    >
      <p className="lede">
        Pages look the way they do in Chrome, because {BRAND} runs on Chromium.
      </p>
    </Section>
  )
}
