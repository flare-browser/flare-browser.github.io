import { SiteShell } from './components/SiteShell'
import { Atlas } from './sections/Atlas'
import { Best } from './sections/Best'
import { Compare } from './sections/Compare'
import { Everything } from './sections/Everything'
import { Faq } from './sections/Faq'
import { GetIt } from './sections/GetIt'
import { Hero } from './sections/Hero'
import { Intro } from './sections/Intro'
import { Limits } from './sections/Limits'
import { Move } from './sections/Move'
import { Receipt } from './sections/Receipt'

export default function App() {
  return (
    <SiteShell>
      <Intro />
      <main id="main">
        <Hero />
        <Best />
        <Atlas />
        <Everything />
        <Compare />
        <Move />
        <Receipt />
        <Limits />
        <Faq />
        <GetIt />
      </main>
    </SiteShell>
  )
}
