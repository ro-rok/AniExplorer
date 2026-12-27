import { clamp } from '../../motion/useStill'

// The film's timing, in screens of scrolling, and the small maths every scene shares.
export const SCENES = 5
export const OPEN = 1.6 // the wall, and the flight into it
export const SCENE = 0.95 // each featured title
export const CLOSE = 1.4 // the last title and its neighbours
export const REEL = OPEN + SCENES * SCENE
export const LENGTH = REEL + CLOSE + 1
export const SLICES = 5

export const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
export const settle = (t) => 1 - (1 - t) ** 4
/** How far `v` has travelled from `from` to `to`, 0 to 1. */
export const span = (v, from, to) => clamp((v - from) / (to - from))

/** Where the film stands after `y` screens of scrolling. `beat` is what the words on screen belong to. */
export function readFrame(y) {
  const open = clamp(y / OPEN)
  const scene = (y - OPEN) / SCENE
  const close = clamp((y - REEL) / CLOSE)
  let beat = 'none'
  if (open < 0.38) beat = 'open' // the title card is still on screen until 0.4
  else if (close > 0.1) beat = 'close'
  else for (let i = 0; i < SCENES; i++) if (scene > i - (i ? 0.1 : -0.04) && scene < i + 0.7) beat = i
  return { open, scene, close, beat }
}

/** How much of scene `i` the shutter has uncovered. The first one takes over from the wall, so it is simply there. */
export const uncovered = (scene, open, i) => (i === 0 ? (open >= 0.97 ? 1 : 0) : span(scene, i - 0.38, i + 0.04))

/** The scroll position, in screens, where scene `i` is at rest with its words on. */
export const restOf = (i) => OPEN + (i + 0.3) * SCENE
