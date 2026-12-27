import { useEffect, useRef, useState } from 'react'
import Poster from '../components/Poster'

/** The card that was just judged, thrown off the table the way it was judged, starting from where the finger let go. */
export default function Leaving({ deck }) {
  const { history, drag, card } = deck
  const shown = useRef(null) // the card on the table, kept for the moment after it is gone
  const hand = useRef(drag)
  const count = useRef(history.length)
  const [thrown, setThrown] = useState(null)
  useEffect(() => {
    const judged = history.at(-1)
    if (history.length > count.current && shown.current?.id === judged.id) setThrown({ anime: shown.current, action: judged.action, from: hand.current })
    count.current = history.length
    hand.current = drag
    if (card) shown.current = card.anime
  }, [history, drag, card])
  if (!thrown) return null
  const { anime, action, from } = thrown
  return (
    <div
      key={anime.id} className={`swipecard thrown thrown--${action}`} aria-hidden="true" onAnimationEnd={() => setThrown(null)}
      style={{ '--x': `${from.x}px`, '--y': `${Math.min(0, from.y)}px`, '--r': `${from.x / 45}deg` }}
    >
      <Poster anime={anime} large />
      <span className="swipecard__hint">{action === 'dislike' ? 'Pass' : action}</span>
      <div className="swipecard__body"><p className="thrown__title">{anime.title}</p></div>
    </div>
  )
}
