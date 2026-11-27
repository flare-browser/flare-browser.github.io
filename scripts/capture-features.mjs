// Captures the feature atlas stills from a real Flare build, in a throwaway profile.
//
//   node scripts/capture-features.mjs [names…]
//
// Like capture-flare.mjs: drives Flare through its test control pipe (--flare-test-controls) with the mock keychain and a
// temp data folder, so no personal data is involved. Each still is a 2x window capture (screencapture -l) written to
// reference/flare-current/features/<name>.png; overlays drawn in their own windows (the command bar, the capture
// overlay) are captured as the on-screen rectangle of Flare's window instead, with Flare frontmost.
// `video/export-native-assets.py --features` turns them into the published webp files.
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const build =
  process.env.FLARE_CHROMIUM_BUILD_DIR || path.join(site, '../flare-browser/build/flare-chromium')
const binary = path.join(build, 'Release/FlareChromium.app/Contents/MacOS/FlareChromium')
const out = path.join(site, 'reference/flare-current/features')
const only = process.argv.slice(2)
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

// "id layer x y width height" for each on-screen window of a process.
const helper = path.join(os.tmpdir(), 'flare-capture-windows')
writeFileSync(
  helper + '.swift',
  `import CoreGraphics
let pid = Int32(CommandLine.arguments[1])!
for w in CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as! [[String: Any]]
where (w[kCGWindowOwnerPID as String] as? Int32) == pid {
  let b = w[kCGWindowBounds as String] as! [String: Any]
  print(w[kCGWindowNumber as String]!, w[kCGWindowLayer as String]!, b["X"]!, b["Y"]!, b["Width"]!, b["Height"]!)
}
`,
)
execFileSync('swiftc', ['-O', helper + '.swift', '-o', helper])

const root = mkdtempSync(path.join(os.tmpdir(), 'flare-features-'))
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
  for (const line of lines)
    if (/^FLARE_[A-Z]+ /.test(line))
      try {
        reports.push(JSON.parse(line.slice(line.indexOf(' ') + 1)))
      } catch {}
})
child.stderr.on('data', (chunk) => (text += chunk))
const send = (line) => child.stdin.write(line + '\n')
const command = async (line) => {
  reports.length = 0
  send(line)
  return until(() => reports.shift(), line.slice(0, 60), 15000)
}
const status = async () => (await command('status'))[0]
const ui = (fields) => command('ui ' + JSON.stringify(fields))
let win
const layout = (operation, fields = {}) =>
  command('layout ' + JSON.stringify({ operation, window: win, ...fields }))

// Debugger, for page state and the window size.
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
const cdp = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++next
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params, sessionId }))
  })
const pages = async () =>
  (await cdp('Target.getTargets')).targetInfos.filter((t) => t.type === 'page')
const loaded = async (match) => {
  const t = await until(async () => (await pages()).find((p) => match(p.url)), 'page')
  const s = (await cdp('Target.attachToTarget', { targetId: t.targetId, flatten: true })).sessionId
  await until(
    async () =>
      (await cdp('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true }, s))
        .result.value === 'complete',
    'load',
    45000,
  )
  await delay(2000)
  return s
}

const windows = () =>
  execFileSync(helper, [String(child.pid)], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      const [id, layer, x, y, w, h] = l.split(' ').map(Number)
      return { id, layer, x, y, w, h }
    })
    .filter((w) => w.w > 200 && w.h > 150)
const main = () =>
  windows()
    .filter((w) => w.layer === 0)
    .sort((a, b) => b.w * b.h - a.w * a.h)[0]
let shots = 0
function shoot(name, mode = 'main', before = []) {
  const file = path.join(out, `${name}.png`)
  if (mode === 'composite') {
    const w = main()
    execFileSync('screencapture', ['-x', '-t', 'png', `-R${w.x},${w.y},${w.w},${w.h}`, file])
  } else {
    const known = new Set(before.map((w) => w.id))
    const w =
      mode === 'new'
        ? windows()
            .filter((w) => !known.has(w.id))
            .sort((a, b) => b.w * b.h - a.w * a.h)[0]
        : main()
    if (!w) throw new Error('No window for ' + name + ': ' + JSON.stringify(windows()))
    execFileSync('screencapture', ['-x', '-o', '-t', 'png', `-l${w.id}`, file])
  }
  console.log(name, '->', file)
  shots++
}

const records = []
const open = async (url) => {
  await command('command-bar 1 +' + url)
  await loaded((u) => u.startsWith(url.replace(/\/$/, '')))
  const snap = (await layout('snapshot')).layout
  const space = snap.workspaces.find((w) => w.id === snap.selectedWorkspaceID)
  records.splice(0, records.length, ...space.tabs.map((t) => t.id))
}
const want = (name) => !only.length || only.includes(name)

try {
  win = (await until(async () => ((await status())?.layoutWindow ? status() : null), 'window'))
    .layoutWindow
  // A 1280×800 window, so captures are 2560×1600 on a Retina display.
  const first = (await pages())[0]
  const { windowId } = await cdp('Browser.getWindowForTarget', { targetId: first.targetId })
  await cdp('Browser.setWindowBounds', {
    windowId,
    bounds: { left: 80, top: 60, width: 1280, height: 800 },
  })
  // The command bar refuses until the window has its frame.
  await until(
    async () => {
      const before = text.split('command bar was refused').length
      await command('command-bar 0 +')
      await delay(500)
      return text.split('command bar was refused').length === before
    },
    'command bar',
    60000,
  )
  for (const url of [
    'https://www.are.na/',
    'https://teenage.engineering/',
    'https://apod.nasa.gov/apod/astropix.html',
    'https://en.wikipedia.org/wiki/Saturn_V',
  ])
    await open(url)
  // A lived-in sidebar: one Favorite, one pinned tab.
  await ui({ operation: 'favoritePage', record: records[0] })
  await delay(500)
  await ui({ operation: 'pinPage', record: records[1] })
  await delay(1500)
  if (want('sidebar')) shoot('sidebar')
  if (want('command')) {
    await command('command-bar 0 +teenage')
    await delay(1500)
    shoot('command', 'composite')
    // Choosing the top result (the pinned tab) closes the bar; then back to the article.
    await command('command-bar 1 +teenage')
    await delay(800)
    await ui({ operation: 'selectPage', record: records.at(-1) })
    await delay(1200)
  }

  if (want('find')) {
    send('find show')
    await delay(600)
    send('find query rocket')
    await delay(1500)
    shoot('find')
    send('find close')
    await delay(500)
  }
  if (want('capture')) {
    send('capture-overlay')
    await delay(2000)
    shoot('capture', 'composite')
    send('capture-overlay-close')
    await delay(800)
  }
  for (const [name, section] of [['library-spaces', 'spaces']]) {
    if (!want(name)) continue
    // The Library opens inside the window, over the page.
    await ui({ operation: 'showLibrary', name: section })
    await delay(2500)
    shoot(name)
    await delay(300)
  }
  if (want('theme')) {
    const space = (await layout('snapshot')).layout.selectedWorkspaceID
    const before = windows()
    await ui({ operation: 'editWorkspaceTheme', workspace: space })
    await delay(2500)
    shoot('theme', 'new', before)
    send('close-current')
    await delay(800)
  }
  if (want('settings')) {
    const before = windows()
    await ui({ operation: 'showSettings' })
    await delay(2500)
    shoot('settings', 'new', before)
  }
  if (want('shortcuts')) {
    const before = windows()
    send('show-shortcuts')
    await delay(2500)
    shoot('shortcuts', 'new', before)
    send('close-shortcuts')
    await delay(800)
  }
  if (want('quick')) {
    const before = windows()
    send('quick-window-new')
    await delay(3500)
    shoot('quick', 'new', before)
    send('quick-window-close')
    await delay(800)
  }
  if (want('private')) {
    const before = windows()
    await ui({ operation: 'command', command: 'IDC_NEW_INCOGNITO_WINDOW' })
    await delay(3500)
    shoot('private', 'new', before)
  }
} finally {
  send('quit')
  await Promise.race([new Promise((r) => child.on('exit', r)), delay(8000)])
  if (child.exitCode === null) child.kill('SIGKILL')
  rmSync(root, { recursive: true, force: true })
}
console.log(`${shots} feature stills in ${out}`)
