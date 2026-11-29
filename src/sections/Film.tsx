import { Section } from '../components/Section'
import { asset, FILM } from '../site'

export function Film() {
  return (
    <Section
      id="film"
      dark
      mark="§3"
      label="The film"
      fact="36 s · captions · sound"
      title="Thirty seconds of the real app."
      full={
        <div className="frame frame-dark film-frame" data-reveal>
          <div className="frame-media">
            <video
              controls
              preload="none"
              playsInline
              poster={asset(FILM.poster)}
              width="1920"
              height="1350"
            >
              <source src={asset(FILM.video)} type="video/mp4" />
              <track
                kind="captions"
                src={asset(FILM.captions)}
                srcLang="en"
                label="English"
                default
              />
            </video>
            <span className="tick tick-tl" aria-hidden="true"></span>
            <span className="tick tick-tr" aria-hidden="true"></span>
            <span className="tick tick-bl" aria-hidden="true"></span>
            <span className="tick tick-br" aria-hidden="true"></span>
          </div>
        </div>
      }
    >
      <p className="lede">Recorded from the real app on real websites.</p>
    </Section>
  )
}
