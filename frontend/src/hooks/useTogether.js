import { api } from '../api/client'
import { useRequest } from '../api/useRequest'
import { usePersistentState } from '../state/picks'
import { sanitiseList } from '../state/storage'

export const MAX_FAVOURITES = 5

export function sanitiseTogether(value) {
  if (!value) return null
  return {
    first: sanitiseList(value.first, MAX_FAVOURITES) ?? [],
    second: sanitiseList(value.second, MAX_FAVOURITES) ?? [],
    strategy: value.strategy === 'minimum' ? 'minimum' : 'average',
    influence: Number.isInteger(value.influence) ? Math.min(100, Math.max(0, value.influence)) : 50,
  }
}

const START = { first: [], second: [], strategy: 'average', influence: 50 }

export function tradeOff(a, b) {
  const gap = Math.abs(a - b)
  if (gap < 0.03) return 'About equally close to both'
  return `Closer to ${a > b ? 'A' : 'B'} by ${gap.toFixed(3)}`
}

/** Two people's saved favourites, the ranking strategy, and the ranking the server returns. */
export function useTogether() {
  const [state, setState] = usePersistentState('together', sanitiseTogether, START)
  const ready = state.first.length > 0 && state.second.length > 0
  const body = ready
    ? {
        first: state.first.map((a) => a.id),
        second: state.second.map((a) => a.id),
        strategy: state.strategy,
        ...(state.strategy === 'average' ? { influence: state.influence / 100 } : {}),
      }
    : null
  const key = body && JSON.stringify(body)
  const { data, error, loading, waiting, retry } = useRequest((signal) => api.together(JSON.parse(key), { signal }), key)
  return {
    ...state,
    add: (side, anime) => setState((s) => ({ ...s, [side]: sanitiseList([...s[side], anime], MAX_FAVOURITES) })),
    remove: (side, id) => setState((s) => ({ ...s, [side]: s[side].filter((a) => a.id !== id) })),
    setStrategy: (strategy) => setState((s) => ({ ...s, strategy })),
    setInfluence: (influence) => setState((s) => ({ ...s, influence })),
    ready,
    loading: ready && loading && !data,
    waiting,
    error: ready ? error : null,
    retry,
    data: ready ? data : null,
  }
}
