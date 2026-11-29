import { Section } from '../components/Section'
import { BRAND, SOURCE } from '../site'

const ROADMAP = `${SOURCE}/blob/main/docs/ROADMAP.md`

/** Gaps in 1.1, from the browser README and docs/ROADMAP.md. Remove one when it ships. */
const gaps = [
  {
    name: 'Apple notarization',
    body: 'Not yet, so the first open takes one extra step. The one-line Terminal install skips it.',
  },
  {
    name: 'Sync',
    body: 'Not between Macs yet. You can export a Space as a file and open it on another Mac.',
  },
  {
    name: 'Passwords',
    body: 'No passkeys or automatic filling yet. Logins save and fill by hand, from the macOS Keychain.',
  },
  {
    name: 'Extensions',
    body: 'Extensions need macOS 15.4 or later. Store extensions install from Page Tools on their store page; some Chrome APIs are missing, and automatic updates of store extensions are untested.',
  },
  {
    name: 'Your Mac',
    body: 'Apple silicon and macOS 13 or later. Translating a whole page needs macOS 15.',
  },
]

export function Limits() {
  return (
    <Section
      id="limits"
      title="Not there yet."
      sub={`${BRAND} 1.1 has gaps. Here they are, so none of them catch you out.`}
    >
      <ol className="gaps">
        {gaps.map((gap, i) => (
          <li key={gap.name}>
            <span className="gap-n">0{i + 1}</span>
            <b>{gap.name}</b>
            <span>{gap.body}</span>
          </li>
        ))}
        <li className="gap-more">
          <span className="gap-n">→</span>
          <b>Something else?</b>
          <span>
            <a href={`${SOURCE}/issues`}>Open an issue</a> or read the <a href={ROADMAP}>roadmap</a>
            .
          </span>
        </li>
      </ol>
    </Section>
  )
}
