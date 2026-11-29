import { asset } from './site'
import { createContext, useContext } from 'react'
export const DownloadContext = createContext<() => void>(() => {})
export const useDownload = () => useContext(DownloadContext)

/** The one-line install: curl doesn't mark files as downloaded, so macOS doesn't stop the first launch. */
export const installCommand = () =>
  `curl -fsSL ${new URL(asset('install.sh'), window.location.href).href} | sh`

/** Trusting the tap is the one step Homebrew requires for a third-party tap; `brew install` taps it itself. */
export const brewCommand =
  'brew trust flare-browser/flare && brew install --cask flare-browser/flare/flare'
