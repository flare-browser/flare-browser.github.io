import { InkNote } from '../components/InkNote'
import { Section } from '../components/Section'
import { BRAND, SOURCE } from '../site'

const DATA = `${SOURCE}/blob/main/docs/DATA.md`
const PRIVACY = `${SOURCE}/blob/main/README.md#data-and-privacy`
const rows = [
  { label: 'Accounts required', value: '0', href: `${SOURCE}#readme` },
  {
    label: `${BRAND} servers contacted`,
    value: '0, unless you check for updates',
    href: `${SOURCE}#readme`,
  },
  { label: 'Analytics and telemetry', value: 'none', href: PRIVACY },
  {
    label: 'Search suggestions',
    value: 'from your search engine; you can turn them off',
    href: PRIVACY,
  },
  {
    label: 'Where your Spaces live',
    value: '~/Library/Application Support/FlareChromiumPreview',
    href: DATA,
  },
  { label: 'License', value: 'MIT', href: `${SOURCE}/blob/main/LICENSE` },
]

export function Receipt() {
  return (
    <Section
      id="yours"
      mark="§3"
      label="Ownership"
      fact="Every line links to its proof"
      title="The fine print, in plain words."
    >
      <div className="receipt-wrap" data-ink-region>
        <div className="receipt">
          <p className="receipt-head mono">
            {BRAND.toUpperCase()} · RECEIPT · KEEP FOR YOUR RECORDS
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
              <dt>Total owed</dt>
              <dd>nothing</dd>
            </div>
          </dl>
        </div>
        <InkNote
          text="nothing. really."
          target=".receipt-total dd"
          className="ink-receipt"
          bend={40}
        />
      </div>
      <p className="lede">
        Every line links to its proof. {BRAND} still uses the network for the pages you visit, like
        any browser.
      </p>
    </Section>
  )
}
