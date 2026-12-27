import { API_BASE_URL } from './env'

const TIMEOUT_MS = 70000 // a sleeping free-plan server can take about a minute to answer

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }

  get catalogLoading() {
    return this.status === 503 && /still loading/i.test(this.message)
  }
}

function messageFrom(body, status) {
  const detail = body?.detail ?? body?.message
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length) return 'The request was not valid.'
  if (status === 429) return 'Too many requests. Wait a moment and try again.'
  return `The server answered with an error (${status}).`
}

export async function request(path, { method = 'GET', body, signal, base = API_BASE_URL } = {}) {
  if (!base) throw new ApiError('This build has no API address configured.')
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort)
  const timer = setTimeout(abort, TIMEOUT_MS)
  let response
  try {
    response = await fetch(base.replace(/\/$/, '') + path, {
      method,
      signal: controller.signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError(controller.signal.aborted ? 'The server took too long to answer.' : 'The server could not be reached.')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
  let data = null
  try {
    data = await response.json()
  } catch {
    // handled below
  }
  if (!response.ok) throw new ApiError(messageFrom(data, response.status), response.status)
  if (data === null) throw new ApiError('The server sent an unreadable answer.', response.status)
  return data
}

const query = (params) => new URLSearchParams(params).toString()

export const api = {
  status: (o) => request('/status', o),
  search: (q, o) => request(`/search?${query({ q })}`, o),
  popular: (limit, o) => request(`/popular?${query({ limit })}`, o),
  anime: (id, o) => request(`/anime/${Number(id)}`, o),
  similar: (id, limit, o) => request(`/similar/${Number(id)}?${query({ limit })}`, o),
  fusion: (picks, o) => request('/fusion', { ...o, method: 'POST', body: { picks } }),
  together: (body, o) => request('/together', { ...o, method: 'POST', body }),
  neighbors: (id, k, o) => request(`/neighbors/${Number(id)}?${query({ k })}`, o),
  discover: (body, o) => request('/discover', { ...o, method: 'POST', body }),
}
