import { SiteShell } from './components/SiteShell'
import { GetIt } from './sections/GetIt'
import { Hero } from './sections/Hero'
import { Intro } from './sections/Intro'
import { Owed } from './sections/Owed'
import { Receipt } from './sections/Receipt'

export default function App() {
  return (
    <SiteShell>
      <Intro />
      <main id="main">
        <Hero />
        <Receipt />
        <Owed />
        <GetIt />
      </main>
    </SiteShell>
  )
}
