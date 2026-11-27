/**
 * A split is a binary tree: tabs at the leaves, splits with a direction and a ratio. As in the app
 * (`Sources/Core/SplitDocument.swift`), a leaf is a tab, so a link that navigates inside a pane
 * changes that tab's page and leaves the layout alone.
 */
export type Leaf = { kind: 'leaf'; id: string }
export type Split = {
  kind: 'split'
  id: string
  dir: 'row' | 'col'
  ratio: number
  a: Node
  b: Node
}
export type Node = Leaf | Split
export type Edge = 'left' | 'right' | 'top' | 'bottom'
export const MAX_PANES = 4

let next = 0
const id = (prefix: string) => `${prefix}${++next}`
export const leaf = (tab: string): Leaf => ({ kind: 'leaf', id: tab })

export function leaves(node: Node): string[] {
  return node.kind === 'leaf' ? [node.id] : [...leaves(node.a), ...leaves(node.b)]
}

function map(node: Node, target: string, fn: (n: Node) => Node): Node {
  if (node.id === target) return fn(node)
  if (node.kind === 'leaf') return node
  return { ...node, a: map(node.a, target, fn), b: map(node.b, target, fn) }
}

/** Remove a tab; its sibling takes the parent's place. Removing the only leaf leaves nothing. */
export function remove(root: Node, tab: string): Node | null {
  if (root.kind === 'leaf') return root.id === tab ? null : root
  if (root.a.id === tab) return root.b
  if (root.b.id === tab) return root.a
  return { ...root, a: remove(root.a, tab)!, b: remove(root.b, tab)! }
}

/** Put a tab beside another, on the given edge. Left and top put the new tab first. */
export function insert(root: Node, target: string, tab: string, edge: Edge): Node {
  return map(root, target, (n) => ({
    kind: 'split',
    id: id('split'),
    dir: edge === 'left' || edge === 'right' ? 'row' : 'col',
    ratio: 0.5,
    a: edge === 'left' || edge === 'top' ? leaf(tab) : n,
    b: edge === 'left' || edge === 'top' ? n : leaf(tab),
  }))
}

export function resize(root: Node, splitId: string, ratio: number): Node {
  const clamped = Math.min(0.8, Math.max(0.2, ratio))
  return map(root, splitId, (n) => ({ ...(n as Split), ratio: clamped }))
}

/** The drop zone under the pointer, as `SplitDropZone` decides it: the nearest edge, else right. */
export function edgeAt(rect: DOMRect, x: number, y: number): Edge {
  const rx = (x - rect.left) / rect.width,
    ry = (y - rect.top) / rect.height
  const edges: [Edge, number][] = [
    ['left', rx],
    ['right', 1 - rx],
    ['top', ry],
    ['bottom', 1 - ry],
  ]
  const [edge, distance] = edges.sort((p, q) => p[1] - q[1])[0]
  return distance <= 0.28 ? edge : 'right'
}
