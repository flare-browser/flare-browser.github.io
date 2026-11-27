#!/bin/sh
# Installs Flare on a Mac with Apple silicon.
#
#   curl -fsSL https://flare-browser.github.io/install.sh | sh
#
# What it does, in order:
#   1. Checks for Apple silicon and macOS 13 or later.
#   2. Reads the current release from the website's release.json and downloads it with curl.
#   3. Checks the download against the published SHA-256 and stops if it differs.
#   4. Checks the app's code signature, then copies it to /Applications
#      (or ~/Applications if /Applications isn't writable). No sudo, no password.
#   5. Opens it.
#
# Files downloaded with curl aren't marked as "downloaded from the internet", so
# macOS doesn't stop the first launch. Flare is ad-hoc signed, not notarized.
# Later versions install from inside the app (Flare ▸ Check for Updates).
# Read this script before you run it; it's short on purpose.
set -eu

# FLARE_BASE, FLARE_DEST and FLARE_NO_OPEN exist for testing the script.
BASE="${FLARE_BASE:-https://flare-browser.github.io}"

say() { printf '\033[1m%s\033[0m\n' "$*"; }
fail() { printf 'Flare install stopped: %s\n' "$*" >&2; exit 1; }

[ "$(uname -s)" = Darwin ] || fail "Flare is for macOS only."
[ "$(uname -m)" = arm64 ] || fail "Flare needs a Mac with Apple silicon."
major="$(sw_vers -productVersion | cut -d. -f1)"
[ "$major" -ge 13 ] || fail "Flare needs macOS 13 or later."

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

say "Checking the latest version…"
curl -fsSL "$BASE/downloads/release.json" -o "$work/release.json" || fail "couldn't reach $BASE."
version="$(plutil -extract version raw -o - "$work/release.json")"
path="$(plutil -extract url raw -o - "$work/release.json")"
want="$(plutil -extract sha256 raw -o - "$work/release.json")"
case "$path" in
  https://*) address="$path" ;;
  *) address="$BASE/$path" ;;
esac

say "Downloading Flare $version (about $(( $(plutil -extract sizeBytes raw -o - "$work/release.json") / 1048576 )) MB)…"
curl -fL --progress-bar "$address" -o "$work/flare.zip" || fail "the download didn't finish."

got="$(shasum -a 256 "$work/flare.zip" | cut -d' ' -f1)"
[ "$got" = "$want" ] || fail "the download doesn't match its published checksum. Nothing was installed."

ditto -x -k "$work/flare.zip" "$work/unzipped"
app="$(find "$work/unzipped" -maxdepth 1 -name '*.app' -type d | head -n 1)"
[ -n "$app" ] || fail "the download has no app inside."
codesign --verify --deep --strict "$app" 2>/dev/null || fail "the app's signature doesn't check out. Nothing was installed."

dest="${FLARE_DEST:-/Applications}"
[ -w "$dest" ] || { dest="$HOME/Applications"; mkdir -p "$dest"; }
name="$(basename "$app")"
target="$dest/$name"
executable="$(plutil -extract CFBundleExecutable raw -o - "$app/Contents/Info.plist")"

if pgrep -f "$target/Contents/MacOS/$executable" >/dev/null 2>&1; then
  fail "Flare is open. Quit it (⌘Q), then run this again."
fi
if [ -e "$target" ]; then
  say "Replacing the copy in $dest…"
  rm -rf "$target"
fi
ditto "$app" "$target"
xattr -dr com.apple.quarantine "$target" 2>/dev/null || true

if [ -n "${FLARE_NO_OPEN:-}" ]; then
  say "Installed Flare $version in $dest."
else
  say "Installed Flare $version in $dest. Opening it…"
  open "$target"
fi
