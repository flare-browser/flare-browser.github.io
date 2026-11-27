import { useId } from 'react'

/** A crimson seal pressed onto the hero frame, like the seal on a deed. */
export function Seal() {
  const ring = useId().replace(/:/g, '')
  return (
    <svg
      className="seal"
      viewBox="0 0 160 160"
      role="img"
      aria-label="Seal: owned outright, not leased, MIT license"
    >
      <defs>
        <path id={ring} d="M80 80 m-58 0 a58 58 0 1 1 116 0 a58 58 0 1 1 -116 0" />
      </defs>
      <circle cx="80" cy="80" r="76" fill="var(--crimson)" />
      <circle
        cx="80"
        cy="80"
        r="70"
        fill="none"
        stroke="var(--paper)"
        strokeWidth="1"
        opacity="0.6"
      />
      <circle
        cx="80"
        cy="80"
        r="44"
        fill="none"
        stroke="var(--paper)"
        strokeWidth="1"
        opacity="0.6"
      />
      <text className="seal-ring" fill="var(--paper)">
        <textPath href={`#${ring}`}>OWNED OUTRIGHT · NOT LEASED · MIT LICENSE ·</textPath>
      </text>
      <text className="seal-f" x="80" y="96" textAnchor="middle" fill="var(--paper)">
        F
      </text>
    </svg>
  )
}
