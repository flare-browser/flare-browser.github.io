import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import NotFound from './NotFound'
import './styles/tokens.css'
import './styles/base.css'
import './styles/sections.css'
import './styles/playground.css'
import './styles/details.css'
import './styles/motion.css'
import './styles/intro.css'
import './styles/onepage.css'
import './styles/demos.css'
import './styles/atlas.css'
import './styles/compare.css'
// The site is one page. GitHub Pages serves 404.html (marked with this meta tag) for any other address.
const isMissing =
  document.querySelector('meta[name="flare-page"]')?.getAttribute('content') === '404'
// Only the home page plays the opening; elsewhere its pre-paint cover (index.html) lifts at once.
if (isMissing) document.documentElement.classList.remove('intro-pending')
createRoot(document.getElementById('root')!).render(
  <StrictMode>{isMissing ? <NotFound /> : <App />}</StrictMode>,
)
