/** Invented websites for the playground. None of them is a real site or brand. */
export type PageId = 'launch' | 'type' | 'board' | 'notes' | 'radio'
export type Page = { id: PageId; title: string; host: string; glyph: string; tint: string }

export const pages: Record<PageId, Page> = {
  launch: {
    id: 'launch',
    title: 'Launch Log',
    host: 'launchlog.example',
    glyph: 'L',
    tint: '#b3122e',
  },
  type: { id: 'type', title: 'On Type', host: 'ontype.example', glyph: 'T', tint: '#1a1416' },
  board: { id: 'board', title: 'Pinboard', host: 'pinboard.example', glyph: 'P', tint: '#ff8a98' },
  notes: {
    id: 'notes',
    title: 'Field Notes',
    host: 'fieldnotes.example',
    glyph: 'N',
    tint: '#6f6265',
  },
  radio: {
    id: 'radio',
    title: 'Night Radio',
    host: 'nightradio.example',
    glyph: 'R',
    tint: '#4a0d16',
  },
}
