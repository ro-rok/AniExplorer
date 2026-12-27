// The similarity graph as plain data. Every function returns a new graph and never mutates.
export const MAX_NODES = 40
export const MAX_DEPTH = 3
export const NEIGHBOURS = 6
const RING = 170

export const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`)

export function createGraph(anime) {
  return {
    rootId: anime.id,
    nodes: new Map([[anime.id, { id: anime.id, anime, depth: 0, parent: null, expanded: false }]]),
    edges: new Map(),
    truncated: false,
  }
}

export function canExpand(graph, id) {
  const node = graph.nodes.get(id)
  if (!node) return { ok: false, reason: 'Unknown title.' }
  if (node.expanded) return { ok: false, reason: 'Already expanded.' }
  if (node.depth >= MAX_DEPTH) return { ok: false, reason: `Depth limit: ${MAX_DEPTH} steps from the start.` }
  if (graph.nodes.size >= MAX_NODES) return { ok: false, reason: `Graph limit: ${MAX_NODES} titles. Reset to explore elsewhere.` }
  return { ok: true, reason: '' }
}

/** Add the neighbours of `id`. Known titles gain an edge but are never added twice. */
export function expand(graph, id, neighbours) {
  if (!canExpand(graph, id).ok) return graph
  const source = graph.nodes.get(id)
  const nodes = new Map(graph.nodes)
  const edges = new Map(graph.edges)
  let truncated = graph.truncated
  nodes.set(id, { ...source, expanded: true })
  for (const { anime, similarity } of neighbours) {
    if (anime.id === id) continue
    if (!nodes.has(anime.id)) {
      if (nodes.size >= MAX_NODES) {
        truncated = true
        continue
      }
      nodes.set(anime.id, { id: anime.id, anime, depth: source.depth + 1, parent: id, expanded: false })
    }
    const key = edgeKey(id, anime.id)
    if (!edges.has(key)) edges.set(key, { key, a: id, b: anime.id, similarity })
  }
  return { ...graph, nodes, edges, truncated }
}

/**
 * Deterministic radial tree: depth sets the ring, and each branch gets an arc in proportion to
 * how many leaves it holds. Positions say which title led to which, not how similar two are.
 */
export function layout(graph) {
  const children = new Map()
  for (const node of graph.nodes.values()) {
    if (node.parent !== null) {
      if (!children.has(node.parent)) children.set(node.parent, [])
      children.get(node.parent).push(node.id)
    }
  }
  const leaves = (id) => {
    const kids = children.get(id)
    return kids ? kids.reduce((sum, kid) => sum + leaves(kid), 0) : 1
  }
  const positions = new Map()
  const place = (id, from, to) => {
    const { depth } = graph.nodes.get(id)
    const angle = (from + to) / 2
    const radius = depth * RING
    positions.set(id, { x: Math.round(radius * Math.cos(angle)), y: Math.round(radius * Math.sin(angle)) })
    const total = leaves(id)
    let start = from
    for (const kid of children.get(id) ?? []) {
      const end = start + ((to - from) * leaves(kid)) / total
      place(kid, start, end)
      start = end
    }
  }
  place(graph.rootId, -Math.PI / 2, (3 * Math.PI) / 2)
  return positions
}

export function pathTo(graph, id) {
  const path = []
  for (let node = graph.nodes.get(id); node; node = graph.nodes.get(node.parent)) path.unshift(node)
  return path
}
