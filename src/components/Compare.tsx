import { useState } from 'react'
import type { CSSProperties } from 'react'
import { Picture } from './Figure'
import type { Figure as FigureData } from '../site'

/** Two captures of the same page, one over the other. Drag the handle (or use the arrow keys) to compare. */
export function Compare({
  before,
  after,
  label,
}: {
  before: FigureData
  after: FigureData
  label: string
}) {
  const [x, setX] = useState(50)
  return (
    <div className="compare" style={{ '--x': `${x}%` } as CSSProperties}>
      <Picture fig={after} />
      <div className="compare-before">
        <Picture fig={before} />
      </div>
      <span className="compare-line" aria-hidden="true">
        <span className="compare-knob">‹ ›</span>
      </span>
      <span className="compare-tag compare-tag-before" aria-hidden="true">
        Before
      </span>
      <span className="compare-tag compare-tag-after" aria-hidden="true">
        After
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={x}
        aria-label={label}
        aria-valuetext={`${x}% before, ${100 - x}% after`}
        onChange={(e) => setX(Number(e.target.value))}
      />
    </div>
  )
}
