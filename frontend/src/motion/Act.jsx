import { useEffect, useRef, useState } from 'react'
import { useStill } from './useStill'

const ENTERING = '.feature, .blend-grid > li, .settled > li, .graphlist > li, .deal, .bay__signal, .bay__log, .reach'
const RANKED = '.feature, .blend-grid > li, .settled > li'
const nameOf = (el) => el.querySelector('a[href]')?.getAttribute('href')

/**
 * Lets results arrive as they are reached, and slides a title from its old rank to its new one when an answer changes.
 * The pages themselves know nothing about it: this watches what they put on screen and marks it.
 */
function useEntrances(ref, still) {
  useEffect(() => {
    const root = ref.current
    if (still) return undefined
    const known = new WeakSet()
    let places = new Map()
    let gone = 0
    const watcher = new IntersectionObserver((entries) => {
      let turn = 0
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) continue
        watcher.unobserve(target)
        if (boundingClientRect.bottom < 0) { // jumped over: simply there
          target.dataset.seen = 'passed'
          continue
        }
        target.style.setProperty('--turn', Math.min(turn++, 6)) // the last of many should not keep anyone waiting
        target.dataset.seen = 'new'
      }
    }, { rootMargin: '100000px 0px -5% 0px' })
    const scan = () => {
      const ranked = [...root.querySelectorAll(RANKED)]
      if (!ranked.length) gone ||= Date.now()
      const fresh = [...root.querySelectorAll(ENTERING)].filter((el) => !known.has(el))
      if (!fresh.length) return
      const box = root.getBoundingClientRect()
      const recent = gone && Date.now() - gone < 4000
      const now = new Map()
      const moves = []
      for (const el of fresh) {
        known.add(el)
        const name = ranked.includes(el) && nameOf(el)
        if (name) {
          const r = el.getBoundingClientRect()
          const at = { x: r.left - box.left, y: r.top - box.top }
          const old = recent && places.get(name)
          now.set(name, at)
          if (old && Math.abs(old.y - at.y) < window.innerHeight) {
            moves.push([el, old.x - at.x, old.y - at.y])
            continue
          }
        }
        watcher.observe(el)
      }
      for (const [el, x, y] of moves) {
        el.dataset.seen = 'moved'
        if (x || y) el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' })
      }
      if (now.size) { places = now; gone = 0 }
    }
    scan()
    const changes = new MutationObserver(scan)
    changes.observe(root, { childList: true, subtree: true })
    return () => { changes.disconnect(); watcher.disconnect() }
  }, [ref, still])
}

let resting = false // remembered from tab to tab

/** One page in motion: the four modes, and How it works. */
export default function Act({ children }) {
  const root = useRef(null)
  const still = useStill()
  const [paused, setPaused] = useState(resting)
  useEntrances(root, still)
  return (
    <div ref={root} className={`act ${still ? '' : 'is-moving'} ${paused ? 'is-resting' : ''}`}>
      {children}
      {!still && <button type="button" className="act__pause" aria-pressed={paused} onClick={() => { resting = !paused; setPaused(resting) }}>{paused ? 'Resume motion' : 'Pause motion'}</button>}
    </div>
  )
}
