import { canExpand, createGraph, edgeKey, expand, layout, MAX_DEPTH, MAX_NODES, pathTo } from './graphModel'
import { newSession, record, requestBody, sanitiseSession } from './swipeSession'
import { addPick, sanitisePicks, shares } from './picks'
import { load, sanitiseList, save } from './storage'
import { anime } from '../test/helpers'

const near = (...ids) => ids.map((id) => ({ anime: anime(id), similarity: 0.5 }))

describe('graph', () => {
  test('never duplicates a node or an edge, including round trips', () => {
    let g = expand(createGraph(anime(1)), 1, near(2, 3, 2, 1))
    g = expand(g, 2, near(1, 3, 4))
    expect([...g.nodes.keys()]).toEqual([1, 2, 3, 4])
    expect([...g.edges.keys()].sort()).toEqual(['1-2', '1-3', '2-3', '2-4'])
    expect(g.nodes.get(3).depth).toBe(1)
    expect(edgeKey(2, 1)).toBe(edgeKey(1, 2))
  })

  test('expanding the same node again changes nothing', () => {
    const once = expand(createGraph(anime(1)), 1, near(2))
    expect(expand(once, 1, near(5, 6))).toBe(once)
  })

  test('does not mutate the previous graph', () => {
    const before = createGraph(anime(1))
    expand(before, 1, near(2))
    expect(before.nodes.size).toBe(1)
    expect(before.nodes.get(1).expanded).toBe(false)
  })

  test('stops at the depth limit', () => {
    let g = createGraph(anime(1))
    for (let id = 1; id <= MAX_DEPTH; id += 1) g = expand(g, id, near(id + 1))
    expect(canExpand(g, MAX_DEPTH + 1)).toMatchObject({ ok: false, reason: expect.stringMatching(/Depth limit/) })
    expect(canExpand(g, 99).ok).toBe(false)
  })

  test('stops at the node limit and says so', () => {
    let g = expand(createGraph(anime(1)), 1, near(...Array.from({ length: 30 }, (_, i) => i + 2)))
    g = expand(g, 2, near(...Array.from({ length: 30 }, (_, i) => i + 100)))
    expect(g.nodes.size).toBe(MAX_NODES)
    expect(g.truncated).toBe(true)
    expect(canExpand(g, 3).reason).toMatch(/Graph limit/)
    for (const e of g.edges.values()) expect(g.nodes.has(e.a) && g.nodes.has(e.b)).toBe(true)
  })

  test('layout is deterministic with the start in the middle, and paths lead back to it', () => {
    let g = expand(createGraph(anime(1)), 1, near(2, 3, 4))
    g = expand(g, 2, near(5, 6))
    expect(layout(g)).toEqual(layout(g))
    expect(layout(g).get(1)).toEqual({ x: 0, y: 0 })
    expect(new Set([...layout(g).values()].map((p) => `${p.x},${p.y}`)).size).toBe(6)
    expect(pathTo(g, 5).map((n) => n.id)).toEqual([1, 2, 5])
  })
})

describe('swipe session', () => {
  const session = () => newSession(7)

  test('records each title once, so a double gesture counts once', () => {
    let s = record(session(), anime(1), 'like')
    s = record(s, anime(1), 'dislike')
    s = record(record(s, anime(2), 'dislike'), anime(3), 'skip')
    expect(requestBody(s)).toEqual({ seed: 7, liked: [1], disliked: [2], skipped: [3] })
    expect(record(s, anime(4), 'love')).toBe(s)
  })

  test('a skip is never sent as a dislike', () => {
    const body = requestBody(record(session(), anime(1), 'skip'))
    expect(body.disliked).toEqual([])
    expect(body.skipped).toEqual([1])
  })

  test('damaged or hand-edited storage is cleaned or discarded', () => {
    expect(sanitiseSession(null)).toBeNull()
    expect(sanitiseSession({ seed: -1, history: [] })).toBeNull()
    expect(sanitiseSession({ seed: 1, history: 'x' })).toBeNull()
    const cleaned = sanitiseSession({ seed: 1, history: [{ id: 2, action: 'like', anime: { id: 'x' } }, { id: 2, action: 'skip' }, { id: -1, action: 'skip' }, { id: 3, action: 'hack' }, null] })
    expect(cleaned.history).toEqual([{ id: 2, action: 'like' }])
  })
})

describe('picks and storage', () => {
  test('at most five distinct picks, with clamped weights', () => {
    let picks = []
    for (const id of [1, 1, 2, 3, 4, 5, 6]) picks = addPick(picks, anime(id))
    expect(picks.map((p) => p.anime.id)).toEqual([1, 2, 3, 4, 5])
    const cleaned = sanitisePicks([{ anime: anime(1), weight: 500 }, { anime: anime(2), weight: -3 }, { anime: anime(3), weight: 'x' }, { anime: { id: 4 } }])
    expect(cleaned.map((p) => p.weight)).toEqual([100, 0, 50])
  })

  test('shares are normalised and safe when every weight is zero', () => {
    expect(shares([{ weight: 1 }, { weight: 3 }])).toEqual([0.25, 0.75])
    expect(shares([{ weight: 0 }, { weight: 0 }])).toEqual([0, 0])
  })

  test('unreadable or blocked storage falls back quietly', () => {
    window.localStorage.setItem('aniexplorer:v1:x', '{not json')
    expect(load('x', sanitiseList, 'fallback')).toBe('fallback')
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
    expect(save('x', [1])).toBe(false)
    spy.mockRestore()
  })
})
