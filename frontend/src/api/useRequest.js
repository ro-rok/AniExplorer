import { useCallback, useEffect, useRef, useState } from 'react'

const RETRY_MS = 3000
const MAX_RETRIES = 10

/**
 * Runs `load(signal)` whenever `key` changes. Only the latest request can set state, and a
 * request still waiting for the catalog is retried. A null key means "nothing to load".
 */
export function useRequest(load, key, { retryMs = RETRY_MS } = {}) {
  const [state, setState] = useState({ key: null, data: null, error: null, loading: false, waiting: false })
  const [attempt, setAttempt] = useState(0)
  const loader = useRef(load)
  loader.current = load

  useEffect(() => {
    if (key === null) {
      setState({ key: null, data: null, error: null, loading: false, waiting: false })
      return undefined
    }
    const controller = new AbortController()
    let timer
    let tries = 0
    setState((previous) => ({ key, data: previous.key === key ? previous.data : null, error: null, loading: true, waiting: false }))
    const run = () => {
      Promise.resolve()
        .then(() => loader.current(controller.signal))
        .then((data) => {
          if (!controller.signal.aborted) setState({ key, data, error: null, loading: false, waiting: false })
        })
        .catch((error) => {
          if (controller.signal.aborted) return
          if (error.catalogLoading && tries < MAX_RETRIES) {
            tries += 1
            setState((s) => ({ ...s, waiting: true }))
            timer = setTimeout(run, retryMs)
          } else {
            setState({ key, data: null, error, loading: false, waiting: false })
          }
        })
    }
    run()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [key, attempt, retryMs])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  // A response for an earlier key must never be shown under the new one, not even for one frame.
  const current = state.key === key ? state : { data: null, error: null, loading: key !== null, waiting: false }
  return { ...current, retry }
}
