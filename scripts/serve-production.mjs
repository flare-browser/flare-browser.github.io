import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
const prefix = process.env.FLARE_BASE_PATH || '/'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.zip': 'application/zip',
  '.gz': 'application/gzip',
}
createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    if (!pathname.startsWith(prefix)) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    let file = path.resolve('dist', pathname.slice(prefix.length))
    if (!file.startsWith(path.resolve('dist') + path.sep) && file !== path.resolve('dist'))
      throw Error('path')
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html')
    const data = await readFile(file)
    res.writeHead(200, {
      'content-type': types[path.extname(file)] || 'application/octet-stream',
      'content-length': data.length,
    })
    res.end(data)
  } catch {
    // Like GitHub Pages: unknown addresses get the site's 404.html.
    const page = await readFile(path.resolve('dist/404.html')).catch(() => 'Not found')
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
    res.end(page)
  }
}).listen(4173, '127.0.0.1', () => console.log(`Production site: http://127.0.0.1:4173${prefix}`))
