import { SiteShell } from './components/SiteShell'
import { Faq } from './sections/Faq'
import { Film } from './sections/Film'
import { GetIt } from './sections/GetIt'
import { Hero } from './sections/Hero'
import { Move } from './sections/Move'
import { Plates } from './sections/Plates'
import { Receipt } from './sections/Receipt'

export default function App() {
  return (
    <SiteShell>
      <main id="main">
        <Hero />
        <Plates />
        <Move />
        <Receipt />
        <Film />
        <Faq />
        <GetIt />
      </main>
    </SiteShell>
  )
}
