import { useEffect, useState } from 'react'

const known = new Map()

// sRGB to OKLab, enough to read a hue and how colourful it is.
function oklab(r, g, b) {
  const f = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const [R, G, B] = [f(r), f(g), f(b)]
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459945 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  return [1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

/** The strongest hue in a picture, as an OKLCH angle: colourful pixels vote in 24 bins. */
function read(image) {
  const canvas = document.createElement('canvas')
  canvas.width = 24
  canvas.height = 34
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(image, 0, 0, 24, 34)
  const { data } = context.getImageData(0, 0, 24, 34)
  const bins = Array.from({ length: 24 }, () => ({ weight: 0, a: 0, b: 0 }))
  for (let i = 0; i < data.length; i += 4) {
    const [a, b] = oklab(data[i], data[i + 1], data[i + 2])
    const chroma = Math.hypot(a, b)
    if (chroma < 0.03) continue
    const bin = bins[Math.floor(((Math.atan2(b, a) + Math.PI) / (2 * Math.PI)) * 23.999)]
    bin.weight += chroma
    bin.a += a
    bin.b += b
  }
  const best = bins.reduce((x, y) => (y.weight > x.weight ? y : x))
  if (!best.weight) return { hue: 260, chroma: 0.02 }
  return { hue: Math.round(((Math.atan2(best.b, best.a) * 180) / Math.PI + 360) % 360), chroma: 0.13 }
}

/** The hue of a poster, or the fallback until it is known. Only the hue is used, so contrast stays under the design's control. */
export function useArtwork(anime, fallback = { hue: 260, chroma: 0.04 }) {
  const src = anime?.main_picture?.medium ?? null
  const [tone, setTone] = useState(() => known.get(src) ?? fallback)
  useEffect(() => {
    if (!src) return undefined
    if (known.has(src)) {
      setTone(known.get(src))
      return undefined
    }
    let live = true
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        known.set(src, read(image))
        if (live) setTone(known.get(src))
      } catch {
        // The picture may not be read (for example without CORS headers): keep the fallback.
      }
    }
    image.src = `${src}?tone`
    return () => { live = false }
  }, [src])
  return tone
}
