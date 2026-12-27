import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AnimeSearch from './AnimeSearch'
import { anime, mockApi, reply } from '../test/helpers'

const results = {
  results: [
    { anime: anime(1, 'Frieren 2'), in_model: false },
    { anime: anime(2, 'Steins;Gate'), in_model: true },
    { anime: anime(3, 'Steins;Gate Movie', { media_type: 'movie' }), in_model: true },
  ],
}

test('waits for three characters, then lists matches and picks with the keyboard', async () => {
  const calls = mockApi({ 'GET /search': results })
  const onSelect = vi.fn()
  render(<AnimeSearch label="Find" onSelect={onSelect} />)
  const box = screen.getByRole('combobox')
  await userEvent.type(box, 'St')
  expect(screen.getByText(/at least 3 characters/)).toBeInTheDocument()
  expect(calls).toHaveLength(0)
  await userEvent.type(box, 'ein')
  expect(await screen.findByRole('option', { name: /Steins;Gate Movie/ })).toBeInTheDocument()
  expect(calls).toHaveLength(1)
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }))
})

test('titles outside the model or already chosen cannot be picked', async () => {
  mockApi({ 'GET /search': results })
  const onSelect = vi.fn()
  render(<AnimeSearch label="Find" onSelect={onSelect} exclude={[2]} />)
  await userEvent.type(screen.getByRole('combobox'), 'steins')
  await userEvent.click(await screen.findByRole('option', { name: /Frieren/ }))
  await userEvent.click(screen.getByRole('option', { name: /Already selected/ }))
  expect(onSelect).not.toHaveBeenCalled()
  expect(screen.getByRole('option', { name: /Frieren/ })).toHaveAttribute('aria-disabled', 'true')
})

test('type filter narrows the results', async () => {
  mockApi({ 'GET /search': results })
  render(<AnimeSearch label="Find" onSelect={() => {}} withTypes />)
  await userEvent.type(screen.getByRole('combobox'), 'steins')
  await screen.findAllByRole('option')
  await userEvent.click(screen.getByRole('button', { name: 'movie' }))
  expect(screen.getAllByRole('option')).toHaveLength(1)
})

test('shows a search failure with retry', async () => {
  mockApi({ 'GET /search': reply({ detail: 'MyAnimeList could not be reached. Try again.' }, 502) })
  render(<AnimeSearch label="Find" onSelect={() => {}} />)
  await userEvent.type(screen.getByRole('combobox'), 'naruto')
  expect(await screen.findByRole('alert')).toHaveTextContent('could not be reached')
})
