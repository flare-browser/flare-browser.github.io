import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useReducedMotion } from '../useMotion'

// Original single-line pen strokes. Each character is drawn, rather than revealed as a text block.
const glyphs: Record<string, [number, string]> = {
  a: [12, 'M10 8C3 4 0 16 5 17Q9 18 11 8L9 17Q10 19 13 15'],
  b: [12, 'M2 17Q8 -5 7 1L3 15C10 1 16 13 8 17Q4 19 3 15'],
  c: [11, 'M10 8C5 3 -1 14 4 17Q7 19 11 14'],
  d: [13, 'M11 8C3 4 0 16 5 17Q10 18 14 0L10 16Q10 19 14 15'],
  e: [11, 'M2 12Q13 10 8 7C3 4 -2 16 5 18Q9 19 12 14'],
  f: [9, 'M0 24Q3 -1 9 0Q12 2 8 5M0 9L10 8'],
  g: [12, 'M10 8C3 4 0 16 5 17Q10 17 11 8L8 23Q3 30 0 23M1 23L12 16'],
  h: [12, 'M1 18Q9 -5 7 1L3 15Q13 0 11 13L10 17Q12 19 14 15'],
  i: [6, 'M4 8L2 16Q2 19 7 15M5 3L5.2 2.8'],
  j: [7, 'M6 8L3 23Q0 29 -2 24M7 3L7.2 2.8'],
  k: [12, 'M1 18L7 0M4 13L12 7M5 12Q6 21 13 15'],
  l: [7, 'M2 14Q11 -1 6 0Q2 0 1 15Q1 20 8 15'],
  m: [18, 'M1 17L4 8L2 15Q9 3 10 9L8 16Q16 3 17 10L15 17Q17 19 20 15'],
  n: [12, 'M1 17L4 8L2 15Q12 2 11 11L10 17Q12 19 14 15'],
  o: [12, 'M10 8C4 3 -1 14 4 17C11 21 15 6 8 7Q7 11 13 10'],
  p: [12, 'M0 25L5 8L3 16C11 1 17 13 8 17Q5 18 4 15'],
  q: [12, 'M10 8C3 4 0 16 5 17Q10 17 11 8L7 25M7 23L13 18'],
  r: [10, 'M1 18L4 8L3 13Q7 5 11 8L9 11'],
  s: [10, 'M10 7Q1 5 4 11L8 15Q9 20 1 17L0 15'],
  t: [8, 'M6 3L2 15Q1 20 9 15M0 9L10 8'],
  u: [12, 'M4 8Q-1 20 5 17L11 8L9 17Q11 19 14 15'],
  v: [11, 'M2 8L3 17Q9 13 11 7'],
  w: [17, 'M2 8L3 17L10 8L10 17Q17 12 18 7'],
  x: [11, 'M2 8Q4 16 10 17M11 7L0 18'],
  y: [12, 'M3 8Q-1 20 5 17L11 8L7 23Q2 30 0 23M1 23L13 16'],
  z: [11, 'M1 9Q6 6 11 8L1 17Q8 14 11 18'],
  '.': [5, 'M2 17L2.3 16.8'],
  ',': [5, 'M3 16L1 21'],
  '!': [5, 'M5 2L2 12M2 17L2.2 16.8'],
  '?': [10, 'M2 5Q9 -1 10 5Q10 9 5 11L4 13M4 18L4.2 17.8'],
  ' ': [6, ''],
}

export function InkNote({
  text,
  target,
  className = '',
  bend = 35,
}: {
  text: string
  target: string
  className?: string
  bend?: number
}) {
  const note = useRef<HTMLDivElement>(null)
  const label = useRef<SVGSVGElement>(null)
  const [started, setStarted] = useState(false)
  const [complete, setComplete] = useState(false)
  const [arrow, setArrow] = useState({ curve: '', head: '' })
  const reduced = useReducedMotion()
  let cursor = 3
  const letters = [...text.toLowerCase()].map((letter, index) => {
    const [width, path] = glyphs[letter] ?? glyphs[' ']
    const x = cursor
    cursor += width + 1
    return { x, path, index }
  })
  const writingTime = Math.min(2.2, Math.max(1.05, text.length * 0.065))

  useEffect(() => {
    const element = note.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true)
          observer.disconnect()
        }
      },
      { threshold: 0.6, rootMargin: '0px 0px -8% 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const element = note.current
    const scope = element?.closest('[data-ink-region]')
    if (!element || !scope) return
    let frame = 0
    let disposed = false
    const measure = () => {
      const destination = scope.querySelector(target)
      if (!destination || !label.current) return
      const origin = element.getBoundingClientRect()
      const words = label.current.getBoundingClientRect()
      const box = destination.getBoundingClientRect()
      if (!box.width || !box.height) return
      const below = box.top + box.height / 2 >= words.top + words.height / 2
      const startX = words.left - origin.left + words.width * 0.76
      const startY = words.top - origin.top + (below ? words.height - 4 : 3)
      const endX = box.left - origin.left + box.width / 2
      const endY = (below ? box.top - 7 : box.bottom + 7) - origin.top
      const dx = endX - startX
      const dy = endY - startY
      const controlX = startX + dx * 0.2 + bend
      const controlY = startY + dy * 0.65
      const angle = Math.atan2(endY - controlY, endX - controlX)
      const wing = 9
      const head = `M${endX - wing * Math.cos(angle - 0.55)} ${endY - wing * Math.sin(angle - 0.55)}L${endX} ${endY}L${endX - wing * Math.cos(angle + 0.55)} ${endY - wing * Math.sin(angle + 0.55)}`
      const curve = `M${startX} ${startY}Q${controlX} ${controlY} ${endX} ${endY}`
      setArrow((previous) =>
        previous.curve === curve && previous.head === head ? previous : { curve, head },
      )
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    const resize = new ResizeObserver(schedule)
    resize.observe(element)
    resize.observe(scope)
    const mutation = new MutationObserver(schedule)
    mutation.observe(scope, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    })
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', schedule, { passive: true })
    void document.fonts.ready.then(() => {
      if (!disposed) schedule()
    })
    schedule()
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      mutation.disconnect()
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule)
    }
  }, [target, text, bend])

  return (
    <div
      ref={note}
      className={`ink-note ${className}`}
      aria-hidden="true"
      data-ink-state={reduced || complete ? 'complete' : started ? 'writing' : 'waiting'}
      style={{ '--ink-time': `${writingTime}s` } as CSSProperties}
    >
      <svg
        ref={label}
        className="ink-words"
        viewBox={`0 -3 ${cursor + 3} 34`}
        style={{ width: `${(cursor + 3) * 1.05}px` }}
      >
        {letters.map(
          ({ x, path, index }) =>
            path && (
              <path
                key={index}
                d={path}
                transform={`translate(${x} ${index % 3 === 0 ? 0.4 : 0})`}
                pathLength="1"
                style={
                  {
                    '--letter-delay': `${(index / text.length) * writingTime}s`,
                    '--letter-time': `${(writingTime / text.length) * 1.8}s`,
                  } as CSSProperties
                }
              />
            ),
        )}
      </svg>
      <svg className="ink-pointer">
        <path className="ink-curve" d={arrow.curve} pathLength="1" />
        <path
          className="ink-head"
          d={arrow.head}
          pathLength="1"
          onAnimationEnd={() => setComplete(true)}
        />
      </svg>
    </div>
  )
}
