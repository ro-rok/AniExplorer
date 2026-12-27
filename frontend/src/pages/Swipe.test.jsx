import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { swipeAction } from '../hooks/useSwipe'
import SwipePage from './Swipe'
import { anime, deferred, mockApi, reply } from '../test/helpers'

/** Deals title n+1 after n actions. */
const dealer = ({ body }) => {
  const id = body.liked.length + body.disliked.length + body.skipped.length + 1
  return { card: { anime_id: id, reason: 'starter', anime: anime(id, `Card ${id}`), closest_liked: null }, exhausted: false, remaining: 50, ignored_ids: 0 }
}
const stored = () => JSON.parse(window.localStorage.getItem('aniexplorer:v1:swipe'))
const card = (n) => screen.findByRole('heading', { name: `Card ${n}` })

test('buttons record like, pass and skip separately', async () => {
  const calls = mockApi({ 'POST /discover': dealer })
  render(<SwipePage />)
  await card(1)
  await userEvent.click(screen.getByRole('button', { name: /^Like/ }))
  await card(2)
  await userEvent.click(screen.getByRole('button', { name: /^Pass/ }))
  await card(3)
  await userEvent.click(screen.getByRole('button', { name: /^Skip/ }))
  await card(4)
  expect(calls.at(-1).body).toMatchObject({ liked: [1], disliked: [2], skipped: [3] })
})

test('arrow keys work, and a repeated key before the next card counts once', async () => {
  const slow = deferred()
  let first = true
  mockApi({ 'POST /discover': (req) => { if (first) { first = false; return dealer(req) } return slow.promise.then(() => dealer(req)) } })
  render(<SwipePage />)
  await card(1)
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  fireEvent.keyDown(window, { key: 'ArrowLeft' })
  await act(async () => slow.resolve())
  await card(2)
  expect(stored().history.map((e) => [e.id, e.action])).toEqual([[1, 'like']])
})

test('dragging far enough acts; a small drag does not', async () => {
  mockApi({ 'POST /discover': dealer })
  render(<SwipePage />)
  await card(1)
  const drag = (dx, dy) => {
    const el = screen.getByTestId('swipe-card')
    fireEvent(el, new MouseEvent('pointerdown', { bubbles: true, clientX: 200, clientY: 200 }))
    fireEvent(el, new MouseEvent('pointermove', { bubbles: true, clientX: 200 + dx, clientY: 200 + dy }))
    fireEvent(el, new MouseEvent('pointerup', { bubbles: true, clientX: 200 + dx, clientY: 200 + dy }))
  }
  drag(40, 0)
  expect(stored().history).toEqual([])
  drag(-200, 10)
  await card(2)
  expect(stored().history).toEqual([{ id: 1, action: 'dislike' }])
})

test('gesture directions', () => {
  expect([swipeAction(200, 0), swipeAction(-200, 0), swipeAction(0, -200), swipeAction(0, 200), swipeAction(50, 0)]).toEqual(['like', 'dislike', 'skip', null, null])
})

test('a reload continues the saved session; clearing starts over', async () => {
  window.localStorage.setItem('aniexplorer:v1:swipe', JSON.stringify({ seed: 11, history: [{ id: 1, action: 'like', anime: anime(1, 'Kept') }] }))
  const calls = mockApi({ 'POST /discover': dealer })
  render(<SwipePage />)
  await card(2)
  expect(calls.find((c) => c.path === '/discover').body).toEqual({ seed: 11, liked: [1], disliked: [], skipped: [] })
  expect(screen.getByRole('link', { name: 'Kept' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Clear history' }))
  await card(1)
  expect(stored().history).toEqual([])
  expect(screen.queryByRole('link', { name: 'Kept' })).not.toBeInTheDocument()
})

test('damaged saved data is discarded', async () => {
  window.localStorage.setItem('aniexplorer:v1:swipe', '{"seed":"x"}')
  mockApi({ 'POST /discover': dealer })
  render(<SwipePage />)
  await card(1)
  expect(Number.isInteger(stored().seed)).toBe(true)
})

test('running out of titles and server errors are stated plainly', async () => {
  mockApi({ 'POST /discover': { card: null, exhausted: true, remaining: 0 } })
  const first = render(<SwipePage />)
  expect(await screen.findByText('You have seen every title in the catalog.')).toBeInTheDocument()
  first.unmount()
  mockApi({ 'POST /discover': reply({ detail: 'History is limited to 500 titles. Reset to continue.' }, 422) })
  render(<SwipePage />)
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('limited to 500'))
  expect(screen.getByText(/Reset to start again/)).toBeInTheDocument()
})
