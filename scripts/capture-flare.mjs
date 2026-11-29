// Captures the website's stills from a real Flare build, in a throwaway profile.
//
//   node scripts/serve-production.mjs &   # for the developer still
//   node scripts/capture-flare.mjs
//
// Drives Flare through its test control pipe (--flare-test-controls), the same actions a person takes in the sidebar,
// and the Chromium debugger for clicks. Uses the mock keychain and a temp data folder; never touches a real profile.
// Writes PNGs (2x, 2560×1600 for a 1280×800 window) to reference/flare-current; `video/export-native-assets.py` turns
// them into the published webp/avif files. With --film it also records the window (video/record-window.swift, which
// captures that window only) and cuts the 30 s of footage `video/compose.mjs` turns into the film:
// reference/flare-current/Flare-session.mp4. Needs Screen Recording permission for the terminal.
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const build =
  process.env.FLARE_BUILD_DIR ||
  process.env.FLARE_CHROMIUM_BUILD_DIR ||
  path.join(site, '../flare-browser/build/flare-chromium')
const binary = path.join(build, 'Release/Flare.app/Contents/MacOS/Flare')
const out = path.join(site, 'reference/flare-current')
const film = process.argv.includes('--film')
const local = process.env.FLARE_SITE_URL || 'http://127.0.0.1:4173/'
mkdirSync(out, { recursive: true })
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
async function until(fn, what, ms = 30000) {
  const end = Date.now() + ms
  for (;;) {
    try {
      const v = await fn()
      if (v) return v
    } catch {}
    if (Date.now() > end) throw new Error('Timed out: ' + what)
    await delay(150)
  }
}

// Window IDs come from CoreGraphics; a tiny Swift helper prints "id width height" for the process's windows.
const helper = path.join(os.tmpdir(), 'flare-capture-winid')
writeFileSync(
  helper + '.swift',
  `import CoreGraphics
let pid = Int32(CommandLine.arguments[1])!
for w in CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as! [[String: Any]]
where (w[kCGWindowOwnerPID as String] as? Int32) == pid {
  let b = w[kCGWindowBounds as String] as! [String: Any]
  print(w[kCGWindowNumber as String]!, b["Width"]!, b["Height"]!, b["X"]!, b["Y"]!, w[kCGWindowLayer as String]!)
}
`,
)
execFileSync('swiftc', ['-O', helper + '.swift', '-o', helper])
const recorder = path.join(os.tmpdir(), 'flare-capture-record')
if (film)
  execFileSync('swiftc', ['-O', path.join(site, 'video/record-window.swift'), '-o', recorder])

const root = mkdtempSync(path.join(os.tmpdir(), 'flare-capture-'))
const port = await new Promise((done) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => {
    const p = s.address().port
    s.close(() => done(p))
  })
})
const child = spawn(
  binary,
  [
    `--flare-data-root=${root}/profile`,
    '--flare-url=https://www.spacex.com/',
    `--remote-debugging-port=${port}`,
    '--use-mock-keychain',
    '--flare-test-notifications',
    '--no-first-run',
    '--flare-test-controls',
    `--flare-test-download-dir=${root}/downloads`,
    '--flare-native-sidebar',
    '--flare-tabbed-views',
  ],
  { stdio: ['pipe', 'pipe', 'pipe'] },
)
let text = ''
const reports = []
let partial = ''
child.stdout.on('data', (chunk) => {
  text += chunk
  partial += chunk
  const lines = partial.split('\n')
  partial = lines.pop()
  for (const line of lines) {
    if (line.startsWith('FLARE_NATIVE ')) reports.push(JSON.parse(line.slice(13)))
    if (line.startsWith('FLARE_LAYOUT ')) reports.push(JSON.parse(line.slice(13)))
  }
})
child.stderr.on('data', (chunk) => (text += chunk))
const command = async (line) => {
  reports.length = 0
  child.stdin.write(line + '\n')
  return until(() => reports.shift(), line.slice(0, 60))
}
const status = async () => (await command('status'))[0]
const ui = (fields) => command('ui ' + JSON.stringify(fields))
const layout = async (operation, window, fields = {}) => {
  const reply = await command('layout ' + JSON.stringify({ operation, window, ...fields }))
  if (!reply.ok) throw new Error(operation + ': ' + JSON.stringify(reply.error))
  return reply
}

// Minimal debugger client, flat sessions.
const info = await until(
  async () => (await fetch(`http://127.0.0.1:${port}/json/version`)).json(),
  'debugger',
)
const socket = new WebSocket(info.webSocketDebuggerUrl)
await new Promise((r) => socket.addEventListener('open', r, { once: true }))
let next = 0
const pending = new Map()
socket.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data)
  const p = pending.get(m.id)
  if (!p) return
  pending.delete(m.id)
  if (m.error) p.reject(new Error(JSON.stringify(m.error)))
  else p.resolve(m.result)
})
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++next
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params, sessionId }))
  })
const session = async (match) => {
  const t = await until(
    async () =>
      (await send('Target.getTargets')).targetInfos.find((t) => t.type === 'page' && match(t.url)),
    'page target',
  ).catch(async (e) => {
    console.error(
      (await send('Target.getTargets')).targetInfos.map((t) => t.type + ' ' + t.url).join('\n'),
    )
    throw e
  })
  return (await send('Target.attachToTarget', { targetId: t.targetId, flatten: true })).sessionId
}
const evaluate = async (s, expression) =>
  (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, s))
    .result.value
const settled = (s) =>
  until(() => evaluate(s, `document.readyState!=='loading'`), 'page load', 45000).then(() =>
    delay(2500),
  )

let shot = 0
// Peek draws in its own window over the page, with a behind-window blur that a window capture shows as a flat dark
// fill. `peek` captures both windows and puts the page back behind the card, blurred and shaded the way Peek does it
// (App/Host/Peek.mm: the blur covers the page fully under a 0.34 shade). Window captures only, so nothing else on the
// screen can get in.
async function capture(name, peek = false) {
  await delay(800)
  const windows = execFileSync(helper, [String(child.pid)], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .map((l) => l.split(' ').map(Number))
    .filter(([, w, h]) => w > 200 && h > 150)
    .sort((a, b) => b[1] * b[2] - a[1] * a[2])
  const page = windows.find((w) => w[5] === 0) ?? windows[0]
  const file = path.join(out, `${name}.png`)
  execFileSync('screencapture', ['-x', '-o', '-t', 'png', `-l${page[0]}`, file])
  if (peek) {
    const panel = windows.find((w) => w[0] !== page[0] && w[1] === page[1] && w[2] === page[2])
    if (!panel) throw new Error('Peek window not found: ' + JSON.stringify(windows))
    const card = path.join(out, `${name}-panel.png`)
    execFileSync('screencapture', ['-x', '-o', '-t', 'png', `-l${panel[0]}`, card])
    execFileSync('python3', [
      '-c',
      `from PIL import Image, ImageDraw, ImageFilter
page = Image.open(${JSON.stringify(file)}).convert('RGBA')
card = Image.open(${JSON.stringify(card)}).convert('RGBA').resize(page.size)
k = page.width / 1280
# App/Host/Peek.mm geometry for a 1280x800 window: card 78% wide and centred, 11.75 pt from the top, 12.5 from the bottom,
# radius 8.25; 33 pt round buttons beside it, 10 pt apart; shadow 0.5 opacity, 36 pt radius, 12 pt down.
w = round(1280 * 0.78); x = round((1280 - w) / 2); top = 11.75; h = 800 - 11.75 - 12.5
bx = x + w + max(4, (1280 - x - w - 33) / 2)
mask = Image.new('L', page.size, 0); d = ImageDraw.Draw(mask)
d.rounded_rectangle([x * k, top * k, (x + w) * k, (top + h) * k], radius=8.25 * k, fill=255)
for by in (top, top + 43):
    d.ellipse([bx * k, by * k, (bx + 33) * k, (by + 33) * k], fill=255)
behind = page.filter(ImageFilter.GaussianBlur(22 * k))
behind = Image.blend(behind, Image.new('RGBA', page.size, (0, 0, 0, 255)), 0.34)
shade = Image.new('L', page.size, 0)
ImageDraw.Draw(shade).rounded_rectangle([x * k, (top + 12) * k, (x + w) * k, (top + h + 12) * k], radius=8.25 * k, fill=128)
shade = shade.filter(ImageFilter.GaussianBlur(18 * k))
behind = Image.composite(Image.new('RGBA', page.size, (0, 0, 0, 255)), behind, shade)
out = Image.composite(card, behind, mask)
out.putalpha(page.getchannel('A'))
out.save(${JSON.stringify(file)})`,
    ])
  }
  console.log(`${name}: window ${page[1]}×${page[2]} -> ${file}`)
  shot++
}

// Film: scene start times (seconds into the recording) and how much of each to keep.
let recording, recordStart
const scenes = []
const mark = (name, seconds) =>
  film && scenes.push({ name, at: (Date.now() - recordStart) / 1000, seconds })
const pause = (ms) => (film ? delay(ms) : Promise.resolve())

try {
  const first = await until(async () => {
    const r = await status()
    return r?.bindings?.length === 1 && r.layoutWindow ? r : null
  }, 'first window')
  const window = first.layoutWindow
  // A 1280×800 window, so captures are 2560×1600 on a Retina display.
  const { windowId } = await send(
    'Browser.getWindowForTarget',
    {},
    await session((u) => u.includes('spacex')),
  )
  await send('Browser.setWindowBounds', {
    windowId,
    bounds: { left: 80, top: 60, width: 1280, height: 800 },
  }).catch((e) => console.warn('Window size not set:', e.message))
  await settled(await session((u) => u.includes('spacex')))
  if (film) {
    recording = spawn(recorder, [String(child.pid), '150', path.join(out, 'Flare-raw.mov')], {
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    await new Promise((r, fail) => {
      recording.stdout.once('data', r)
      recording.once('exit', (code) => fail(new Error('The window recorder stopped: ' + code)))
    })
    recordStart = Date.now()
    await delay(800)
  }
  let lastTarget
  const attach = async (targetId) =>
    (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId
  const records = [first.bindings[0].record]
  const opened = (await send('Target.getTargets')).targetInfos
    .filter((t) => t.type === 'page')
    .map((t) => t.targetId)
  const open = async (url, select = true) => {
    const tab = await layout('createTab', window, {
      url,
      title: new URL(url).hostname,
      select: false,
    })
    if (select) {
      await ui({ operation: 'selectPage', record: tab.id })
      // A new record can open on Flare's start page first; send it to the address the way typing it would.
      const known = new Set(opened)
      const fresh = await until(
        async () =>
          (await send('Target.getTargets')).targetInfos.find(
            (t) =>
              t.type === 'page' &&
              !known.has(t.targetId) &&
              (t.url.startsWith('data:') || t.url.startsWith(url)),
          ),
        'new page for ' + url,
      )
      opened.push(fresh.targetId)
      if (!fresh.url.startsWith(url)) {
        const s = (await send('Target.attachToTarget', { targetId: fresh.targetId, flatten: true }))
          .sessionId
        await send('Page.navigate', { url }, s)
      }
    }
    lastTarget = opened.at(-1)
    return tab.id
  }
  mark('spaces', 9)
  for (const url of [
    'https://teenage.engineering/',
    'https://en.wikipedia.org/wiki/Typography',
    'https://www.are.na/',
  ]) {
    const id = await open(url)
    records.push(id)
    await settled(await attach(lastTarget))
    await pause(600)
  }
  // Four panes: SpaceX | Teenage Engineering on top, Wikipedia | Are.na below.
  const pane = async (record, anchor, name) => {
    await ui({ operation: 'splitPage', record, anchor, name })
    await until(async () => !(await status()).pendingSplit, 'split ' + name)
  }
  await ui({ operation: 'selectPage', record: records[0] })
  await pause(1200)
  mark('split', 6)
  await pause(800)
  await pane(records[1], records[0], 'right')
  await pause(1200)
  await pane(records[2], records[0], 'bottom')
  await pause(1200)
  await pane(records[3], records[1], 'bottom')
  await delay(2000)
  await capture('split4')

  // Peek: Shift-click a link on NASA's Astronomy Picture of the Day.
  const apodURL = 'https://apod.nasa.gov/apod/astropix.html'
  await open(apodURL)
  const apod = await attach(lastTarget)
  await settled(apod)
  const [x, y] = await evaluate(
    apod,
    `(()=>{const a=[...document.querySelectorAll('a[href]')].find(a=>/wikipedia|nasa\\.gov\\/(?!apod)/.test(a.href)&&a.getBoundingClientRect().top>0&&a.getBoundingClientRect().top<innerHeight)||[...document.querySelectorAll('a[href^="http"]')].find(a=>a.getBoundingClientRect().top>0&&a.getBoundingClientRect().top<innerHeight);a.scrollIntoView({block:'center'});const r=a.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`,
  )
  await pause(500)
  for (const type of ['mousePressed', 'mouseReleased'])
    await send(
      'Input.dispatchMouseEvent',
      { type, x, y, button: 'left', clickCount: 1, modifiers: 8 },
      apod,
    )
  await until(() => text.includes('peek loaded'), 'Peek', 30000)
  await delay(1500)
  mark('peek', 5)
  await delay(4000)
  await capture('peek', true)
  child.stdin.write('peek-close\n')
  await delay(1000)

  // Site Styles: the same Wikipedia article before and after a style.
  const wikiURL = 'https://en.wikipedia.org/wiki/Saturn_V'
  await open(wikiURL)
  const wiki = await attach(lastTarget)
  await settled(wiki)
  await capture('wiki-before')
  mark('style', 5)
  await pause(2000)
  await layout('saveBoost', window, {
    name: 'Wikipedia, readable',
    url: 'https://en.wikipedia.org/',
    css: `body,.mw-page-container{background:#f4f1ea!important}
.vector-header-container,.vector-column-start,.vector-column-end,.vector-page-toolbar,#siteNotice,.mw-footer-container,.vector-sticky-header{display:none!important}
.mw-content-container,.mw-body{max-width:44rem!important;margin:0 auto!important;float:none!important}
.mw-body{font:19px/1.65 Georgia,serif!important;color:#1a1416!important}
h1,h2,h3{font-family:Georgia,serif!important;color:#26212a!important;border:0!important}
a{color:#7d5064!important}`,
  })
  child.stdin.write('layout ' + JSON.stringify({ operation: 'listBoosts', window }) + '\n')
  await send('Page.reload', {}, wiki)
  await settled(wiki)
  await capture('wiki-after')

  // Developer: this website in Flare's phone viewport.
  await open(local)
  const dev = await attach(lastTarget)
  await settled(dev)
  mark('phone', 5)
  await pause(1000)
  child.stdin.write('emulate phone\n')
  await until(() => text.includes('emulation on'), 'phone emulation', 20000)
  await settled(dev)
  await capture('developer')
  await pause(7000)
  if (film) {
    recording.kill('SIGINT')
    await new Promise((r) => recording.on('exit', r))
  }
} finally {
  child.stdin.write('quit\n')
  await Promise.race([new Promise((r) => child.on('exit', r)), delay(8000)])
  if (child.exitCode === null) child.kill('SIGKILL')
  rmSync(root, { recursive: true, force: true })
}
console.log(`${shot} stills in ${out}`)

if (film) {
  // Cut each scene from the recording and join them: 30 s at 1920×1200, 24 fps.
  const ff =
    process.env.FLARE_FFMPEG ||
    execFileSync(
      '/tmp/flare-video-tools/bin/python',
      ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],
      {
        encoding: 'utf8',
      },
    ).trim()
  const raw = path.join(out, 'Flare-raw.mov')
  const inputs = scenes.flatMap((s) => ['-ss', s.at.toFixed(2), '-t', String(s.seconds), '-i', raw])
  const chain = scenes
    .map(
      (_, i) =>
        `[${i}:v]scale=1920:1200:flags=lanczos,fps=24,tpad=stop_mode=clone:stop_duration=10,trim=duration=${scenes[i].seconds},setpts=PTS-STARTPTS,setsar=1[s${i}]`,
    )
    .join(';')
  const joined = scenes.map((_, i) => `[s${i}]`).join('') + `concat=n=${scenes.length}:v=1:a=0[v]`
  execFileSync(
    ff,
    [
      '-y',
      '-v',
      'error',
      ...inputs,
      '-filter_complex',
      `${chain};${joined}`,
      '-map',
      '[v]',
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      path.join(out, 'Flare-session.mp4'),
    ],
    { stdio: 'inherit' },
  )
  console.log(
    'Scenes:',
    scenes.map((s) => `${s.name}@${s.at.toFixed(1)}s`).join(' '),
    '->',
    path.join(out, 'Flare-session.mp4'),
  )
}
