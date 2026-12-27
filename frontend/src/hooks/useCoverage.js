import { useEffect } from 'react'
import { api } from '../api/client'
import { useRequest } from '../api/useRequest'

export const SIMILARITY_NOTE =
  'Similarity is a cosine between learned embeddings, not a probability that you will enjoy something.'

/** Which part of the catalog recommendations come from, in words. */
export function useCoverage(page) {
  const { data, retry } = useRequest((signal) => api.status({ signal }), `status:${page}`)
  // On a cold server the first answer says "loading": ask again until the coverage is known.
  useEffect(() => {
    if (data?.catalog?.state !== 'loading') return undefined
    const timer = setTimeout(retry, 3000)
    return () => clearTimeout(timer)
  }, [data, retry])
  const size = data?.catalog?.size
  return size
    ? `Recommendations are drawn from ${size.toLocaleString('en-US')} popular, non-adult titles, out of ${data.catalog.model_titles.toLocaleString('en-US')} the model knows.`
    : 'Recommendations are limited to popular, non-adult titles the model knows.'
}
