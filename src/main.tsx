import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import NotFound from './NotFound'
import './styles/tokens.css'
import './styles/base.css'
import './styles/sections.css'
import './styles/playground.css'
import './styles/details.css'
import './styles/pages.css'
import './ink.css'
import './styles/motion.css'
import './styles/intro.css'
import './styles/onepage.css'
const path = window.location.pathname.replace(/\/$/, '')
// The other pages load on their own, so the home page doesn't carry their code.
const pages = {
  features: lazy(() => import('./FeaturesPage')),
  developers: lazy(() => import('./DeveloperPage')),
  shortcuts: lazy(() => import('./ShortcutsPage')),
  changes: lazy(() => import('./ChangesPage')),
}
const name = Object.keys(pages).find((key) => path.endsWith(`/${key}`)) as keyof typeof pages
const isMissing =
  document.querySelector('meta[name="flare-page"]')?.getAttribute('content') === '404'
const Page = isMissing ? NotFound : name ? pages[name] : App
// Only the home page plays the opening; elsewhere its pre-paint cover (index.html) lifts at once.
if (Page !== App) document.documentElement.classList.remove('intro-pending')
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense>
      <Page />
    </Suspense>
  </StrictMode>,
)
