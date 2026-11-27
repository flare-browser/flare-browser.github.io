import { SiteShell } from './components/SiteShell'
import { BASE, BRAND } from './site'

/** Served by GitHub Pages as 404.html for any unknown address. */
export default function NotFound() {
  return (
    <SiteShell>
      <main id="main">
        <section className="hero hero-missing on-dark" aria-labelledby="missing-title">
          <div className="wrap hero-top">
            <div className="row">
              <span className="mark">404</span>
              <span>Not found</span>
              <span className="fill" aria-hidden="true"></span>
              <span>No page at this address</span>
            </div>
            <div className="grid hero-grid">
              <h1 id="missing-title" className="c-full">
                Nothing here.
              </h1>
              <p className="c-title hero-sub">
                The address might be mistyped, or the page may have moved. You'll find everything
                about {BRAND} on the home page.
              </p>
              <div className="c-body hero-actions">
                <a className="button" href={BASE}>
                  Back to {BRAND}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </SiteShell>
  )
}
