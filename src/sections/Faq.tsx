import { Section } from '../components/Section'
import { faq } from '../site'

export function Faq() {
  return (
    <Section id="faq" mark="§6" label="Questions" fact="Plain answers" title="Before you download.">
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
