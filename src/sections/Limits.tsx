import { Section } from '../components/Section'
import { BRAND, SOURCE } from '../site'

/** What the preview doesn't do yet, from the browser README and docs/ROADMAP.md. */
const limits = [
  <>
    It isn’t notarized by Apple yet, so the first open takes one extra step. The one-line Terminal
    install skips it.
  </>,
  <>No sync between Macs yet.</>,
  <>
    No passkeys and no automatic password filling. Logins save and fill by hand, through the macOS
    Keychain.
  </>,
  <>
    Extensions load unpacked, on macOS 15.4 or later. Installing from an extension store isn’t
    supported yet.
  </>,
  <>It needs a Mac with Apple silicon and macOS 13 or later. Translating a page needs macOS 15.</>,
  <>
    Found something else? <a href={`${SOURCE}/issues`}>Open an issue on GitHub</a>, or read the{' '}
    <a href={`${SOURCE}/blob/main/docs/ROADMAP.md`}>roadmap</a>.
  </>,
]

export function Limits() {
  return (
    <Section
      id="limits"
      title="Known issues."
      sub={`${BRAND} is a preview. This is what it doesn’t do yet.`}
    >
      <ul className="limits">
        {limits.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </Section>
  )
}
