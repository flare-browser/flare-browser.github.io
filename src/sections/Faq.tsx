import { Section } from '../components/Section'
import { faq } from '../site'

export function Faq() {
  return (
    <Section id="faq" title="Questions." sub="Plain answers, before you download.">
      <div className="faq">
        {faq.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </Section>
  )
}
