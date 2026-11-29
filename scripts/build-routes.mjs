import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const entry = readFileSync('dist/index.html', 'utf8')
// Each page gets its own title, description, address and link-preview image.
const pages = [
  {
    slug: 'features',
    title: 'Everything in Flare',
    description:
      'Every Flare feature in one list: Spaces, split view, Peek, Site Styles, Powerups, import and more, with their limits.',
  },
  {
    slug: 'developers',
    title: 'Flare for developers',
    description:
      'Flare for developers: responsive viewports, Web Inspector, and building the browser from source.',
  },
  {
    slug: 'shortcuts',
    title: 'Flare keyboard shortcuts',
    description: 'Every Flare keyboard shortcut on one page. Press a shortcut to find it.',
  },
  {
    slug: 'changes',
    title: 'What’s new in Flare',
    description: 'Flare release notes, newest first, and what is still to come.',
  },
]
for (const page of pages) {
  const html = entry
    .replace(/<title>.*?<\/title>/, `<title>${page.title}</title>`)
    .replace(
      /name="description"\s+content="[^"]*"/,
      `name="description" content="${page.description}"`,
    )
    .replace(/property="og:title"\s+content="[^"]*"/, `property="og:title" content="${page.title}"`)
    .replace(
      /property="og:description"\s+content="[^"]*"/,
      `property="og:description" content="${page.description}"`,
    )
    .replaceAll('media/social-home.png', `media/social-${page.slug}.png`)
    // Only the home page shows the hero photo.
    .replace(/\s*<link rel="preload" href="[^"]*photos\/arc\.webp"[^>]*>/, '')
    .replaceAll(
      'https://flare-browser.github.io/"',
      `https://flare-browser.github.io/${page.slug}/"`,
    )
  mkdirSync(`dist/${page.slug}`, { recursive: true })
  writeFileSync(`dist/${page.slug}/index.html`, html)
}
writeFileSync('dist/.nojekyll', '')
// GitHub Pages serves this for any unknown address. main.tsx reads the meta tag and renders
// the not-found page; it is kept out of search and has no canonical home URL.
writeFileSync(
  'dist/404.html',
  entry
    .replace(/<title>.*?<\/title>/, '<title>Flare · Page not found</title>')
    .replace(/\s*<link rel="canonical"[^>]*>/, '')
    .replace(/\s*<meta property="og:url"[^>]*>/, '')
    .replace(
      '<head>',
      '<head>\n    <meta name="flare-page" content="404" />\n    <meta name="robots" content="noindex" />',
    ),
)
const base = process.env.FLARE_BASE_PATH || '/'
const origin = 'https://flare-browser.github.io'
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}${base}sitemap.xml\n`)
writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}${base}</loc></url>${pages.map((p) => `<url><loc>${origin}${base}${p.slug}/</loc></url>`).join('')}</urlset>`,
)
