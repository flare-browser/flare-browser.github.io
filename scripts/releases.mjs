// Fills src/releases.json from the repository's GitHub Releases before each build, so the
// What's new page keeps up with the app. If GitHub can't be reached, or the repository is still
// private, the file already in the repository is kept as it is.
import { readFileSync, writeFileSync } from 'node:fs'

const FILE = new URL('../src/releases.json', import.meta.url)
// Flare's release ZIPs are attached to GitHub releases of the website's repository.
const { url } = JSON.parse(
  readFileSync(new URL('../public/downloads/release.json', import.meta.url), 'utf8'),
)
const repo =
  url?.match(/^https:\/\/github\.com(\/[^/]+\/[^/]+)\/releases\//)?.[1] ?? '/flare-browser/flare'
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'flare-website-build' }
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

try {
  const response = await fetch(`https://api.github.com/repos${repo}/releases?per_page=30`, {
    headers,
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
  const releases = (await response.json())
    .filter((r) => !r.draft)
    .map((r) => ({
      version: r.tag_name.replace(/^v/, ''),
      date: r.published_at.slice(0, 10),
      title: r.name || r.tag_name,
      notes: r.body || '',
      url: r.html_url,
      prerelease: r.prerelease,
    }))
  if (!releases.length) throw new Error('no published releases yet')
  writeFileSync(FILE, JSON.stringify(releases, null, 2) + '\n')
  console.log(`releases: ${releases.length} from GitHub`)
} catch (error) {
  console.log(`releases: kept src/releases.json (${error.message})`)
}
