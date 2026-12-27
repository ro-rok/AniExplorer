import { useCallback, useEffect, useRef, useState } from 'react'
import { clamp, mix, scrollOn, usePlaying } from '../../motion/useStill'
import { LENGTH, SCENES, SLICES, ease, readFrame, restOf, settle, span, uncovered } from './timeline'

const PLAY_SECONDS = 38
const DRIFT = 2.6 // degrees a second

/**
 * Runs the film. The page scrolls natively; this follows the scroll position with a little weight and writes transforms
 * straight to the elements, so React renders only when the words change. Nothing runs while the film is off screen.
 */
export function useFilm(film, { ready, still, paused }) {
  const [beat, setBeat] = useState('open')
  const [playing, setPlaying] = usePlaying()
  const live = useRef({ paused, playing: false, held: false, aim: null })
  live.current.paused = paused
  live.current.playing = playing

  useEffect(() => {
    const root = film.current
    if (!root || !ready || still) return undefined
    const find = (name) => root.querySelector(`[data-film="${name}"]`)
    const [stage, wall, card, reel] = ['stage', 'wall', 'card', 'reel'].map(find)
    const rows = [...wall.children]
    const tiles = rows.map((row) => [...row.children].map((item) => ({ item, img: item.querySelector('img') })))
    const scenes = [...reel.querySelectorAll('.scene')].map((el) => ({ el, slices: [...el.querySelectorAll('.scene__slice')], picture: el.querySelector('.scene__frame') }))
    const backdrops = [...root.querySelectorAll('.backdrop')]
    const near = root.getElementsByClassName('near__item') // live: the neighbours arrive later
    const ways = [...root.querySelectorAll('.way')]
    const ticks = [...root.querySelectorAll('.ticks i')]
    let box = {}
    // Writing a variable makes the browser look at everything below it again, so write only what changed, and close to its use.
    const last = new Map()
    const put = (el, name, value) => {
      const own = last.get(el) ?? last.set(el, {}).get(el)
      if (own[name] === value) return
      own[name] = value
      el.style.setProperty(name, value)
    }
    const room = wall.parentElement
    const lights = root.querySelector('.backdrops')
    // A phone sees three posters of a ring at a time. The others are neither drawn nor, until their turn comes, downloaded.
    const load = (img) => { if (!img.src) img.src = img.dataset.src }
    const measure = () => {
      const style = getComputedStyle(stage)
      const px = (name) => parseFloat(style.getPropertyValue(name))
      const tile = wall.querySelector('.wall3d__tile')
      const frame = reel.querySelector('.scene__frame')
      const count = rows[1].children.length
      const width = tile.offsetWidth
      const gap = px('--gap')
      box = { w: stage.clientWidth, h: stage.clientHeight, eye: px('--eye'), width, high: tile.offsetHeight + gap, step: 360 / count, frame: frame.offsetWidth, phone: stage.clientWidth <= 760 }
      box.radius = (width + gap) / 2 / Math.tan(Math.PI / count)
      stage.style.setProperty('--radius', `${box.radius}px`)
    }
    measure()
    const sizes = new ResizeObserver(measure)
    sizes.observe(stage)

    let y = clamp(-root.getBoundingClientRect().top / box.h, 0, LENGTH)
    let drift = -box.step * 1.5
    let speed = 1
    let began = null
    let before = null
    let request = 0
    let opening = true
    const pointer = { x: 0, y: 0, atX: 0, atY: 0 }
    const shown = (el, on) => { el.style.visibility = on ? 'visible' : 'hidden' }

    const draw = (now) => {
      request = requestAnimationFrame(draw)
      began ??= now
      const dt = Math.min(0.05, (now - (before ?? now)) / 1000)
      before = now
      const state = live.current
      if (state.playing) {
        const { beat: at } = readFrame(y)
        const pace = at === 'none' ? 1.7 : 0.8 // linger on the words, hurry through the cuts
        if (scrollOn((LENGTH * box.h * pace * dt) / PLAY_SECONDS)) setPlaying(false)
      }
      const top = root.getBoundingClientRect().top
      const goal = -top / box.h
      y = Math.abs(goal - y) > 3 ? goal : mix(y, goal, 1 - Math.exp(-dt * (box.phone ? 18 : 9))) // a finger already scrolls smoothly
      pointer.atX = mix(pointer.atX, pointer.x, 1 - Math.exp(-dt * 4))
      pointer.atY = mix(pointer.atY, pointer.y, 1 - Math.exp(-dt * 4))
      const { open, scene, close, beat: words } = readFrame(clamp(y, 0, LENGTH))
      setBeat(words)

      // The wall turns by itself. Hovering, tabbing into it, pausing or scrolling brings it to rest.
      if (open < 1 || opening) {
        opening = open < 1
        const intro = 1 - settle(clamp((now - began) / 2800))
        speed = mix(speed, state.paused || state.held || state.aim !== null ? 0 : 1, 1 - Math.exp(-dt * 5))
        drift -= DRIFT * speed * (1 - open) * dt
        if (state.aim !== null) drift = mix(drift, state.aim + 360 * Math.round((drift - state.aim) / 360), 1 - Math.exp(-dt * 6))
        const fly = ease(span(open, 0.1, 0.92))
        const turn = mix(drift - intro * 46, 360 * Math.round(drift / 360), fly)
        // Fly until the lead picture is exactly as wide as the frame that takes over from it.
        const push = mix(-intro * box.radius * 0.5, box.radius - (box.width * box.eye) / box.frame, fly)
        const tilt = 1 - fly
        const camera = `perspective(${box.eye}px) translateZ(${box.eye + push}px) rotateX(${pointer.atY * -2.4 * tilt}deg)`
        rows.forEach((row, i) => {
          const spin = (i === 1 ? turn : drift * -0.55 * tilt) + pointer.atX * 3.5 * tilt
          row.style.transform = `${camera} translateY(${(i - 1) * box.high * (1 + fly * 0.9)}px) rotateY(${spin}deg)`
          if (i !== 1) row.style.opacity = 1 - span(open, 0.4, 0.82)
          // Posters beside and behind the camera are never seen: leave them out of the drawing.
          tiles[i].forEach(({ item, img }, k) => {
            const angle = ((spin + k * box.step) * Math.PI) / 180
            const depth = box.radius * Math.cos(angle) - push
            const side = depth > 0 ? (Math.abs(box.radius * Math.sin(angle)) * box.eye) / depth : Infinity
            const wide = (box.width * box.eye) / Math.max(1, depth)
            const behind = Math.cos(angle) < 0.42 || side - wide > box.w / 2
            item.classList.toggle('is-behind', behind)
            // Out of the scene altogether, unless it is a link that the Tab key must still be able to reach.
            item.classList.toggle('is-out', behind && (box.phone || i !== 1 || open > 0))
            if (Math.cos(angle) > 0.2 && side - wide * 3 < box.w / 2) load(img)
          })
        })
        put(wall, '--dim', span(open, 0.5, 0.9))
        const away = span(open, 0.02, 0.4)
        card.style.transform = `scale(${1 + away ** 2 * 0.5})`
        card.style.opacity = 1 - away
        shown(card, away < 1)
        put(room, '--shade', 1 - span(open, 0.1, 0.6))
      }
      shown(wall, open < 0.985)

      // The featured titles. One frame, five pictures: a shutter of slices cuts from each to the next.
      const settleIn = ease(span(scene, 0, 0.32))
      const leave = ease(span(close, 0, 0.32))
      const rest = box.phone ? { x: 0, y: -box.h * 0.155, s: 1 } : { x: box.w * 0.17, y: 0, s: 1 }
      const end = box.phone ? { x: -box.w * 0.27, y: -box.h * 0.2, s: 0.52 } : { x: -box.w * 0.335, y: box.h * 0.12, s: 0.64 }
      const at = (key, start) => mix(mix(start, rest[key], settleIn), end[key], leave)
      const lean = Math.sin(clamp(scene, 0, SCENES) * Math.PI * 2) * (box.phone ? 3 : 7) * settleIn * (1 - leave)
      const frame = `translate3d(${at('x', 0)}px, ${at('y', 0)}px, 0) rotateY(${lean + pointer.atX * 6 * settleIn}deg) rotateX(${pointer.atY * -4 * settleIn}deg) scale(${at('s', 1)})`
      scenes.forEach(({ el, slices, picture }, i) => {
        const seen = uncovered(scene, open, i)
        const next = i + 1 < SCENES ? uncovered(scene, open, i + 1) : 0
        const lit = i ? seen : span(scene, -0.3, 0.1)
        const back = backdrops[i]
        shown(back, lit > 0 && next < 1)
        put(back, '--seen', lit)
        put(back, '--gone', clamp(next * 2 + leave * 4))
        put(back, '--slide', clamp(scene - i, -0.5, 1.4))
        shown(el, seen > 0 && next < 1)
        if (seen <= 0 || next >= 1) return
        picture.style.transform = frame
        slices.forEach((slice, k) => {
          const left = (100 / SLICES) * k
          const hidden = (1 - ease(clamp(seen * 1.7 - k * 0.175))) * 100
          slice.style.clipPath = `inset(${k % 2 ? hidden : 0}% ${Math.max(0, 100 - left - 100 / SLICES - 0.15)}% ${k % 2 ? 0 : hidden}% ${left}%)`
        })
      })
      put(lights, '--dusk', leave)
      ticks.forEach((tick, i) => { tick.style.transform = `scaleX(${clamp(scene - i + 0.1)})` })

      for (const [i, item] of [...near].entries()) put(item, '--q', settle(span(close, 0.16 + i * 0.07, 0.52 + i * 0.07)))

      if (y > LENGTH - 2.2) for (const [i, way] of ways.entries()) {
        const r = way.getBoundingClientRect()
        if (r.top < box.h * 1.2 && r.bottom > -box.h * 0.2) put(way, '--roll', `${(i % 2 ? -1 : 1) * clamp((r.top + r.height / 2) / box.h - 0.5, -0.1, 0.7) * (box.phone ? 36 : 24)}vw`)
      }
    }

    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request)
      before = null
      if (entry.isIntersecting) request = requestAnimationFrame(draw)
    })
    watcher.observe(root)
    const move = (e) => {
      if (e.pointerType !== 'mouse') return
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    root.addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(request)
      watcher.disconnect()
      sizes.disconnect()
      root.removeEventListener('pointermove', move)
    }
  }, [film, ready, still, setPlaying])

  const goTo = useCallback((i) => {
    const root = film.current
    const high = root.querySelector('[data-film="stage"]').clientHeight
    window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY + restOf(i) * high, behavior: 'smooth' })
  }, [film])

  return { beat, playing, setPlaying, goTo, live }
}
