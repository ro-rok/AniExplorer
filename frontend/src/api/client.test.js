import { api, ApiError, request } from './client'
import { mockApi, reply } from '../test/helpers'

test('search terms are encoded, not spliced into the URL', async () => {
  const calls = mockApi({ 'GET /search': { results: [] } })
  await api.search('Tiger & Bunny? #1')
  expect(calls[0].path).toBe('/search?q=Tiger+%26+Bunny%3F+%231')
})

test('server messages and validation lists become readable errors', async () => {
  mockApi({
    'GET /anime/1': reply({ detail: 'MyAnimeList took too long to answer. Try again.' }, 502),
    'GET /anime/2': reply({ detail: [{ loc: ['x'], msg: 'bad' }] }, 422),
    'GET /anime/3': reply({ message: 'Too many requests from your IP.' }, 429),
  })
  await expect(api.anime(1)).rejects.toMatchObject({ status: 502, message: /too long/ })
  await expect(api.anime(2)).rejects.toMatchObject({ message: 'The request was not valid.' })
  await expect(api.anime(3)).rejects.toMatchObject({ message: 'Too many requests from your IP.' })
})

test('a network failure and an unreadable body are reported', async () => {
  global.fetch = vi.fn().mockRejectedValue(new TypeError('offline'))
  await expect(api.status()).rejects.toThrow('could not be reached')
  global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => { throw new Error('html') } })
  await expect(api.status()).rejects.toThrow('unreadable')
})

test('a build without an API address says so and calls nothing', async () => {
  global.fetch = vi.fn()
  await expect(request('/status', { base: '' })).rejects.toThrow(ApiError)
  expect(global.fetch).not.toHaveBeenCalled()
})

test('only a loading catalog is marked as worth retrying', () => {
  expect(new ApiError('The anime catalog is still loading.', 503).catalogLoading).toBe(true)
  expect(new ApiError('Anime search is not configured on this server.', 503).catalogLoading).toBe(false)
})
