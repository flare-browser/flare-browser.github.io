import type { ReactNode } from 'react'

/** The one pattern: a large title, one line under it, then the section's content at full width. */
export function Section({
  id,
  title,
  sub,
  children,
  dark = false,
  className = '',
}: {
  id: string
  title: ReactNode
  sub?: ReactNode
  children?: ReactNode
  dark?: boolean
  className?: string
}) {
  return (
    <section
      id={id}
      className={`doc-section ${dark ? 'band on-dark' : ''} ${className}`}
      aria-labelledby={`${id}-title`}
    >
      <div className="wrap">
        <header className="section-head">
          <h2 id={`${id}-title`}>{title}</h2>
          {sub && <p className="section-sub">{sub}</p>}
        </header>
        <div className="section-body">{children}</div>
      </div>
    </section>
  )
}
