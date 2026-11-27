import type { ReactNode } from 'react'
import { asset, CAPTURED } from '../site'
import type { Figure as FigureData } from '../site'

export const Ticks = () => (
  <>
    <span className="tick tick-tl" aria-hidden="true"></span>
    <span className="tick tick-tr" aria-hidden="true"></span>
    <span className="tick tick-bl" aria-hidden="true"></span>
    <span className="tick tick-br" aria-hidden="true"></span>
  </>
)

/** Frames never get wider than the 1240 px column; the full file is the 2x capture. */
const sizes = '(max-width: 1240px) calc(100vw - 32px), 1240px'

export function Picture({ fig, priority = false }: { fig: FigureData; priority?: boolean }) {
  // Small captures (the import panel) have one size; the rest have a 1280 px copy too.
  const set = (ext: string) =>
    fig.width <= 1280
      ? asset(`${fig.src}.${ext}`)
      : `${asset(`${fig.src}-1280.${ext}`)} 1280w, ${asset(`${fig.src}.${ext}`)} ${fig.width}w`
  return (
    <picture>
      <source srcSet={set('avif')} sizes={sizes} type="image/avif" />
      <img
        src={asset(`${fig.src}.webp`)}
        srcSet={set('webp')}
        sizes={sizes}
        width={fig.width}
        height={fig.height}
        alt={fig.alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
      />
    </picture>
  )
}

/** A native capture in the shared frame: white mat, crimson corner ticks, overlay marks, mono caption. */
export function Figure({
  fig,
  n,
  priority = false,
  dark = false,
  className = '',
  media,
  children,
}: {
  fig: FigureData
  n: number
  priority?: boolean
  dark?: boolean
  className?: string
  media?: ReactNode
  children?: ReactNode
}) {
  return (
    <figure
      className={`frame plate-figure ${dark ? 'frame-dark' : ''} ${className}`}
      data-reveal={priority ? undefined : true}
    >
      <div className="frame-media">
        {media ?? <Picture fig={fig} priority={priority} />}
        {fig.marks?.map((mark, i) => (
          <span
            key={mark.label}
            className="mark-box"
            aria-hidden="true"
            style={{
              left: `${mark.x}%`,
              top: `${mark.y}%`,
              width: `${mark.w}%`,
              height: `${mark.h}%`,
              ['--n' as string]: i,
            }}
          >
            <span className="mark-label">{mark.label}</span>
          </span>
        ))}
        {children}
        <Ticks />
      </div>
      <figcaption>
        <span>Fig. {n}</span> · {fig.caption} · native capture, {CAPTURED}
      </figcaption>
    </figure>
  )
}
