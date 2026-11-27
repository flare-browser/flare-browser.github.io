import type { ReactNode } from 'react'

/** The one pattern: a mono header row, then a 12-column grid with the title in 4 and the body in 8. */
export function Section({
  id,
  mark,
  label,
  fact,
  title,
  children,
  full,
  dark = false,
  className = '',
}: {
  id: string
  mark: string
  label: string
  fact: ReactNode
  title: ReactNode
  children?: ReactNode
  full?: ReactNode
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
        <div className="row">
          <span className="mark">{mark}</span>
          <span>{label}</span>
          <span className="fill" aria-hidden="true"></span>
          <span>{fact}</span>
        </div>
        <div className="grid">
          <h2 id={`${id}-title`} className="c-title">
            {title}
          </h2>
          <div className="c-body">{children}</div>
          {full && <div className="c-full">{full}</div>}
        </div>
      </div>
    </section>
  )
}
