import { Section } from '../components/Section'
import { BRAND, release, SOURCE } from '../site'

const ROADMAP = `${SOURCE}/blob/main/docs/ROADMAP.md`
const README = `${SOURCE}#features`

/** What the preview still lacks, from the browser README and docs/ROADMAP.md. Remove a line when it ships. */
const rows = [
  {
    label: 'Apple notarization',
    value: 'not yet; the Terminal install skips the warning',
    href: ROADMAP,
  },
  { label: 'Sync between your Macs', value: 'not yet', href: ROADMAP },
  { label: 'Passkeys', value: 'not yet', href: ROADMAP },
  {
    label: 'Automatic password filling',
    value: 'not yet; logins fill by hand from the Keychain',
    href: README,
  },
  {
    label: 'Extensions from a store',
    value: 'not yet; unpacked ones work on macOS 15.4+',
    href: README,
  },
  { label: 'Built-in ad blocking', value: 'not yet', href: ROADMAP },
  { label: 'Macs without Apple silicon', value: 'not supported', href: README },
]

export function Owed() {
  return (
    <Section
      id="owed"
      mark="§3"
      label="Still owed"
      fact="From the README and roadmap"
      title="What we still owe you."
    >
      <div className="iou-wrap" data-ink-region>
        <div className="iou">
          <span className="iou-stamp" aria-hidden="true">
            IOU
          </span>
          <p className="receipt-head mono">
            {BRAND.toUpperCase()} · IOU · DEV PREVIEW {release.version}
          </p>
          <dl>
            {rows.map((row, i) => (
              <div
                className="receipt-row"
                key={row.label}
                data-reveal
                style={{ '--i': i } as React.CSSProperties}
              >
                <dt>{row.label}</dt>
                <dd>
                  <a href={row.href}>
                    {row.value}
                    <span className="visually-hidden"> (source for {row.label})</span>
                  </a>
                </dd>
              </div>
            ))}
            <div
              className="receipt-row receipt-total"
              data-reveal
              style={{ '--i': rows.length } as React.CSSProperties}
            >
              <dt>Due</dt>
              <dd>
                <a href={ROADMAP}>when it’s ready, in the open</a>
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <p className="lede">
        {BRAND} is a preview. These are the gaps, written down where you can check them.
      </p>
    </Section>
  )
}
