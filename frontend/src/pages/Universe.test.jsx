import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import UniversePage from './Universe'
import { anime, deferred, mockApi, reply } from '../test/helpers'

const body = (id, ...others) => ({ anime: anime(id, `T${id}`), neighbors: others.map((o) => ({ anime: anime(o, `T${o}`), similarity: 0.6 })) })
// The chosen node is drawn last so it sits on top, so the set of titles is compared, not the drawing order.
const nodes = () => [...document.querySelectorAll('[data-node]')].map((n) => Number(n.dataset.node)).sort((a, b) => a - b)

test('builds a ring and expands without duplicates', async () => {
  mockApi({ 'GET /neighbors/1': body(1, 2, 3), 'GET /neighbors/2': body(2, 1, 3, 4) })
  render(<UniversePage id={1} />)
  expect(await screen.findByText(/3 of 40 titles, 2 links/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'T2, graph node' }))
  await userEvent.click(screen.getByRole('button', { name: 'Expand neighbours' }))
  expect(await screen.findByText(/4 of 40 titles, 4 links/)).toBeInTheDocument()
  expect(nodes()).toEqual([1, 2, 3, 4])
  expect(screen.getByRole('button', { name: 'Expand neighbours' })).toBeDisabled()
  expect(screen.getByText('Already expanded.')).toBeInTheDocument()
})

test('a second click while expanding sends one request', async () => {
  const slow = deferred()
  const calls = mockApi({ 'GET /neighbors/1': body(1, 2), 'GET /neighbors/2': () => slow.promise })
  render(<UniversePage id={1} />)
  await screen.findByText(/2 of 40 titles/)
  const node = screen.getByRole('button', { name: 'T2, graph node' })
  await userEvent.dblClick(node)
  await userEvent.dblClick(node)
  await act(async () => slow.resolve(body(2, 5)))
  expect(calls.filter((c) => c.path.startsWith('/neighbors/2'))).toHaveLength(1)
  expect(nodes()).toEqual([1, 2, 5])
})

test('an answer that arrives after reset is ignored', async () => {
  const slow = deferred()
  mockApi({ 'GET /neighbors/1': body(1, 2), 'GET /neighbors/2': () => slow.promise })
  render(<UniversePage id={1} />)
  await screen.findByText(/2 of 40 titles/)
  await userEvent.dblClick(screen.getByRole('button', { name: 'T2, graph node' }))
  await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
  await screen.findByText(/2 of 40 titles/)
  await act(async () => slow.resolve(body(2, 9)))
  expect(nodes()).toEqual([1, 2])
})

test('works as a list from the keyboard', async () => {
  mockApi({ 'GET /neighbors/1': body(1, 2), 'GET /neighbors/2': body(2, 3) })
  render(<UniversePage id={1} />)
  await screen.findByText(/2 of 40 titles/)
  await userEvent.click(screen.getByRole('button', { name: 'list' }))
  const expandButton = screen.getByRole('button', { name: /^Expand\s*T2$/ })
  expandButton.focus()
  await userEvent.keyboard('{Enter}')
  await waitFor(() => expect(screen.getByRole('button', { name: /^Expand\s*T3$/ })).toBeEnabled())
  expect(screen.getByText('0.600 to T2')).toBeInTheDocument()
  expect(within(screen.getByRole('navigation', { name: 'Path from the starting title' })).getByRole('button', { name: 'T2' })).toBeInTheDocument()
})

test('graph nodes are keyboard operable', async () => {
  mockApi({ 'GET /neighbors/1': body(1, 2), 'GET /neighbors/2': body(2, 3) })
  render(<UniversePage id={1} />)
  await screen.findByText(/2 of 40 titles/)
  screen.getByRole('button', { name: 'T2, graph node' }).focus()
  await userEvent.keyboard('{Enter}')
  expect(screen.getByRole('button', { name: 'T2, graph node' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.keyboard('{Enter}')
  expect(await screen.findByText(/3 of 40 titles/)).toBeInTheDocument()
})

test('a failing start is reported with retry, and a loading catalog is retried', async () => {
  mockApi({ 'GET /neighbors/1': reply({ detail: 'Anime 1 is not in the recommendation model.' }, 404) })
  const first = render(<UniversePage id={1} />)
  expect(await screen.findByRole('alert')).toHaveTextContent('not in the recommendation model')
  first.unmount()
  let tries = 0
  mockApi({ 'GET /neighbors/1': () => (tries++ ? body(1, 2) : reply({ detail: 'The anime catalog is still loading.' }, 503)) })
  vi.useFakeTimers()
  render(<UniversePage id={1} />)
  await act(() => vi.advanceTimersByTimeAsync(3100)) // the hook asks again after three seconds
  expect(screen.getByText(/2 of 40 titles/)).toBeInTheDocument()
  vi.useRealTimers()
})
