import { useEffect, useState } from 'react'
import { compactAnime, load, save } from './storage'

export const MAX_PICKS = 5
export const DEFAULT_WEIGHT = 50

export function sanitisePicks(value) {
  if (!Array.isArray(value)) return null
  const seen = new Set()
  return value
    .map((p) => {
      const anime = compactAnime(p?.anime)
      const weight = Number.isFinite(p?.weight) ? Math.min(100, Math.max(0, p.weight)) : DEFAULT_WEIGHT
      return anime && { anime, weight }
    })
    .filter((p) => p && !seen.has(p.anime.id) && seen.add(p.anime.id))
    .slice(0, MAX_PICKS)
}

export function addPick(picks, anime) {
  const compact = compactAnime(anime)
  if (!compact || picks.length >= MAX_PICKS || picks.some((p) => p.anime.id === compact.id)) return picks
  return [...picks, { anime: compact, weight: DEFAULT_WEIGHT }]
}

/** Each pick's share of the total weight, 0..1. All zero when the total is zero. */
export function shares(picks) {
  const total = picks.reduce((sum, p) => sum + p.weight, 0)
  return picks.map((p) => (total > 0 ? p.weight / total : 0))
}

export function usePersistentState(name, sanitise, fallback) {
  const [value, setValue] = useState(() => load(name, sanitise, fallback))
  useEffect(() => {
    save(name, value)
  }, [name, value])
  return [value, setValue]
}
