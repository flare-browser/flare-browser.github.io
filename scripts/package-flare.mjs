// Packages a built Flare.app for release and writes what the website and the app's updater read.
//
//   node scripts/package-flare.mjs [path/to/Flare.app]
//
// Default app: ../flare-browser/build/Flare.app (made by Tools/package-chromium-preview.py in the flare-browser repository,
// checked out beside this one).
// Writes:
//   release/Flare-<version>-macOS-arm64.zip (+ .sha256)  upload to the GitHub release v<version> of flare-browser/flare
//   public/downloads/release.json                       the site's download facts and the app's signed update feed
//   public/downloads/SHA256SUMS
//   ../flare-browser/Packaging/homebrew-flare/Casks/flare.rb           version and checksum
// The ZIP is too large for the website itself (GitHub rejects files over 100 MB), so it lives on the release.
import { execFileSync } from 'node:child_process'
import { createHash, createPrivateKey, sign } from 'node:crypto'
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'

const app = resolve(process.argv[2] || '../flare-browser/build/Flare.app')
const plist = (key) =>
  execFileSync('/usr/libexec/PlistBuddy', ['-c', `Print :${key}`, `${app}/Contents/Info.plist`], {
    encoding: 'utf8',
  }).trim()
if (plist('CFBundleIdentifier') !== 'local.flare.chromium-preview')
  throw new Error(`${app} is not the Flare app.`)
execFileSync('codesign', ['--verify', '--deep', '--strict', app])
const version = plist('CFBundleShortVersionString')
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`Unexpected version ${version}`)

const name = `Flare-${version}-macOS-arm64.zip`
mkdirSync('release', { recursive: true })
const zip = resolve('release', name)
execFileSync('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', app, zip])
const sha256 = await new Promise((done, fail) => {
  const hash = createHash('sha256')
  createReadStream(zip)
    .on('data', (chunk) => hash.update(chunk))
    .on('end', () => done(hash.digest('hex')))
    .on('error', fail)
})
writeFileSync(`${zip}.sha256`, `${sha256}  ${name}\n`)

const manifest = {
  product: 'Flare',
  version,
  minimumMacOS: plist('LSMinimumSystemVersion'),
  architecture: 'arm64',
  signing: 'ad-hoc',
  notarized: false,
  packagedAt: new Date().toISOString(),
  buildDate: statSync(`${app}/Contents/Info.plist`).mtime.toISOString().slice(0, 10),
  sizeBytes: statSync(zip).size,
  sha256,
  url: `https://github.com/flare-browser/flare/releases/download/v${version}/${name}`,
}
// The in-app updater installs only releases signed with this key (`Sources/Core/SoftwareUpdate.swift`
// holds the public half). Keep the private key out of every repository; `FLARE_UPDATE_KEY` points elsewhere if needed.
const keyPath = process.env.FLARE_UPDATE_KEY || `${homedir()}/.config/flare/update-signing-key.pem`
if (!existsSync(keyPath)) throw new Error(`No update signing key at ${keyPath}.`)
const message = `flare-update-v1\n${manifest.version}\n${manifest.url}\n${manifest.sha256}\n`
manifest.signature = sign(
  null,
  Buffer.from(message),
  createPrivateKey(readFileSync(keyPath)),
).toString('base64')
writeFileSync('public/downloads/release.json', JSON.stringify(manifest, null, 2) + '\n')
writeFileSync('public/downloads/SHA256SUMS', `${sha256}  ${name}\n`)

const cask = resolve('../flare-browser/Packaging/homebrew-flare/Casks/flare.rb')
if (existsSync(cask))
  writeFileSync(
    cask,
    readFileSync(cask, 'utf8')
      .replace(/^ {2}version ".*"$/m, `  version "${version}"`)
      .replace(/^ {2}sha256 ".*"$/m, `  sha256 "${sha256}"`),
  )

console.log(`Packaged Flare ${version}: ${(manifest.sizeBytes / 1048576).toFixed(1)} MB, ${sha256}`)
console.log(`Upload ${zip} to the GitHub release v${version} of flare-browser/flare.`)
