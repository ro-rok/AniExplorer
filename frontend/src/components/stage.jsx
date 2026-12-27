import { useRef } from 'react'
import { posterOf } from './anime'
import { useArtwork } from '../hooks/useArtwork'

/** The stage: one title's artwork, out of focus across the room and sharp at one side. */
export function Stage({ anime, sharp = true, className = '', children }) {
  const { hue, chroma } = useArtwork(anime)
  const src = anime ? posterOf(anime, true) : ''
  return (
    <section className={`stage ${className}`} style={{ '--hue': hue, '--chroma': chroma }}>
      <div className="stage__art" aria-hidden="true" key={src}>
        {src && <img className="stage__blur" src={src} alt="" />}
        {src && sharp && <span className="stage__key"><img src={src} alt="" /></span>}
      </div>
      <div className="stage__body">{children}</div>
    </section>
  )
}

/** A horizontal strip that can be scrolled, dragged by touch, or stepped with two buttons. */
export function Rail({ title, note, children, className = '' }) {
  const track = useRef(null)
  const move = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <section className={`rail ${className}`}>
      <div className="rail__head">
        <h2>{title}</h2>
        {note && <p>{note}</p>}
        <div className="rail__steps">
          <button type="button" aria-label={`Back in ${title}`} onClick={() => move(-1)}>←</button>
          <button type="button" aria-label={`Forward in ${title}`} onClick={() => move(1)}>→</button>
        </div>
      </div>
      <ul className="rail__track" ref={track}>{children}</ul>
    </section>
  )
}

export function Meter({ value, label, tone }) {
  return (
    <span className={`meter ${tone ? `meter--${tone}` : ''}`}>
      {label && <span className="meter__label">{label}</span>}
      <span className="meter__track" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></span>
      <span className="meter__value">{value.toFixed(3)}</span>
    </span>
  )
}
