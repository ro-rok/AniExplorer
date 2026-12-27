// Swipe history: what was shown and what the person did with it. Kept only in this browser.
import { compactAnime, isId } from './storage'

export const MAX_HISTORY = 500
export const ACTIONS = ['like', 'dislike', 'skip']

export function newSession(seed = Math.floor(Math.random() * 2 ** 31)) {
  return { seed, history: [] }
}

export function sanitiseSession(value) {
  if (!value || !Number.isInteger(value.seed) || value.seed < 0 || value.seed >= 2 ** 31 || !Array.isArray(value.history)) {
    return null
  }
  const seen = new Set()
  const history = value.history
    .filter((e) => isId(e?.id) && ACTIONS.includes(e.action) && !seen.has(e.id) && seen.add(e.id))
    .slice(0, MAX_HISTORY)
    .map((e) => (e.action === 'like' && compactAnime(e.anime) ? { id: e.id, action: e.action, anime: compactAnime(e.anime) } : { id: e.id, action: e.action }))
  return { seed: value.seed, history }
}

/** Ignores a second action on the same title, so a double gesture counts once. */
export function record(session, anime, action) {
  if (!ACTIONS.includes(action) || session.history.length >= MAX_HISTORY) return session
  if (session.history.some((e) => e.id === anime.id)) return session
  const entry = action === 'like' ? { id: anime.id, action, anime: compactAnime(anime) } : { id: anime.id, action }
  return { ...session, history: [...session.history, entry] }
}

export function requestBody(session) {
  const ids = (action) => session.history.filter((e) => e.action === action).map((e) => e.id)
  return { seed: session.seed, liked: ids('like'), disliked: ids('dislike'), skipped: ids('skip') }
}
