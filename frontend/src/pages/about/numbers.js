/** A cosine as the other pages write it, with a real minus sign. */
export const cosine = (v) => v.toFixed(3).replace('-', '−')

/** The angle that belongs to a cosine. */
export const degrees = (v) => (Math.acos(Math.min(1, Math.max(-1, v))) * 180) / Math.PI

export const count = (n) => n.toLocaleString('en-US')

/** `take` different numbers below `total`, spread by chance but the same every time. */
export function scatter(total, take) {
  const all = Uint32Array.from({ length: total }, (_, i) => i)
  let seed = 7
  const random = () => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  for (let i = 0; i < take; i++) {
    const j = i + Math.floor(random() * (total - i))
    const kept = all[i]
    all[i] = all[j]
    all[j] = kept
  }
  return all.slice(0, take)
}

/** How the catalog was narrowed down, only when the server's own counts explain its size completely. */
export function narrowing({ size, stats }) {
  if (!stats) return null
  const out = [
    [stats.not_in_model, 'are not in the model'], [stats.adult, 'are adult titles'],
    [stats.unclassified, 'have no rating class'], [stats.incomplete_metadata, 'lack details'],
  ].filter(([n]) => n > 0)
  return stats.ranked_entries - out.reduce((sum, [n]) => sum + n, 0) === size ? { from: stats.ranked_entries, out } : null
}
