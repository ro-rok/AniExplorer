import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api/client'
import { canExpand, createGraph, expand, layout, NEIGHBOURS, pathTo } from '../state/graphModel'

async function neighboursWhenReady(id, signal, retryMs) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await api.neighbors(id, NEIGHBOURS, { signal })
    } catch (error) {
      if (!error.catalogLoading || attempt >= 10) throw error
      await new Promise((resolve) => setTimeout(resolve, retryMs))
    }
  }
}

/** The similarity graph around one title: selection, expansion within the limits, and node positions. */
export function useUniverse(id, retryMs = 3000) {
  const [graph, setGraph] = useState(null)
  const [selected, setSelected] = useState(null)
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)
  const [round, setRound] = useState(0)
  const generation = useRef(0)
  const busy = useRef(false)
  const controller = useRef(null)

  // Start again whenever the starting title changes or the graph is reset. The generation number
  // makes an answer that arrives afterwards harmless.
  useEffect(() => {
    generation.current += 1
    const mine = generation.current
    controller.current?.abort()
    const current = new AbortController()
    controller.current = current
    setGraph(null)
    setSelected(null)
    setError(null)
    busy.current = false
    setPending(null)
    if (!id) return undefined
    busy.current = true
    setPending(id)
    neighboursWhenReady(id, current.signal, retryMs)
      .then((data) => {
        if (generation.current !== mine) return
        setGraph(expand(createGraph(data.anime), data.anime.id, data.neighbors))
        setSelected(data.anime.id)
      })
      .catch((e) => generation.current === mine && setError(e))
      .finally(() => {
        if (generation.current !== mine) return
        busy.current = false
        setPending(null)
      })
    return () => current.abort()
  }, [id, round, retryMs])

  const grow = useCallback((nodeId) => {
    if (busy.current || !graph || !canExpand(graph, nodeId).ok) return
    busy.current = true
    setPending(nodeId)
    setError(null)
    const mine = generation.current
    neighboursWhenReady(nodeId, controller.current?.signal, retryMs)
      .then((data) => generation.current === mine && setGraph((g) => expand(g, nodeId, data.neighbors)))
      .catch((e) => generation.current === mine && setError(e))
      .finally(() => {
        if (generation.current !== mine) return
        busy.current = false
        setPending(null)
      })
  }, [graph, retryMs])

  const positions = useMemo(() => (graph ? layout(graph) : null), [graph])
  const node = graph?.nodes.get(selected)
  const links = node
    ? [...graph.edges.values()]
        .filter((e) => e.a === node.id || e.b === node.id)
        .map((e) => ({ other: graph.nodes.get(e.a === node.id ? e.b : e.a), similarity: e.similarity }))
        .sort((x, y) => y.similarity - x.similarity)
    : []

  return {
    graph,
    positions,
    selected,
    select: setSelected,
    pending,
    error,
    grow,
    reset: useCallback(() => setRound((n) => n + 1), []),
    node,
    allowed: node ? canExpand(graph, node.id) : null,
    links,
    path: node ? pathTo(graph, node.id) : [],
  }
}
