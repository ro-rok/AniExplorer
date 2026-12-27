import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useRequest } from '../api/useRequest'
import { addPick, sanitisePicks, shares, usePersistentState } from '../state/picks'

function useSettled(value, delay = 300) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}

/** The blend: saved picks, each one's share of the total weight, and the ranking the server returns for them. */
export function useFusion() {
  const [picks, setPicks] = usePersistentState('fusion', sanitisePicks, [])
  const weightShares = shares(picks)
  const allZero = picks.length > 0 && weightShares.every((s) => s === 0)
  const requestKey = picks.length >= 2 && !allZero ? JSON.stringify(picks.map((p) => ({ anime_id: p.anime.id, weight: p.weight }))) : null
  const settledKey = useSettled(requestKey)
  const key = requestKey === null ? null : settledKey
  const { data, error, loading, waiting, retry } = useRequest((signal) => api.fusion(JSON.parse(key), { signal }), key)

  const names = Object.fromEntries(picks.map((p) => [p.anime.id, p.anime.title]))
  const stale = data && data.results.some((r) => r.contributions.some((c) => !(c.anime_id in names)))

  return {
    picks,
    shares: weightShares,
    names,
    indexOf: (id) => Math.max(0, picks.findIndex((p) => p.anime.id === id)),
    add: (anime) => setPicks((current) => addPick(current, anime)),
    remove: (id) => setPicks((current) => current.filter((x) => x.anime.id !== id)),
    setWeight: (id, weight) => setPicks((current) => current.map((x) => (x.anime.id === id ? { ...x, weight } : x))),
    clear: () => setPicks([]),
    // Exactly one of these describes the results area.
    needsPicks: picks.length < 2,
    allZero: picks.length >= 2 && allZero,
    loading: Boolean(key && (loading || stale) && !data),
    waiting,
    error: key ? error : null,
    retry,
    results: key && data && !stale ? data.results : null,
  }
}
