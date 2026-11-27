/**
 * Every default shortcut in Flare, taken from its main menu (`shell/engine.mm`, `installWithSidebar`) and the command
 * bar and link rules (`Sources/App/CommandTextField.swift`, `Sources/Core/PeekRules.swift`). Every menu shortcut can be
 * changed in Help ▸ Keyboard Shortcuts (`shell/ShortcutsPanel.swift`).
 * `keys` uses the Mac symbols. Alternatives are split by ` / `, and ranges of digits use ` to `.
 */
export type Shortcut = { keys: string; does: string; note?: string }
export type ShortcutGroup = { name: string; items: Shortcut[] }

export const shortcutGroups: ShortcutGroup[] = [
  {
    name: 'Tabs',
    items: [
      { keys: '⌘T', does: 'New tab, which opens the command bar' },
      { keys: '⌘W', does: 'Close the tab' },
      { keys: '⇧⌘T', does: 'Reopen the last closed tab' },
      { keys: '⌘D', does: 'Pin or unpin the tab' },
      { keys: '⇧⌘A', does: 'Archived tabs' },
    ],
  },
  {
    name: 'Spaces',
    items: [
      { keys: '⌃1 to ⌃9', does: 'Switch to Space 1 to 9' },
      { keys: '⌥⌘] / ⌥⌘[', does: 'Next or previous Space' },
    ],
  },
  {
    name: 'Links and pages',
    items: [
      { keys: '⇧-click', does: 'Open a link in Peek' },
      { keys: '⌥⌘-click', does: 'Open a link in a Quick Window' },
      { keys: '⌘[ / ⌘]', does: 'Back or forward' },
      { keys: '⌘L', does: 'Go to an address' },
      { keys: '⌘R', does: 'Reload' },
      { keys: '⇧⌘R', does: 'Reload without the cache' },
      { keys: '⇧↩', does: 'In the command bar, open the top result right away' },
      { keys: '⇥', does: 'In the command bar, start a site search from its keyword' },
    ],
  },
  {
    name: 'Page tools',
    items: [
      { keys: '⌘F', does: 'Find in page' },
      { keys: '⌘G / ⇧⌘G', does: 'Next or previous match' },
      { keys: '⌘E', does: 'Find the selected text' },
      { keys: '⇧⌘2', does: 'Capture part of the page' },
      { keys: '⇧⌘S', does: 'Save the page' },
      { keys: '⌘P', does: 'Print' },
      { keys: '⌘+ / ⌘- / ⌘0', does: 'Zoom in, out, or back to normal' },
      { keys: '⌥⌘I', does: 'Developer tools' },
    ],
  },
  {
    name: 'Windows and panels',
    items: [
      { keys: '⌘N', does: 'New window' },
      { keys: '⇧⌘N', does: 'New private window' },
      { keys: '⌥⇧⌘N', does: 'New blank window' },
      {
        keys: '⌘O',
        does: 'Open a file',
        note: 'In a Quick Window, moves its page into your Space.',
      },
      { keys: '⌘S', does: 'Show or hide the sidebar' },
      { keys: '⇧⌘B', does: 'Show or hide the toolbar' },
      { keys: '⌘Y', does: 'History' },
      { keys: '⇧⌘J', does: 'Downloads' },
      { keys: '⌃⌘F', does: 'Full screen' },
      { keys: '⌘,', does: 'Settings' },
    ],
  },
]

const MODS = '⌃⌥⇧⌘'
/** A key combination as `⌃⌥⇧⌘` modifiers in that order, then the key: `⌥⌘P`. */
export function signature(mods: string, key: string) {
  return [...MODS].filter((mod) => mods.includes(mod)).join('') + key.toUpperCase()
}

/** Every key combination a row stands for, so `⌘1 to ⌘8` gives eight. */
export function signatures(keys: string): string[] {
  return keys.split(' / ').flatMap((part) => {
    const range = part.match(/^(\D*)(\d) to \D*(\d)$/)
    if (range) {
      const [, mods, from, to] = range
      return Array.from({ length: +to - +from + 1 }, (_, i) => signature(mods, String(+from + i)))
    }
    if (part.includes('click')) return []
    const mods = part.match(/^[⌃⌥⇧⌘]*/)![0]
    return [signature(mods, part.slice(mods.length))]
  })
}

const CODES: Record<string, string> = {
  BracketLeft: '[',
  BracketRight: ']',
  Period: '.',
  Comma: ',',
  Equal: '+',
  Minus: '-',
  Tab: '⇥',
  Enter: '↩',
  NumpadEnter: '↩',
}
/** The same signature for a keydown, read from the physical key so ⇧ doesn't change it. */
export function pressed(event: KeyboardEvent): string | null {
  const key = event.code.startsWith('Key')
    ? event.code.slice(3)
    : event.code.startsWith('Digit')
      ? event.code.slice(5)
      : CODES[event.code]
  if (!key) return null
  const mods =
    (event.ctrlKey ? '⌃' : '') +
    (event.altKey ? '⌥' : '') +
    (event.shiftKey && key !== '+' ? '⇧' : '') +
    (event.metaKey ? '⌘' : '')
  return signature(mods, key)
}
