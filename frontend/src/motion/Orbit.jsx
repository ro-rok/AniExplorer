import { useRef } from 'react'
import { posterOf } from '../components/anime'
import { href } from '../router'
import { MAX_DEPTH, MAX_NODES, NEIGHBOURS } from '../state/graphModel'
import { useCover } from '../hooks/useCover'

/** A ring too large for the screen: only its upper arc shows, turning like a horizon. */
function Ring({ titles, className, hidden }) {
  const ring = useRef(null)
  const step = 360 / titles.length
  // Someone tabbing through the ring gets each poster at the top of the arc.
  const face = (i) => (e) => {
    const [turn] = ring.current.getAnimations?.() ?? []
    if (!turn || !e.target.matches(':focus-visible')) return
    turn.pause()
    const whole = turn.effect.getTiming().duration
    const back = getComputedStyle(ring.current).animationDirection === 'reverse'
    turn.currentTime = whole * (back ? i * step : 360 - i * step) / 360 % whole
  }
  const go = () => ring.current.getAnimations?.()[0]?.play()
  return (
    <ul ref={ring} className={`orbit__ring ${className}`} aria-hidden={hidden} aria-label={hidden ? undefined : 'Popular starting points'} style={{ '--count': titles.length }} onBlur={go}>
      {titles.map((t, i) => (
        <li key={t.id} style={{ '--angle': `${i * step}deg` }}>
          <a href={href('universe', t.id)} aria-label={t.title} tabIndex={hidden ? -1 : undefined} onFocus={face(i)}><img src={posterOf(t, true)} alt="" draggable="false" /></a>
        </li>
      ))}
    </ul>
  )
}

/** Universe before a title is chosen. */
export default function Orbit() {
  const { titles } = useCover(24)
  return (
    <section className="orbit">
      {titles.length > 0 && <Ring titles={titles} className="orbit__ring--near" />}
      {titles.length > 0 && <Ring titles={[...titles.slice(12), ...titles.slice(0, 4)]} className="orbit__ring--far" hidden="true" />}
      <div className="orbit__words">
        <h2>Choose a title to start the graph.</h2>
        <p>Each expansion adds up to {NEIGHBOURS} neighbours, to at most {MAX_NODES} titles and {MAX_DEPTH} steps. The posters are popular titles, in no order that means anything.</p>
      </div>
    </section>
  )
}
