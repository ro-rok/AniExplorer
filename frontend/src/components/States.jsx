import { useEffect, useState } from 'react'

export function Loading({ waiting, label = 'Loading' }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="state" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>{waiting ? 'Loading the anime catalog' : label}…</p>
      {slow && <p className="muted">The server sleeps when idle and can take about a minute to wake.</p>}
    </div>
  )
}

export function Failure({ error, onRetry }) {
  return (
    <div className="state" role="alert">
      <p>{error.message}</p>
      {onRetry && <button type="button" className="btn" onClick={onRetry}>Try again</button>}
    </div>
  )
}

export function Empty({ title, children }) {
  return (
    <div className="state state--empty">
      <p className="state__title">{title}</p>
      {children && <p className="muted">{children}</p>}
    </div>
  )
}
