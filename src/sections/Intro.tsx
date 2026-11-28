import { useEffect, useRef, useState } from 'react'

/* The opening: someone on a dark horizon strikes a flare; its light grows out from the flame and becomes the page.
   It plays once per visit, never with Reduced Motion, never for automated browsers (unless `?intro=1`), and any
   click, key, scroll or touch skips it. The page is already rendered underneath, so nothing waits on it. */

const SEEN = 'flare-intro-seen'
const STRIKE = 450 // ms: the match catches
const BURN = 1900 // ms: the flare burns before its light spreads
const SPREAD = 1000 // ms: the light grows into the page

function shouldPlay() {
  const forced = new URLSearchParams(window.location.search).get('intro') === '1'
  if (forced) return true
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (navigator.webdriver) return false
  try {
    if (sessionStorage.getItem(SEEN)) return false
  } catch {
    // Storage can be unavailable (private mode, blocked site data); the intro still plays once per load.
  }
  return true
}

type Spark = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  age: number
  size: number
  hue: number
}
const SPARK_COLORS = ['255,250,246', '255,232,236', '240,196,212', '216,180,196', '196,120,150']

export function Intro() {
  const [playing, setPlaying] = useState(shouldPlay)
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const tip = useRef<SVGCircleElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // The pre-paint cover (index.html) hands over to the intro, or simply lifts when it won't play.
    document.documentElement.classList.remove('intro-pending')
  }, [])

  useEffect(() => {
    if (!playing) return
    const html = document.documentElement
    html.classList.add('intro-on')
    try {
      sessionStorage.setItem(SEEN, '1')
    } catch {
      // See shouldPlay.
    }
    const overlay = root.current!
    const cv = canvas.current!
    const ctx = cv.getContext('2d')!
    let frame = 0
    let width = 0
    let height = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      cv.width = width * dpr
      cv.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const tipPoint = () => {
      const box = tip.current?.getBoundingClientRect()
      return box
        ? { x: box.left + box.width / 2, y: box.top + box.height / 2 }
        : { x: width * 0.6, y: height * 0.5 }
    }
    const sparks: Spark[] = []
    const start = performance.now()
    let spreadFrom = STRIKE + BURN
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      html.classList.remove('intro-on')
      setPlaying(false)
    }
    const skip = () => {
      const now = performance.now() - start
      // Straight to the spread, quickly, from wherever it is.
      if (now < spreadFrom) spreadFrom = now
    }
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'wheel', 'touchstart']
    events.forEach((name) => window.addEventListener(name, skip, { passive: true }))

    const emit = (count: number, at: { x: number; y: number }, burst: boolean) => {
      for (let n = 0; n < count; n++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * (burst ? Math.PI * 1.6 : Math.PI * 0.9)
        const speed = (burst ? 120 : 60) + Math.random() * (burst ? 260 : 170)
        sparks.push({
          x: at.x + (Math.random() - 0.5) * 3,
          y: at.y + (Math.random() - 0.5) * 3,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.45 + Math.random() * 0.75,
          age: 0,
          size: 0.8 + Math.random() * 1.8,
          hue: Math.floor(Math.random() * SPARK_COLORS.length),
        })
      }
    }

    let last = start
    const step = (now: number) => {
      const t = now - start
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const at = tipPoint()
      const spreading = t >= spreadFrom
      const spreadDuration = spreadFrom < STRIKE + BURN ? SPREAD * 0.55 : SPREAD
      const p = spreading ? Math.min(1, (t - spreadFrom) / spreadDuration) : 0

      // The flame: struck, then burning with a flicker that settles brighter.
      const lit = t >= STRIKE
      if (t >= STRIKE && t < STRIKE + 60) emit(26, at, true)
      if (lit && p < 0.6) emit(spreading ? 6 : 3 + Math.round(Math.random() * 2), at, false)
      const burn = lit ? Math.min(1, (t - STRIKE) / 700) : 0
      const flicker = 0.88 + Math.random() * 0.12
      if (glow.current) {
        glow.current.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%) scale(${(0.25 + burn * 0.75) * flicker + p * 3})`
        glow.current.style.opacity = String(lit ? Math.min(1, burn * 1.4) : 0)
      }

      // The light grows from the flame and opens onto the page, with a pink edge where it burns through.
      const far = Math.hypot(Math.max(at.x, width - at.x), Math.max(at.y, height - at.y)) + 80
      const eased = p * p * (3 - 2 * p)
      const radius = eased * far
      if (spreading) {
        const hole = `radial-gradient(circle at ${at.x}px ${at.y}px, transparent ${radius}px, #000 ${radius + 48}px)`
        overlay.style.maskImage = hole
        overlay.style.webkitMaskImage = hole
        if (ring.current) {
          ring.current.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`
          ring.current.style.width = ring.current.style.height = `${radius * 2 + 40}px`
          ring.current.style.opacity = String(1 - p)
        }
      }

      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.age += dt
        if (s.age >= s.life) {
          sparks.splice(i, 1)
          continue
        }
        s.vy += 380 * dt
        s.vx *= 0.985
        s.x += s.vx * dt
        s.y += s.vy * dt
        const fade = 1 - s.age / s.life
        ctx.fillStyle = `rgba(${SPARK_COLORS[s.hue]},${fade})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size * (0.6 + fade * 0.6), 0, Math.PI * 2)
        ctx.fill()
      }

      if (p >= 1) {
        finish()
        return
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    // A guard in case frames stop (a hidden tab): the page never stays covered.
    const guard = window.setTimeout(finish, STRIKE + BURN + SPREAD + 1500)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(guard)
      window.removeEventListener('resize', resize)
      events.forEach((name) => window.removeEventListener(name, skip))
      html.classList.remove('intro-on')
    }
  }, [playing])

  if (!playing) return null
  return (
    <div className="intro" ref={root} aria-hidden="true" data-testid="intro">
      <svg className="intro-scene" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice">
        <g className="intro-stars">
          {[
            [90, 70],
            [180, 140],
            [270, 60],
            [340, 190],
            [450, 90],
            [520, 160],
            [700, 80],
            [780, 150],
            [860, 60],
            [930, 180],
            [140, 230],
            [820, 240],
          ].map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={i % 3 === 0 ? 1.4 : 0.9}
              style={{ '--i': i } as React.CSSProperties}
            />
          ))}
        </g>
        <rect className="intro-ground" x="-200" y="520" width="1400" height="200" />
        <line className="intro-horizon" x1="-200" y1="520" x2="1200" y2="520" />
        <g transform="translate(-110 0)">
          <g className="intro-figure" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="600" cy="352" r="13" />
            <path d="M600 372 L602 432" strokeWidth="24" />
            <path d="M597 430 L590 474 L585 515" strokeWidth="13" fill="none" />
            <path d="M606 430 L614 472 L622 515" strokeWidth="13" fill="none" />
            <path d="M579 517 L592 517 M616 517 L630 517" strokeWidth="8" />
            <path d="M593 382 L584 413 L580 442" strokeWidth="10" fill="none" />
            <path d="M608 380 L628 353 L639 320" strokeWidth="10" fill="none" />
            <path className="intro-stick" d="M639 322 L648 286" strokeWidth="5" />
          </g>
          <circle ref={tip} cx="649" cy="282" r="2" fill="transparent" />
        </g>
      </svg>
      <div className="intro-glow" ref={glow} />
      <div className="intro-ring" ref={ring} />
      <canvas className="intro-sparks" ref={canvas} />
      <p className="intro-hint">Click or press any key to skip</p>
    </div>
  )
}
