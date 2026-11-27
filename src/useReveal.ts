import { useEffect } from 'react'

/** Fallback for browsers without scroll-driven animations: reveal [data-reveal] once on entry. */
export function useReveal() {
  useEffect(() => {
    if (CSS.supports('animation-timeline: view()')) return
    const root = document.documentElement
    root.classList.add('js-reveal')
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-revealed')
          observer.unobserve(entry.target)
        }
      },
      { threshold: 0.15 },
    )
    document.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
}
