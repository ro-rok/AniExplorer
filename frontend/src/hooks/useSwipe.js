import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import { useRequest } from '../api/useRequest'
import { score } from '../components/anime'
import { load, save } from '../state/storage'
import { MAX_HISTORY, newSession, record, requestBody, sanitiseSession } from '../state/swipeSession'

const THRESHOLD = 110

export function swipeAction(dx, dy) {
  if (dx > THRESHOLD && Math.abs(dx) > Math.abs(dy)) return 'like'
  if (dx < -THRESHOLD && Math.abs(dx) > Math.abs(dy)) return 'dislike'
  if (dy < -THRESHOLD && Math.abs(dy) > Math.abs(dx)) return 'skip'
  return null
}

function reason(card, titles) {
  const near = card.closest_liked && titles[card.closest_liked.anime_id]
  if (card.reason === 'explore') return 'Exploring: something unlike what you have seen'
  if (card.reason === 'preference') {
    return near ? `Because you liked ${near} (similarity ${score(card.closest_liked.similarity)})` : 'Based on your likes'
  }
  return card.reason === 'popular' ? 'A popular title you have not seen here' : 'An opening pick, spread across styles'
}

/** The discovery deck: one card at a time, by button, key or drag, with the history kept in this browser. */
export function useSwipe() {
  const [session, setSession] = useState(() => load('swipe', sanitiseSession, null) ?? newSession())
  const [drag, setDrag] = useState({ x: 0, y: 0 })
  const origin = useRef(null)
  const acted = useRef(null)

  useEffect(() => {
    save('swipe', session)
  }, [session])

  const full = session.history.length >= MAX_HISTORY
  const key = full ? null : JSON.stringify(requestBody(session))
  const { data, error, loading, waiting, retry } = useRequest((signal) => api.discover(JSON.parse(key), { signal }), key)
  const card = data?.card ?? null

  // One action per card: a second gesture or key press before the next card arrives does nothing.
  const act = useCallback((action) => {
    if (!card || acted.current === card.anime_id) return
    acted.current = card.anime_id
    setDrag({ x: 0, y: 0 })
    setSession((s) => record(s, card.anime, action))
  }, [card])

  const reset = () => {
    acted.current = null
    setSession(newSession())
  }

  useEffect(() => {
    const onKey = (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input, a, select, textarea')) return
      const action = { ArrowRight: 'like', ArrowLeft: 'dislike', ArrowUp: 'skip' }[event.key]
      if (action) {
        event.preventDefault()
        act(action)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [act])

  const onPointerDown = (e) => {
    if (e.target.closest('a, button')) return
    origin.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e) => {
    if (origin.current) setDrag({ x: e.clientX - origin.current.x, y: e.clientY - origin.current.y })
  }
  const onPointerUp = (e) => {
    if (!origin.current) return
    const action = swipeAction(e.clientX - origin.current.x, e.clientY - origin.current.y)
    origin.current = null
    if (action) act(action)
    else setDrag({ x: 0, y: 0 })
  }
  const onPointerCancel = () => {
    origin.current = null
    setDrag({ x: 0, y: 0 })
  }

  const liked = session.history.filter((e) => e.action === 'like' && e.anime)
  const titles = Object.fromEntries(liked.map((e) => [e.id, e.anime.title]))
  return {
    history: session.history,
    liked: [...liked].reverse(),
    count: (action) => session.history.filter((e) => e.action === action).length,
    act,
    reset,
    card,
    reason: card ? reason(card, titles) : '',
    remaining: data?.remaining,
    full,
    exhausted: !full && Boolean(data?.exhausted),
    loading: !full && loading && !card,
    waiting,
    error: full ? null : error,
    retry,
    drag,
    dragging: drag.x !== 0 || drag.y !== 0,
    hint: swipeAction(drag.x, drag.y),
    bind: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel },
  }
}
