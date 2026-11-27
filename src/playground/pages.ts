/** Invented websites for the playground. None of them is a real site or brand. */
export type PageId = 'launch' | 'type' | 'board' | 'notes' | 'radio'
export type Page = { id: PageId; title: string; host: string; glyph: string; tint: string }

export const pages: Record<PageId, Page> = {
  launch: {
    id: 'launch',
    title: 'Launch Log',
    host: 'launchlog.example',
    glyph: 'L',
    tint: '#7d5064',
  },
  type: { id: 'type', title: 'On Type', host: 'ontype.example', glyph: 'T', tint: '#1a171c' },
  board: { id: 'board', title: 'Pinboard', host: 'pinboard.example', glyph: 'P', tint: '#d8b4c4' },
  notes: {
    id: 'notes',
    title: 'Field Notes',
    host: 'fieldnotes.example',
    glyph: 'N',
    tint: '#6a6370',
  },
  radio: {
    id: 'radio',
    title: 'Night Radio',
    host: 'nightradio.example',
    glyph: 'R',
    tint: '#26212a',
  },
}
