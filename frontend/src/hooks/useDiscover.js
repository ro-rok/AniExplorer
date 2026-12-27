import { useState } from 'react'
import { api } from '../api/client'
import { useRequest } from '../api/useRequest'
import { addPick, MAX_PICKS, sanitisePicks } from '../state/picks'
import { load, save } from '../state/storage'

/** Adds titles to the saved Fusion blend from any other screen. */
export function useFusionAdd() {
  const [picks, setPicks] = useState(() => load('fusion', sanitisePicks, []))
  const add = (anime) => {
    const next = addPick(load('fusion', sanitisePicks, []), anime)
    save('fusion', next)
    setPicks(next)
  }
  const state = (id) => (picks.some((p) => p.anime.id === id) ? 'added' : picks.length >= MAX_PICKS ? 'full' : 'open')
  return { add, state, count: picks.length, picks }
}

/** With an id: that title and its nearest neighbours. Without one: popular starting points. */
export function useDiscover(id) {
  const similar = useRequest((signal) => api.similar(id, 12, { signal }), id ? `similar:${id}` : null)
  const popular = useRequest((signal) => api.popular(12, { signal }), id ? null : 'popular')
  return { similar, popular }
}
