import { useRef, useState } from 'react'
import { SiteShell } from './components/SiteShell'
import { InkNote } from './components/InkNote'
import { Figure } from './components/Figure'
import { Section } from './components/Section'
import { BRAND, figures, SOURCE } from './site'

const sample = `<!doctype html><meta charset="utf-8"><title>Responsive sample</title><style>*{box-sizing:border-box}body{margin:0;background:#f2f3ee;color:#2b302e;font:16px system-ui;padding:28px}nav{border-bottom:1px solid #c8d0c4;padding-bottom:18px}h1{font-size:clamp(32px,5vw,62px);letter-spacing:-2px;line-height:1.08;font-weight:550;margin:36px 0 20px}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:28px 0}.card{background:#dfe6d8;border-radius:8px;padding:24px;min-height:150px}.card:nth-child(2){background:#f0d4d7}.card:nth-child(3){background:#d9cedb}p{line-height:1.7;max-width:480px}button{border:0;padding:12px 18px;background:#344536;color:#fff;border-radius:6px;font:inherit;cursor:pointer}@media(max-width:520px){.cards{grid-template-columns:1fr}.card{min-height:90px}}button:focus-visible{outline:3px solid #7d5064;outline-offset:4px}</style><nav>Local layout sample</nav><h1>A page with room<br>to change.</h1><p>Resize this sample, run one of the available expressions or inspect its current HTML.</p><div class="cards"><article class="card">Collect a few references.</article><article class="card">Put two ideas together.</article><article class="card">Make something of your own.</article></div><button id="save" onclick="this.textContent='Saved to your notebook'">Save this thought</button>`

const expressions = [
  'document.title',
  'window.innerWidth',
  'document.querySelectorAll(".card").length',
  'document.querySelector("h1").textContent',
]

export default function DeveloperPage() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [width, setWidth] = useState(768),
    [custom, setCustom] = useState('768'),
    [error, setError] = useState(''),
    [expression, setExpression] = useState(expressions[0]),
    [output, setOutput] = useState(''),
    [source, setSource] = useState(''),
    [panel, setPanel] = useState('console')

  function run() {
    const doc = frame.current?.contentDocument
    if (!doc) return
    const index = expressions.indexOf(expression)
    const result =
      index === 0
        ? doc.title
        : index === 1
          ? frame.current?.contentWindow?.innerWidth
          : index === 2
            ? doc.querySelectorAll('.card').length
            : doc.querySelector('h1')?.textContent
    setOutput(String(result))
  }

  return (
    <SiteShell page="developers">
      <main id="main" className="developer-page">
        <section id="hero" className="hero hero-compact on-dark" aria-labelledby="hero-title">
          <div className="wrap hero-top">
            <div className="row">
              <span className="mark">§0</span>
              <span>{BRAND} for developers</span>
              <span className="fill" aria-hidden="true"></span>
              <span>Developer Mode · Settings</span>
            </div>
            <div className="grid hero-grid">
              <h1 id="hero-title" className="c-full">
                Your page, at any width.
              </h1>
              <p className="c-title hero-sub">
                On localhost pages, a Developer Mode bar gives you reload, Copy URL, Inspect Element
                and the console. Chromium DevTools is one shortcut away (⌥⌘I).
              </p>
              <div className="c-body hero-actions">
                <a className="button" href="#workbench">
                  Try the sample below
                </a>
              </div>
            </div>
          </div>
          <div className="hero-stage">
            <div className="wrap hero-stage-inner">
              <Figure fig={figures.developer} n={1} priority dark className="hero-figure" />
            </div>
          </div>
        </section>

        <Section
          id="workbench"
          mark="§1"
          label="Sample"
          fact="Runs in this page, not the browser"
          title="Try a different width."
          full={
            <div className="workbench">
              <div className="workbench-header">
                <strong>Website sample</strong>
                <div className="viewport-presets" role="group" aria-label="Viewport presets">
                  {[
                    [390, 'Phone'],
                    [768, 'Tablet'],
                    [1024, 'Desktop'],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      aria-label={`${label} viewport ${value} pixels`}
                      aria-pressed={width === value}
                      onClick={() => {
                        setWidth(Number(value))
                        setCustom(String(value))
                        setError('')
                      }}
                    >
                      {label}
                      <small>{value}</small>
                    </button>
                  ))}
                </div>
                <span className="width-readout" aria-live="polite">
                  {width} px
                </span>
              </div>

              <div className="workbench-grid">
                <div className="fixture-scroll">
                  <iframe
                    title="Responsive sample page"
                    ref={frame}
                    srcDoc={sample}
                    style={{ width }}
                  />
                </div>
                <aside className="sample-tools">
                  <form
                    noValidate
                    onSubmit={(event) => {
                      event.preventDefault()
                      const n = Math.floor(Number(custom))
                      if (!Number.isFinite(n) || n < 320 || n > 1440) {
                        setError('Enter a whole number between 320 and 1440.')
                        return
                      }
                      setWidth(n)
                      setError('')
                    }}
                  >
                    <label htmlFor="viewport-width">Custom viewport width</label>
                    <div>
                      <input
                        id="viewport-width"
                        type="number"
                        inputMode="numeric"
                        min={320}
                        max={1440}
                        value={custom}
                        onChange={(event) => setCustom(event.target.value)}
                      />
                      <button type="submit">Apply</button>
                    </div>
                    {error && <p role="alert">{error}</p>}
                  </form>
                  <div className="sample-panel-tabs" role="group" aria-label="Sample tools">
                    {['console', 'source'].map((value) => (
                      <button
                        key={value}
                        aria-pressed={panel === value}
                        onClick={() => {
                          setPanel(value)
                          if (value === 'source')
                            setSource(
                              frame.current?.contentDocument?.documentElement.outerHTML ?? '',
                            )
                        }}
                      >
                        {value === 'console' ? 'Console' : 'Rendered source'}
                      </button>
                    ))}
                  </div>
                  {panel === 'console' ? (
                    <div className="sample-console">
                      <label htmlFor="sample-expression">Read the sample page</label>
                      <select
                        id="sample-expression"
                        value={expression}
                        onChange={(event) => setExpression(event.target.value)}
                      >
                        {expressions.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                      <button onClick={run}>Run expression</button>
                      <output aria-live="polite">
                        {output || 'Choose an expression and run it.'}
                      </output>
                      <p>
                        Pick one of four read-only expressions. This sample doesn't run custom code.
                      </p>
                    </div>
                  ) : (
                    <div className="sample-source">
                      <button
                        onClick={() =>
                          setSource(frame.current?.contentDocument?.documentElement.outerHTML ?? '')
                        }
                      >
                        Refresh rendered source
                      </button>
                      <pre>{source}</pre>
                    </div>
                  )}
                </aside>
              </div>
            </div>
          }
        >
          <p className="lede">
            This sample runs inside this web page, not in {BRAND}. It gives you a feel for the
            toolbar. Resize a layout, read its DOM and look at its source.
          </p>
        </Section>

        <Section
          id="tools"
          mark="§2"
          label="In the app"
          fact="Developer Mode toolbar"
          title="What the toolbar does."
        >
          <dl className="tool-list">
            {tools.map(([name, body]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{body}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section
          id="build"
          mark="§3"
          label="Source"
          fact="MIT · Chromium engine (CEF)"
          title="Build the browser yourself."
        >
          <p className="lede">
            {BRAND} is written in Swift, SwiftUI and Objective-C++ on the Chromium Embedded
            Framework. Building needs Apple's Command Line Tools, CMake, Python 3 and ripgrep; the
            first script downloads the pinned engine.
          </p>
          <div className="build-wrap" data-ink-region>
            <pre className="build-steps">
              <code>{`./Tools/fetch-chromium.sh\nexport CEF_ROOT="$PWD/build/dependencies/cef_binary_…_macosarm64"\n./Tools/build-chromium.sh`}</code>
            </pre>
            <InkNote text="fork it." target=".build-steps" className="ink-build" bend={-20} />
          </div>
          <p>
            <a className="arrow-link" href={`${SOURCE}/blob/main/docs/ROADMAP.md`}>
              See what's finished and what's still in progress on the roadmap
            </a>
          </p>
        </Section>
      </main>
    </SiteShell>
  )
}

const tools = [
  [
    'Device sizes',
    'Tools ▸ Emulate Device: Phone 390, Large Phone 430, Tablet 768 or Small Laptop 1024.',
  ],
  [
    'Console and DevTools',
    'Chromium DevTools for any page (⌥⌘I), and the console straight from the Developer Mode bar.',
  ],
  [
    'Page captures',
    "Capture what's on screen, or the whole page as a tall portrait at a fixed width.",
  ],
  [
    'Inspect Element',
    'On localhost pages the Developer Mode bar opens the inspector on what you click.',
  ],
  [
    'Clean reloads',
    'Clear Cache and Reload, or Clear Cookies and Reload, without touching other sites.',
  ],
] as const
