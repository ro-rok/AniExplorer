import { cosine, degrees, narrowing, scatter } from './numbers'

test('an angle belongs to its cosine, also below zero and just outside the range', () => {
  expect(degrees(1)).toBe(0)
  expect(degrees(0)).toBeCloseTo(90)
  expect(degrees(-0.1058)).toBeCloseTo(96.07, 1)
  expect(degrees(1.0000001)).toBe(0)
  expect(cosine(-0.1058)).toBe('−0.106')
})

test('scatter gives as many different places as asked, all within the total, and always the same ones', () => {
  const places = scatter(17560, 2081)
  expect(new Set(places).size).toBe(2081)
  expect(Math.max(...places)).toBeLessThan(17560)
  expect(scatter(17560, 2081)).toEqual(places)
})

test('the narrowing is only told when the counts add up', () => {
  const stats = { ranked_entries: 3000, not_in_model: 637, adult: 282, unclassified: 0, incomplete_metadata: 0 }
  expect(narrowing({ size: 2081, stats })).toEqual({ from: 3000, out: [[637, 'are not in the model'], [282, 'are adult titles']] })
  expect(narrowing({ size: 2000, stats })).toBeNull()
  expect(narrowing({ size: 2000 })).toBeNull()
})
