import { readFileSync, writeFileSync } from 'node:fs'
const entry = readFileSync('dist/index.html', 'utf8')
// The site is one page; GitHub Pages also needs a 404 page and the files below.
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
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}${base}</loc></url></urlset>`,
)
