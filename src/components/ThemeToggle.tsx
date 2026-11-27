import { useState } from 'react'
import { Icon } from './Icon'

type Theme = 'auto' | 'light' | 'dark'
const order: Theme[] = ['auto', 'light', 'dark']
const label = { auto: 'Match my Mac', light: 'Light', dark: 'Dark' }

function stored(): Theme {
  try {
    const value = localStorage.getItem('flare-theme')
    return value === 'light' || value === 'dark' ? value : 'auto'
  } catch {
    return 'auto'
  }
}

/** Cycles Match my Mac, Light and Dark. The choice is remembered on this device only. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(stored)
  const nextTheme = order[(order.indexOf(theme) + 1) % order.length]
  const choose = () => {
    setTheme(nextTheme)
    const root = document.documentElement
    if (nextTheme === 'auto') delete root.dataset.theme
    else root.dataset.theme = nextTheme
    try {
      if (nextTheme === 'auto') localStorage.removeItem('flare-theme')
      else localStorage.setItem('flare-theme', nextTheme)
    } catch {
      /* Private windows can refuse storage; the theme still applies for this visit. */
    }
  }
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={choose}
      aria-label={`Theme: ${label[theme]}. Switch to ${label[nextTheme]}`}
      title={`Theme: ${label[theme]}`}
    >
      <Icon name={theme === 'auto' ? 'auto' : theme === 'light' ? 'sun' : 'moon'} size={17} />
    </button>
  )
}
