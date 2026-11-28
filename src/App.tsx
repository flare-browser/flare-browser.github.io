import { SiteShell } from './components/SiteShell'
import { Atlas } from './sections/Atlas'
import { Faq } from './sections/Faq'
import { Film } from './sections/Film'
import { GetIt } from './sections/GetIt'
import { Hero } from './sections/Hero'
import { Intro } from './sections/Intro'
import { Move } from './sections/Move'
import { Plates } from './sections/Plates'
import { Receipt } from './sections/Receipt'

export default function App() {
  return (
    <SiteShell>
      <Intro />
      <main id="main">
        <Hero />
        <Plates />
        <Atlas />
        <Move />
        <Receipt />
        <Film />
        <Faq />
        <GetIt />
      </main>
    </SiteShell>
  )
}
