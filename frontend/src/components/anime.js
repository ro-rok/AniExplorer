export const posterOf = (anime, large = false) =>
  (large && anime?.main_picture?.large) || anime?.main_picture?.medium || anime?.main_picture?.large || ''

export function metaLine(anime) {
  const type = anime.media_type ? anime.media_type.replace('_', ' ').toUpperCase() : null
  return [type, anime.start_season?.year, anime.mean ? `MAL ${anime.mean.toFixed(2)}` : null].filter(Boolean).join(' · ')
}

export const englishTitle = (anime) => {
  const en = anime.alternative_titles?.en
  return en && en.toLowerCase() !== anime.title.toLowerCase() ? en : null
}

export const genreNames = (anime) => (anime.genres ?? []).map((g) => g.name)

export const malUrl = (id) => `https://myanimelist.net/anime/${Number(id)}`

export const score = (value) => (value < 0 ? '−' : '') + Math.abs(value).toFixed(3)
