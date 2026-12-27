import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FusionPage from './Fusion'
import { tradeOff } from '../hooks/useTogether'
import TogetherPage from './Together'
import { anime, mockApi, reply } from '../test/helpers'

const store = (name, value) => window.localStorage.setItem(`aniexplorer:v1:${name}`, JSON.stringify(value))
const twoPicks = () => store('fusion', [{ anime: anime(1, 'Alpha'), weight: 50 }, { anime: anime(2, 'Beta'), weight: 50 }])

const fused = ({ body }) => ({
  results: [{
    anime_id: 7, score: 0.3, anime: anime(7, 'Result'),
    contributions: body.picks.map((p, i) => ({ anime_id: p.anime_id, weight: 0.5, similarity: i ? -0.2 : 0.8, contribution: i ? -0.1 : 0.4 })),
  }],
})

test('asks for two picks before doing anything', () => {
  const calls = mockApi({})
  render(<FusionPage />)
  expect(screen.getByText('Add at least two anime.')).toBeInTheDocument()
  expect(calls).toHaveLength(0)
})

test('shows each contribution, including a negative one, and reacts to weights', async () => {
  twoPicks()
  const calls = mockApi({ 'POST /fusion': fused })
  render(<FusionPage />)
  const list = await screen.findByRole('list', { name: 'Contribution of each pick' })
  expect(within(list).getByText('+0.400')).toBeInTheDocument()
  expect(within(list).getByText('−0.100')).toBeInTheDocument()
  for (const slider of screen.getAllByRole('slider')) expect(slider).toHaveAttribute('aria-valuetext', '50% of the blend')
  fireEvent.change(screen.getByRole('slider', { name: 'Weight for Alpha' }), { target: { value: '100' } })
  expect(screen.getByRole('slider', { name: 'Weight for Alpha' })).toHaveAttribute('aria-valuetext', '67% of the blend')
  await waitFor(() => expect(calls.filter((c) => c.path === '/fusion').at(-1).body.picks[0]).toEqual({ anime_id: 1, weight: 100 }))
})

test('all weights at zero sends nothing, and picks can be removed', async () => {
  twoPicks()
  mockApi({ 'POST /fusion': fused })
  render(<FusionPage />)
  for (const slider of screen.getAllByRole('slider')) fireEvent.change(slider, { target: { value: '0' } })
  expect(screen.getByText('Every weight is zero.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /^Remove\s*Alpha$/ }))
  expect(screen.getByText('Add at least two anime.')).toBeInTheDocument()
  expect(JSON.parse(window.localStorage.getItem('aniexplorer:v1:fusion'))).toHaveLength(1)
})

test('shows a failure with retry', async () => {
  twoPicks()
  mockApi({ 'POST /fusion': reply({ detail: 'The anime catalog could not be loaded from MyAnimeList. Try again shortly.' }, 503) })
  render(<FusionPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded')
})

const group = ({ body }) => ({
  strategy: body.strategy, profile_similarity: 0.05, far_apart: true,
  results: [{ anime_id: 7, score: body.strategy === 'minimum' ? 0.2 : 0.45, score_a: 0.7, score_b: 0.2, anime: anime(7, 'Middle ground') }],
})

test('watch together: needs both people, then shows both scores and switches strategy', async () => {
  store('together', { first: [anime(1, 'Alpha')], second: [], strategy: 'average', influence: 50 })
  const calls = mockApi({ 'POST /together': group, 'GET /search': { results: [{ anime: anime(2, 'Beta'), in_model: true }] } })
  render(<TogetherPage />)
  expect(screen.getByText('Both people need at least one favourite.')).toBeInTheDocument()
  await userEvent.type(within(screen.getByRole('region', { name: 'Person B' })).getByRole('combobox'), 'beta')
  await userEvent.click(await screen.findByRole('option', { name: /Beta/ }))
  expect(await screen.findByText('Middle ground', { selector: 'a' })).toBeInTheDocument()
  expect(screen.getByText('0.700')).toBeInTheDocument()
  expect(screen.getByText('0.200')).toBeInTheDocument()
  expect(screen.getByText('Closer to A by 0.500')).toBeInTheDocument()
  expect(screen.getByText(/far apart/)).toBeInTheDocument()

  fireEvent.change(screen.getByRole('slider', { name: 'Influence of person A' }), { target: { value: '80' } })
  await waitFor(() => expect(calls.at(-1).body).toEqual({ first: [1], second: [2], strategy: 'average', influence: 0.8 }))

  await userEvent.click(screen.getByRole('radio', { name: /Protect the lower score/ }))
  expect(await screen.findByText('lower of the two')).toBeInTheDocument()
  expect(calls.at(-1).body).toEqual({ first: [1], second: [2], strategy: 'minimum' })
  expect(screen.queryByRole('slider')).not.toBeInTheDocument()
})

test('trade-off wording', () => {
  expect(tradeOff(0.5, 0.51)).toBe('About equally close to both')
  expect(tradeOff(0.2, 0.6)).toBe('Closer to B by 0.400')
})
