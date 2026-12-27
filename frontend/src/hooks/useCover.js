import { api } from '../api/client'
import { useRequest } from '../api/useRequest'

// MyAnimeList's largest pictures are about 425 by 600 pixels, and some are smaller or heavily compressed: Attack on Titan's
// is 386 wide in 46 kB, Jujutsu Kaisen's 424 wide in 167 kB. A cover needs the clean ones, so these ids, checked by eye and
// by file on 27 December 2026, come first. Every title still comes from the API's own list of popular titles.
const SHARP = [40748, 22319, 1735, 31240, 23273, 9253, 1535, 33486, 19815, 32281, 5114, 28851]

/** Popular titles with the sharpest artwork first. A listed title the API does not return is skipped. */
export function useCover(count) {
  const popular = useRequest((signal) => api.popular(24, { signal }), 'popular:24')
  const all = popular.data?.results ?? []
  const place = (anime) => (SHARP.includes(anime.id) ? SHARP.indexOf(anime.id) : SHARP.length)
  return { ...popular, titles: [...all].sort((a, b) => place(a) - place(b)).slice(0, count) }
}
