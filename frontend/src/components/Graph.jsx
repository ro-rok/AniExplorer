import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Poster from './Poster'
import { canExpand, edgeKey } from '../state/graphModel'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const MIN = 0.3
const MAX = 2.6

/** Pan, zoom and fit for a drawing whose own coordinates are `bounds`. */
export function useViewport(bounds, { inset, refit, wheel = 'always' }) {
  const ref = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const [mode, setMode] = useState('')
  const pointers = useRef(new Map())
  const moved = useRef(false)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    if (!window.ResizeObserver) return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { top = 40, right = 40, bottom = 40, left = 40 } = inset ?? {}
  const fit = useCallback(() => {
    if (!size.w || !bounds) return
    const w = Math.max(80, size.w - left - right)
    const h = Math.max(80, size.h - top - bottom)
    const k = clamp(Math.min(w / bounds.w, h / bounds.h), MIN, 1.35)
    setView({ k, x: left + w / 2 - (bounds.x + bounds.w / 2) * k, y: top + h / 2 - (bounds.y + bounds.h / 2) * k })
  }, [size, bounds, top, right, bottom, left])
  // Fit again when the panel or the number of titles changes, never while someone is moving around.
  useEffect(fit, [size, refit]) // eslint-disable-line react-hooks/exhaustive-deps

  const zoomAt = useCallback((factor, cx, cy) => {
    setView((v) => {
      const k = clamp(v.k * factor, MIN, MAX)
      return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k }
    })
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    let timer
    const onWheel = (e) => {
      if (wheel === 'modifier' && !e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const box = el.getBoundingClientRect()
      setMode('is-zooming')
      clearTimeout(timer)
      timer = setTimeout(() => setMode(''), 160)
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX - box.left, e.clientY - box.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => { el.removeEventListener('wheel', onWheel); clearTimeout(timer) }
  }, [zoomAt, wheel])

  const bind = {
    onPointerDown: (e) => {
      if (e.button > 0) return
      if (pointers.current.size === 0) moved.current = false
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY })
    },
    onPointerMove: (e) => {
      const p = pointers.current.get(e.pointerId)
      if (!p) return
      const before = [...pointers.current.values()].map((q) => ({ ...q }))
      if (!moved.current && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 5) return
      if (!moved.current) {
        moved.current = true
        setMode('is-panning')
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()]
        const box = e.currentTarget.getBoundingClientRect()
        const gap = Math.hypot(before[0].x - before[1].x, before[0].y - before[1].y) || 1
        zoomAt(Math.hypot(a.x - b.x, a.y - b.y) / gap, (a.x + b.x) / 2 - box.left, (a.y + b.y) / 2 - box.top)
      } else {
        setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
      }
    },
    onPointerUp: (e) => { pointers.current.delete(e.pointerId); if (!pointers.current.size) setMode('') },
    onPointerCancel: (e) => { pointers.current.delete(e.pointerId); if (!pointers.current.size) setMode('') },
    // The click that ends a drag must not also select whatever is under it.
    onClickCapture: (e) => { if (moved.current) { e.stopPropagation(); moved.current = false } },
  }
  const step = (factor) => () => zoomAt(factor, size.w / 2, size.h / 2)
  const reveal = (p) => {
    const x = p.x * view.k + view.x
    const y = p.y * view.k + view.y
    if (x < left || y < top || x > size.w - right || y > size.h - bottom) {
      setView((v) => ({ ...v, x: (left + size.w - right) / 2 - p.x * v.k, y: (top + size.h - bottom) / 2 - p.y * v.k }))
    }
  }
  return { ref, view, mode, bind, zoomIn: step(1.3), zoomOut: step(1 / 1.3), fit, reveal }
}

/**
 * The similarity graph with its behaviour but no look: `node` and `edge` draw each part in graph coordinates.
 * `stretch` widens the rings for a landscape panel; positions carry no meaning, so this changes nothing they say.
 */
export function GraphCanvas({ universe, node, edge, defs, stretch = [1, 1], reach = 60, inset, wheel, controls, className = '' }) {
  const { graph, positions, selected, select, grow } = universe
  const [sx, sy] = stretch
  const placed = useMemo(
    () => new Map([...positions].map(([id, p]) => [id, { x: p.x * sx, y: p.y * sy }])),
    [positions, sx, sy],
  )
  const bounds = useMemo(() => {
    const all = [...placed.values()]
    const x = Math.min(...all.map((p) => p.x)) - reach
    const y = Math.min(...all.map((p) => p.y)) - reach
    return { x, y, w: Math.max(...all.map((p) => p.x)) + reach - x, h: Math.max(...all.map((p) => p.y)) + reach - y }
  }, [placed, reach])
  const port = useViewport(bounds, { inset, wheel, refit: graph.nodes.size })
  const near = new Set([selected])
  for (const e of graph.edges.values()) {
    if (e.a === selected) near.add(e.b)
    if (e.b === selected) near.add(e.a)
  }
  // The selected title is drawn last so that its label is never covered.
  const nodes = [...graph.nodes.values()].sort((a, b) => (a.id === selected) - (b.id === selected))
  return (
    <div className={`graph ${className}`}>
      <svg ref={port.ref} className={port.mode} role="group" aria-label="Similarity graph" {...port.bind}>
        {defs}
        <g className="graph__world" style={{ transform: `translate(${port.view.x}px, ${port.view.y}px) scale(${port.view.k})` }}>
          <g>
            {[...graph.edges.values()].map((e) => (
              <g key={e.key} data-edge={edgeKey(e.a, e.b)}>
                {edge({ ...e, from: placed.get(e.a), to: placed.get(e.b), lit: e.a === selected || e.b === selected })}
              </g>
            ))}
          </g>
          {nodes.map((n) => {
            const p = placed.get(n.id)
            return (
              <g
                key={n.id}
                data-node={n.id}
                className={`node ${n.id === selected ? 'is-selected' : ''} ${near.has(n.id) ? 'is-near' : ''}`}
                transform={`translate(${p.x} ${p.y})`}
                role="button"
                tabIndex={0}
                aria-pressed={n.id === selected}
                aria-label={`${n.anime.title}, graph node`}
                onFocus={() => port.reveal(p)}
                onClick={() => select(n.id)}
                onDoubleClick={() => grow(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    if (n.id === selected) grow(n.id)
                    else select(n.id)
                  }
                }}
              >
                {node({ ...n, root: n.id === graph.rootId, isSelected: n.id === selected, open: canExpand(graph, n.id).ok, p })}
              </g>
            )
          })}
        </g>
      </svg>
      <div className="graph__zoom" role="group" aria-label="Zoom">
        <button type="button" onClick={port.zoomOut} aria-label="Zoom out">−</button>
        <button type="button" onClick={port.fit} aria-label="Fit the graph to the view">Fit</button>
        <button type="button" onClick={port.zoomIn} aria-label="Zoom in">+</button>
        {controls}
      </div>
    </div>
  )
}

/** The same graph as an indented list, for small screens and for reading in order. */
export function GraphList({ universe, buttonClass = 'btn' }) {
  const { graph, selected, select, grow, pending } = universe
  return (
    <ul className="graphlist">
      {[...graph.nodes.values()].map((n) => (
        <li key={n.id} style={{ '--depth': n.depth }} className={n.id === selected ? 'is-selected' : ''}>
          <Poster anime={n.anime} />
          <span className="graphlist__text">
            <button type="button" className="graphlist__title" aria-pressed={n.id === selected} onClick={() => select(n.id)}>{n.anime.title}</button>
            <span className="meta">
              {n.parent === null ? 'Starting title' : `${graph.edges.get(edgeKey(n.parent, n.id)).similarity.toFixed(3)} to ${graph.nodes.get(n.parent).anime.title}`}
            </span>
          </span>
          <button type="button" className={buttonClass} disabled={!canExpand(graph, n.id).ok || pending !== null} onClick={() => { select(n.id); grow(n.id) }}>
            {pending === n.id ? 'Expanding…' : n.expanded ? 'Expanded' : 'Expand'}<span className="sr-only"> {n.anime.title}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export const useGraphView = () =>
  useState(() => (window.matchMedia?.('(max-width: 760px)').matches ? 'list' : 'graph'))

export const shorten = (title, n = 24) => (title.length > n ? `${title.slice(0, n - 1).trimEnd()}…` : title)
