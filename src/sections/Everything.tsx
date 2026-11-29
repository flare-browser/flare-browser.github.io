import { Section } from '../components/Section'
import { BRAND, SOURCE } from '../site'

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
        'Extensions from Chrome’s store, installed from their store page with Page Tools, and unpacked WebExtensions, with a permission review, on macOS 15.4 or later.',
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
        'Bookmarks from Safari, Firefox and Chromium-family browsers, or a bookmarks file. History, passwords, cookies and extensions stay behind.',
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

export function Everything() {
  const count = groups.reduce((sum, group) => sum + group.items.length, 0)
  return (
    <Section
      id="everything"
      title="Everything else."
      sub={
        <>
          All {count} features in 1.1, with the macOS version where one is needed. The{' '}
          <a href={`${SOURCE}#features`}>README</a> has the details.
        </>
      }
    >
      <div className="feature-groups">
        {groups.map((group) => (
          <section key={group.name} className="feature-group" aria-label={group.name}>
            <h3>{group.name}</h3>
            <dl>
              {group.items.map(([name, body]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{body}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Section>
  )
}
