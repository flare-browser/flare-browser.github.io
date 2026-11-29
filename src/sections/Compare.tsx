import { Section } from '../components/Section'
import { BRAND, SOURCE } from '../site'

/*
  Flare next to the browsers people already have, checked in November 2026. Rows where Flare falls behind stay in:
  remove a row only when it stops being true. Every number links to its readings.
*/

type Mark = 'yes' | 'part' | 'no' | 'none'
type Cell = [Mark, string]
type Row = { what: string; cells: [Cell, Cell, Cell, Cell] }
type Group = { name: string; rows: Row[] }

const browsers = [BRAND, 'Chrome', 'Safari', 'Brave']
const BENCH = `${SOURCE}/blob/main/docs/benchmarks/README.md`

const groups: Group[] = [
  {
    name: 'Yours',
    rows: [
      {
        what: 'Source code',
        cells: [
          ['yes', 'All of it, MIT'],
          ['part', 'Closed; Chromium is open'],
          ['part', 'Closed; WebKit is open'],
          ['yes', 'Open, MPL 2.0'],
        ],
      },
    ],
  },
  {
    name: 'Every day',
    rows: [
      {
        what: 'Spaces: sets of tabs in one window, each with its own colour',
        cells: [
          ['yes', 'Yes'],
          ['part', 'Tab groups'],
          ['part', 'Tab groups, Profiles'],
          ['part', 'Tab groups'],
        ],
      },
      {
        what: 'Split view',
        cells: [
          ['yes', 'Up to four panes'],
          ['part', 'Two tabs'],
          ['no', 'No'],
          ['part', 'Two tabs'],
        ],
      },
      {
        what: 'Restyle a site: CSS, scripts, element picker',
        cells: [
          ['yes', 'Built in'],
          ['part', 'With an extension'],
          ['part', 'With an extension'],
          ['part', 'With an extension'],
        ],
      },
      {
        what: 'AI on your own model or key',
        cells: [
          ['yes', 'Optional: Ollama or your key'],
          ['no', 'Gemini only'],
          ['no', 'Apple Intelligence only'],
          ['yes', 'Leo, or your own model'],
        ],
      },
    ],
  },
  {
    name: 'Measured',
    rows: [
      {
        what: 'Memory with one page open',
        cells: [
          ['yes', '255 MB'],
          ['no', '414 MB'],
          ['none', 'Not measured'],
          ['yes', '212 MB'],
        ],
      },
      {
        what: 'Memory with ten sites open',
        cells: [
          ['no', '1,724 MB'],
          ['yes', '1,304 MB'],
          ['none', 'Not measured'],
          ['part', '1,658 MB'],
        ],
      },
      {
        what: 'Launch, to a visible window',
        cells: [
          ['yes', '0.38 s'],
          ['yes', '0.37 s'],
          ['none', 'Not measured'],
          ['yes', '0.36 s'],
        ],
      },
    ],
  },
  {
    name: 'Still behind',
    rows: [
      {
        what: 'Engine updates',
        cells: [
          ['no', 'Chromium 158; you install each release'],
          ['yes', 'Current, updates itself'],
          ['yes', 'Through Software Update'],
          ['yes', 'Current, updates itself'],
        ],
      },
      {
        what: 'Notarized by Apple',
        cells: [
          ['no', 'Not yet'],
          ['yes', 'Yes'],
          ['yes', 'Yes'],
          ['yes', 'Yes'],
        ],
      },
      {
        what: 'Extensions',
        cells: [
          ['part', 'Chrome’s store, from Page Tools; macOS 15.4+'],
          ['yes', 'Its own store'],
          ['yes', 'App Store'],
          ['yes', 'Chrome’s store'],
        ],
      },
    ],
  },
]

const markLabel: Record<Mark, string> = {
  yes: 'Yes',
  part: 'Partly',
  no: 'No',
  none: '',
}

export function Compare() {
  return (
    <Section
      id="compare"
      title="Next to the others."
      sub={`How ${BRAND} compares with Chrome, Safari and Brave, including where it falls behind. Checked November 2026.`}
    >
      <div className="cmp-scroll" tabIndex={0} role="region" aria-label="Comparison table">
        <table className="cmp">
          <thead>
            <tr>
              <td />
              {browsers.map((b, i) => (
                <th key={b} scope="col" className={i === 0 ? 'cmp-us' : undefined}>
                  {b}
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g.name}>
              <tr className="cmp-group">
                <th scope="rowgroup" colSpan={5}>
                  {g.name}
                </th>
              </tr>
              {g.rows.map((r) => (
                <tr key={r.what}>
                  <th scope="row">{r.what}</th>
                  {r.cells.map(([mark, text], i) => (
                    <td key={i} className={i === 0 ? 'cmp-us' : undefined}>
                      <span className={`cmp-mark cmp-${mark}`} aria-hidden="true" />
                      {mark !== 'none' && (
                        <span className="visually-hidden">{markLabel[mark]}: </span>
                      )}
                      {text}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <p className="cmp-notes">
        Flare 1.1.0, Chrome 158 and Brave 158 on a MacBook Air (M3, 16 GB) on 29 November 2026, with Orbit’s
        published benchmark script, unchanged: medians of seven warm starts and three memory readings. The Mac
        was busy with other work during the run, the same for every browser, so small gaps are noise.{' '}
        <a href={BENCH}>Every reading</a>. Sources for the others:{' '}
        <a href="https://support.google.com/chrome/answer/16971124">Chrome split view</a>,{' '}
        <a href="https://support.brave.app/hc/en-us/articles/35087087593997">Brave split view</a>,{' '}
        <a href="https://support.brave.app/hc/articles/34070140231821">Brave’s own-model AI</a>.
      </p>
    </Section>
  )
}
