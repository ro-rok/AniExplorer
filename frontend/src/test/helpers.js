export const anime = (id, title = `Title ${id}`, extra = {}) => ({
  id, title, media_type: 'tv', main_picture: { medium: `https://img.test/${id}.jpg` }, genres: [{ id: 1, name: 'Action' }], ...extra,
})

export const reply = (body, status = 200) => ({ ok: status < 300, status, json: async () => body })

/** A fake fetch. `routes` maps "METHOD /path" prefixes to a body, a reply, or a function. */
export function mockApi(routes) {
  const calls = []
  const all = { 'GET /status': { model: { ready: true, titles: 17560, dimensions: 128 }, catalog: { state: 'ready', size: 2082, model_titles: 17560 } }, ...routes }
  global.fetch = vi.fn(async (url, options = {}) => {
    const path = url.replace('http://api.test/aniexplorer', '')
    const method = options.method ?? 'GET'
    const body = options.body ? JSON.parse(options.body) : undefined
    calls.push({ method, path, body })
    const match = Object.keys(all)
      .filter((key) => `${method} ${path}`.startsWith(key))
      .sort((a, b) => b.length - a.length)[0]
    if (!match) return reply({ detail: 'not mocked' }, 404)
    let result = all[match]
    if (typeof result === 'function') result = await result({ path, body })
    return result && typeof result.json === 'function' ? result : reply(result)
  })
  return calls
}

export const deferred = () => {
  let resolve
  const promise = new Promise((r) => { resolve = r })
  return { promise, resolve }
}
