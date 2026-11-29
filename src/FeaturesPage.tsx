import { Compare } from './components/Compare'
import { Figure } from './components/Figure'
import { SiteShell } from './components/SiteShell'
import { Section } from './components/Section'
import { Atlas } from './sections/Atlas'
import { Faq } from './sections/Faq'
import { Film } from './sections/Film'
import { GetIt } from './sections/GetIt'
import { Move } from './sections/Move'
import { BRAND, figures, release, SOURCE } from './site'

/** Every feature, grouped as the browser README lists them. Limits sit next to the feature they limit. */
const groups: { name: string; items: [string, string][] }[] = [
  {
    name: 'Tabs and Spaces',
    items: [
      [
        'Spaces',
        'Separate tabs and Favorites for each part of your life, with pinned folders, a symbol and a theme each.',
      ],
      [
        'Sidebar',
        'Favorites up top, pinned tabs next, today’s tabs below. Swipe it to change Space.',
      ],
      [
        'Split view',
        'Drag a tab onto another to split them. Page edges pick the direction; up to four live panes share a layout.',
      ],
      [
        'Windows and Profiles',
        'Windows share your saved Spaces. Named Profiles keep separate website data, history and site settings (macOS 14 or later).',
      ],
      ['Private windows', 'Nothing from the window is kept once you close it.'],
    ],
  },
  {
    name: 'Finding your way',
    items: [
      ['Command bar', '⌘T finds an open tab, a pinned tab, a search or a suggestion as you type.'],
      ['Peek', 'Shift-click a link to open it in a card over the page.'],
      [
        'Quick Window',
        'Links from other apps, or an Option-Command-click, open in their own small window. Unused ones close and keep their page in the Archive.',
      ],
      ['Find on page', 'Every match is marked down the scrollbar.'],
      [
        'Library',
        'Downloads, history, archived tabs, media, Spaces and Site Styles in one window.',
      ],
    ],
  },
  {
    name: 'Make it yours',
    items: [
      ['Site Styles', 'Change how a site looks with CSS, an element picker, or opt-in JavaScript.'],
      ['Themes', 'A tint and light or dark for each Space.'],
      ['Keyboard shortcuts', 'Change any of them in Help ▸ Keyboard Shortcuts.'],
      [
        'Extensions',
        'Compatible unpacked WebExtensions with a permission review, on macOS 15.4 or later. Installing from an extension store isn’t supported yet.',
      ],
    ],
  },
  {
    name: 'Powerups',
    items: [
      ['Ask and summarise', 'Ask a page a question or get a summary. Off until you turn it on.'],
      ['Link previews and tab tidying', 'Optional helpers that use the provider you choose.'],
      [
        'Your provider',
        'A local Ollama model, or your own key for Groq, OpenAI, OpenRouter or any OpenAI-compatible service. Keys stay in the macOS Keychain.',
      ],
      [
        'Translation',
        'Translate a page and restore the original on macOS 15; translate a selection on macOS 14.4 or later.',
      ],
    ],
  },
  {
    name: 'Your data',
    items: [
      [
        'Import',
        'Bookmarks and history from Safari, Firefox and Chromium-family browsers, or a bookmarks file. Passwords, cookies and extensions stay behind.',
      ],
      [
        'Saved logins and addresses',
        'Save and fill by hand through the macOS Keychain. Filling never submits a form.',
      ],
      [
        'Local transfer',
        'Export Spaces and browser data with checksums, and restore into a separate folder.',
      ],
      ['No account', `No ${BRAND} account, no ${BRAND} server, no analytics.`],
    ],
  },
]

export default function FeaturesPage() {
  const count = groups.reduce((sum, group) => sum + group.items.length, 0)
  let n = 0
  return (
    <SiteShell page="features">
      <main id="main">
        <section className="hero hero-missing hero-page on-dark" aria-labelledby="hero-title">
          <div className="wrap hero-top">
            <div className="row">
              <span className="mark">§0</span>
              <span>{BRAND} features</span>
              <span className="fill" aria-hidden="true"></span>
              <span>
                {count} entries · from the <a href={`${SOURCE}#features`}>README</a>
              </span>
            </div>
            <div className="grid hero-grid">
              <h1 id="hero-title" className="c-full">
                Everything in the box.
              </h1>
              <p className="c-title hero-sub">
                Every feature in the {release.version} preview, with its limits next to it.
              </p>
            </div>
          </div>
        </section>

        <Section
          id="list"
          mark="§1"
          label="Index"
          fact={`${groups.length} parts · ${count} entries`}
          title="The index."
          full={
            <div className="index">
              {groups.map((group) => (
                <section key={group.name} className="index-part" aria-label={group.name}>
                  <h3>{group.name}</h3>
                  <dl>
                    {group.items.map(([name, body]) => (
                      <div key={name} className="index-entry">
                        <dt>
                          <span className="index-n">{String(++n).padStart(2, '0')}</span>
                          {name}
                        </dt>
                        <dd>{body}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          }
        >
          <p className="lede">
            Grouped the way you’ll reach for them. Try the first four on the home page.
          </p>
        </Section>
        <Section
          id="styles"
          mark="§2"
          label="Site Styles"
          fact="Two real captures"
          title="Before and after."
          full={
            <Figure
              fig={{ ...figures.wikiAfter, marks: [] }}
              n={2}
              media={
                <Compare
                  before={figures.wikiBefore}
                  after={figures.wikiAfter}
                  label="Drag to compare Wikipedia before and after the Site Style"
                />
              }
            />
          }
        >
          <p className="lede">
            The same Wikipedia article in {BRAND}, with and without a Site Style. Drag the handle.
          </p>
        </Section>
        <Film />
        <Atlas />
        <Move />
        <Faq />
        <GetIt mark="§7" />
      </main>
    </SiteShell>
  )
}
