// Hash routing: works on any static host without rewrite rules.
import { useEffect, useState } from 'react'

export const MODES = [
  { path: 'discover', label: 'Similar' },
  { path: 'fusion', label: 'Fusion' },
  { path: 'together', label: 'Together' },
  { path: 'universe', label: 'Universe' },
  { path: 'swipe', label: 'Swipe' },
  { path: 'about', label: 'How it works' },
]

export function parseHash(hash) {
  const [page, param] = hash.replace(/^#\/?/, '').split('/')
  const known = MODES.some((m) => m.path === page)
  const id = /^\d{1,8}$/.test(param ?? '') ? Number(param) : null
  return { page: known ? page : 'discover', id: known && id > 0 ? id : null }
}

export const href = (page, id) => `#/${page}${id ? `/${id}` : ''}`

export function navigate(page, id) {
  window.location.hash = href(page, id)
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash))
      window.scrollTo?.({ top: 0 })
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
