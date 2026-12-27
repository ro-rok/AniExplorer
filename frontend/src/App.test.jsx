import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { parseHash } from './router'
import { anime, mockApi, reply } from './test/helpers'

const go = async (hash) => {
  await act(async () => {
    window.location.hash = hash
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
}

test('routes and ignores anything unexpected in the address', () => {
  expect(parseHash('#/universe/42')).toEqual({ page: 'universe', id: 42 })
  expect(parseHash('#/nope/1')).toEqual({ page: 'discover', id: null })
  expect(parseHash('#/discover/<script>')).toEqual({ page: 'discover', id: null })
})

test('navigates between all five modes and marks the current one', async () => {
  mockApi({ 'GET /popular': { results: [anime(1, 'Popular One')] } })
  render(<App />)
  expect(await screen.findByRole('link', { name: 'Popular One' })).toHaveAttribute('href', '#/discover/1')
  expect(await screen.findByText(/2,082 popular, non-adult titles, out of 17,560/)).toBeInTheDocument()
  const nav = within(screen.getByRole('navigation', { name: 'Discovery modes' }))
  for (const [hash, heading] of [['#/fusion', 'Anime Fusion'], ['#/together', 'Watch Together'], ['#/universe', 'Anime Universe'], ['#/about', 'How it works']]) {
    await go(hash)
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  }
  await go('#/fusion')
  expect(nav.getByRole('link', { name: 'Fusion' })).toHaveAttribute('aria-current', 'page')
})

test('single title: details, similarity not percentages, and add to Fusion', async () => {
  mockApi({
    'GET /similar/9': { anime: anime(9, 'Steins;Gate', { synopsis: 'Time.' }), results: [{ anime: anime(2, 'Neighbour'), similarity: 0.7999 }] },
  })
  window.location.hash = '#/discover/9'
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'Steins;Gate' })).toBeInTheDocument()
  expect(screen.getByText('0.800')).toBeInTheDocument()
  expect(document.body.textContent).not.toMatch(/\d(\.\d)?% match|accuracy/i)
  expect(screen.getByRole('link', { name: 'Explore its universe' })).toHaveAttribute('href', '#/universe/9')
  // Each button names its title for screen readers, so the one for this title is unambiguous.
  await userEvent.click(screen.getByRole('button', { name: /^Add to Fusion\s*: Steins;Gate$/ }))
  expect(screen.getByRole('button', { name: /^In Fusion\s*: Steins;Gate$/ })).toBeDisabled()
  expect(JSON.parse(window.localStorage.getItem('aniexplorer:v1:fusion'))[0].anime.id).toBe(9)
})

test('single title: a server error offers a retry and shows no substitute', async () => {
  mockApi({ 'GET /similar/9': reply({ detail: 'Anime 9 is not in the recommendation model.' }, 404) })
  window.location.hash = '#/discover/9'
  render(<App />)
  expect(await screen.findByRole('alert')).toHaveTextContent('not in the recommendation model')
  expect(screen.queryByText('Closest in the model')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
})

test('the coverage note fills in once a cold catalog has loaded', async () => {
  vi.useFakeTimers()
  let asks = 0
  mockApi({
    'GET /popular': { results: [anime(1)] },
    'GET /status': () => (asks++ ? { catalog: { state: 'ready', size: 2082, model_titles: 17560 } } : { catalog: { state: 'loading', size: 0 } }),
  })
  render(<App />)
  await act(async () => {})
  expect(screen.queryByText(/2,082/)).not.toBeInTheDocument()
  await act(async () => { vi.advanceTimersByTime(3100) })
  expect(screen.getByText(/2,082 popular, non-adult titles/)).toBeInTheDocument()
  vi.useRealTimers()
})
