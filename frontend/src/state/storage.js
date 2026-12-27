// Browser-local persistence. Nothing here is sent anywhere except the ids a request needs.
const PREFIX = 'aniexplorer:v1:'

export function load(name, sanitise, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + name)
    if (raw === null) return fallback
    return sanitise(JSON.parse(raw)) ?? fallback
  } catch {
    return fallback
  }
}

export function save(name, value) {
  try {
    window.localStorage.setItem(PREFIX + name, JSON.stringify(value))
    return true
  } catch {
    return false // private mode or full storage: the session still works, it just will not persist
  }
}

export function remove(name) {
  try {
    window.localStorage.removeItem(PREFIX + name)
  } catch {
    // nothing to do
  }
}

export const isId = (value) => Number.isInteger(value) && value > 0

/** The part of a title worth keeping in storage, or null if it is not usable. */
export function compactAnime(anime) {
  if (!anime || !isId(anime.id) || typeof anime.title !== 'string') return null
  const { id, title, main_picture, media_type, start_season, mean, genres, alternative_titles } = anime
  return { id, title, main_picture, media_type, start_season, mean, genres, alternative_titles }
}

export function sanitiseList(value, max) {
  if (!Array.isArray(value)) return null
  const seen = new Set()
  return value
    .map((entry) => compactAnime(entry))
    .filter((entry) => entry && !seen.has(entry.id) && seen.add(entry.id))
    .slice(0, max)
}
