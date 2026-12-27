import { act, renderHook, waitFor } from '@testing-library/react'
import { useRequest } from './useRequest'
import { ApiError } from './client'
import { deferred } from '../test/helpers'

test('a late answer for an earlier key is never shown', async () => {
  const slow = deferred()
  const { result, rerender } = renderHook(({ k }) => useRequest(() => (k === 'a' ? slow.promise : Promise.resolve('B')), k), { initialProps: { k: 'a' } })
  rerender({ k: 'b' })
  await waitFor(() => expect(result.current.data).toBe('B'))
  await act(async () => slow.resolve('A'))
  expect(result.current.data).toBe('B')
})

test('retries while the catalog loads, then succeeds', async () => {
  const load = vi.fn()
    .mockRejectedValueOnce(new ApiError('The anime catalog is still loading.', 503))
    .mockResolvedValue('ready')
  const { result } = renderHook(() => useRequest(load, 'k', { retryMs: 1 }))
  await waitFor(() => expect(result.current.data).toBe('ready'))
  expect(load).toHaveBeenCalledTimes(2)
})

test('other errors are shown at once and can be retried', async () => {
  const load = vi.fn().mockRejectedValueOnce(new ApiError('nope', 500)).mockResolvedValue('ok')
  const { result } = renderHook(() => useRequest(load, 'k'))
  await waitFor(() => expect(result.current.error.message).toBe('nope'))
  act(() => result.current.retry())
  await waitFor(() => expect(result.current.data).toBe('ok'))
})
