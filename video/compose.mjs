import { chromium } from '@playwright/test'
import { execFileSync, spawn } from 'node:child_process'
import { mkdir, copyFile, writeFile, stat, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const directory = path.join(root, 'artifacts/video')
await mkdir(directory, { recursive: true })
const ff =
  process.env.FLARE_FFMPEG ||
  execFileSync(
    '/tmp/flare-video-tools/bin/python',
    ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],
    { encoding: 'utf8' },
  ).trim()
const browser = await chromium.launch(),
  // Cards are laid out at 1280×900 CSS pixels and rendered at 1.5x: the film is 1920×1350.
  page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.5 })
await page.goto(`file://${root}/video/cards.html`)
await page.waitForFunction(() => window.ready)
for (const [type, seconds] of [
  ['intro', 2],
  ['outro', 4],
]) {
  const output = path.join(directory, `${type}.mp4`)
  const proc = spawn(
    ff,
    [
      '-y',
      '-v',
      'error',
      '-f',
      'image2pipe',
      '-vcodec',
      'png',
      '-framerate',
      '24',
      '-i',
      'pipe:0',
      '-vf',
      'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-c:v',
      'libx264',
      '-crf',
      '17',
      '-preset',
      'fast',
      '-color_range',
      'tv',
      '-colorspace',
      'bt709',
      '-movflags',
      '+faststart',
      output,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] },
  )
  let error = ''
  proc.stderr.on('data', (b) => (error += b))
  const done = new Promise((resolve, reject) =>
    proc.on('close', (code) => (code === 0 ? resolve() : reject(Error(error)))),
  )
  for (let f = 0; f < seconds * 24; f++) {
    await page.evaluate(({ type, t }) => window.card(type, t), { type, t: f / 24 })
    const b = await page.screenshot({ type: 'png' })
    if (!proc.stdin.write(b)) await new Promise((resolve) => proc.stdin.once('drain', resolve))
  }
  proc.stdin.end()
  await done
}
const captions = [
  ['Your Spaces, in one sidebar.', 0, 9],
  ['Four pages in one window.', 9, 15],
  ['Peek at a link. Keep your place.', 15, 20],
  ['Make any site read your way.', 20, 25],
  ['Any page, at any width.', 25, 30],
]
for (let i = 0; i < captions.length; i++) {
  await page.setViewportSize({ width: 1280, height: 100 })
  await page.evaluate((s) => window.header(s), captions[i][0])
  await page.screenshot({ path: path.join(directory, `header-${i}.png`) })
}
// Link-preview images are made by scripts/social.mjs.
await browser.close()
const raw = path.join(root, 'reference/flare-current/Flare-session.mp4')
const inputs = ['-y', '-v', 'error', '-i', raw]
for (let i = 0; i < captions.length; i++) inputs.push('-i', path.join(directory, `header-${i}.png`))
let filter = '[0:v]pad=1920:1350:0:150:color=0x4a0d16[v0];'
captions.forEach(([, from, to], i) => {
  filter += `[v${i}][${i + 1}:v]overlay=0:0:enable='between(t,${from},${to})'[v${i + 1}];`
})
filter = filter.slice(0, -1)
execFileSync(
  ff,
  [
    ...inputs,
    '-filter_complex',
    filter,
    '-map',
    `[v${captions.length}]`,
    '-an',
    '-t',
    '30',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '-color_range',
    'tv',
    '-colorspace',
    'bt709',
    '-movflags',
    '+faststart',
    path.join(directory, 'native-captioned.mp4'),
  ],
  { stdio: 'inherit' },
)
const parts = ['intro', 'native-captioned', 'outro']
  .map((x) => `file '${path.join(directory, `${x}.mp4`)}'`)
  .join('\n')
await writeFile(path.join(directory, 'concat.txt'), parts)
const silent = path.join(directory, 'Flare-film-silent.mp4')
execFileSync(
  ff,
  [
    '-y',
    '-v',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    path.join(directory, 'concat.txt'),
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '20',
    '-preset',
    'slow',
    '-tune',
    'stillimage',
    '-pix_fmt',
    'yuv420p',
    '-color_range',
    'tv',
    '-colorspace',
    'bt709',
    '-movflags',
    '+faststart',
    silent,
  ],
  { stdio: 'inherit' },
)
const final = path.join(directory, 'Flare-film.mp4')
execFileSync(
  ff,
  [
    '-y',
    '-v',
    'error',
    '-i',
    silent,
    '-i',
    path.join(root, 'video/soundtrack.wav'),
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-t',
    '36',
    '-movflags',
    '+faststart',
    final,
  ],
  { stdio: 'inherit' },
)
await copyFile(final, path.join(root, 'public/media/Flare-film.mp4'))
const captureManifestPath = path.join(root, 'public/native-flare/manifest.json')
const captureManifest = JSON.parse(await readFile(captureManifestPath, 'utf8'))
const hashFile = async (file) =>
  createHash('sha256')
    .update(await readFile(file))
    .digest('hex')
captureManifest.recording = {
  nativeSHA256: await hashFile(raw),
  deliveredSHA256: await hashFile(final),
  path: 'media/Flare-film.mp4',
  nativeSeconds: 30,
  duration: 36,
}
await writeFile(captureManifestPath, JSON.stringify(captureManifest, null, 2) + '\n')
execFileSync(ff, [
  '-y',
  '-v',
  'error',
  '-ss',
  '4',
  '-i',
  final,
  '-frames:v',
  '1',
  '-c:v',
  'libwebp',
  '-quality',
  '85',
  path.join(root, 'public/media/Flare-poster.webp'),
])
const stamp = (n) =>
  `${Math.floor(n / 60)
    .toString()
    .padStart(2, '0')}:${(n % 60).toString().padStart(2, '0')}.000`
const vtt =
  'WEBVTT\n\n00:00.000 --> 00:02.000\nFlare. An open-source browser for the Mac.\n\n' +
  captions.map(([s, from, to]) => `${stamp(from + 2)} --> ${stamp(to + 2)}\n${s}\n`).join('\n') +
  '\n00:32.000 --> 00:36.000\nThe browser nobody can take away. MIT licensed. github.com/flare-browser/flare\n'
await writeFile(path.join(root, 'public/media/Flare-film.vtt'), vtt)
await writeFile(
  path.join(directory, 'manifest.json'),
  JSON.stringify(
    {
      width: 1920,
      height: 1350,
      fps: 24,
      duration: 36,
      nativeFootageSeconds: 30,
      source:
        'Flare window recording of real websites, scripted through the test control pipe, in a throwaway profile.',
      bytes: (await stat(final)).size,
      createdAt: new Date().toISOString(),
    },
    null,
    2,
  ) + '\n',
)
console.log(`Rendered ${final}`)
