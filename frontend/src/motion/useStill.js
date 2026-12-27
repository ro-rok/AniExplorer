// What both moving home pages share: the maths, the "less motion" setting, and handing back control.
import { useEffect, useState } from 'react'

export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v))
export const mix = (a, b, t) => a + (b - a) * t

const media = (query) => window.matchMedia?.(query)

/** True when the visitor asked their system for less motion: the page is then laid out still. */
export function useStill() {
  const [still, setStill] = useState(() => !!media('(prefers-reduced-motion: reduce)')?.matches)
  useEffect(() => {
    const list = media('(prefers-reduced-motion: reduce)')
    const update = () => setStill(list.matches)
    list?.addEventListener('change', update)
    return () => list?.removeEventListener('change', update)
  }, [])
  return still
}

/** Automatic playback, stopped by any sign of the visitor taking over. The button itself is marked data-play. */
export function usePlaying() {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return undefined
    const stop = (e) => { if (e.type === 'wheel' || !e.target.closest?.('[data-play]')) setPlaying(false) }
    const signs = ['wheel', 'touchstart', 'keydown', 'pointerdown']
    signs.forEach((name) => window.addEventListener(name, stop, { passive: true }))
    return () => signs.forEach((name) => window.removeEventListener(name, stop))
  }, [playing])
  return [playing, setPlaying]
}

/** Scrolls on by `px`, and says whether the end of the page is reached. */
export function scrollOn(px) {
  window.scrollTo({ top: window.scrollY + Math.max(1, px), behavior: 'instant' })
  return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
}
