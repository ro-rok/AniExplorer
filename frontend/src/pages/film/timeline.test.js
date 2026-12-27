import { LENGTH, OPEN, REEL, SCENES, readFrame, restOf, uncovered } from './timeline'

test('starts on the opening and ends on the neighbours', () => {
  expect(readFrame(0)).toMatchObject({ open: 0, close: 0, beat: 'open' })
  expect(readFrame(LENGTH - 1)).toMatchObject({ open: 1, close: 1, beat: 'close' })
})

test('every scene is fully uncovered, alone and captioned at its resting point', () => {
  for (let i = 0; i < SCENES; i++) {
    const frame = readFrame(restOf(i))
    expect(frame.beat).toBe(i)
    expect(uncovered(frame.scene, frame.open, i)).toBe(1)
    if (i + 1 < SCENES) expect(uncovered(frame.scene, frame.open, i + 1)).toBe(0)
  }
})

test('beats never run backwards while scrolling down', () => {
  const order = ['open', ...Array.from({ length: SCENES }, (_, i) => i), 'close']
  const seen = []
  for (let y = 0; y <= LENGTH; y += 0.01) {
    const { beat } = readFrame(y)
    if (beat !== 'none' && beat !== seen[seen.length - 1]) seen.push(beat)
  }
  expect(seen).toEqual(order)
  expect(OPEN).toBeLessThan(REEL)
})
