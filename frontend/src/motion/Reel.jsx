import { posterOf } from '../components/anime'
import { useCover } from '../hooks/useCover'

/** A strip of film that runs by itself. Every frame is a real popular title, and pressing one uses it. */
function Reel({ titles, label, verb, use, reverse, seconds }) {
  if (!titles.length) return null
  const frames = (copy) => titles.map((anime) => (
    <li key={`${copy}${anime.id}`} aria-hidden={copy ? 'true' : undefined}>
      <button type="button" tabIndex={copy ? -1 : undefined} aria-label={verb(anime.title)} onClick={() => use(anime)}>
        <img src={posterOf(anime, true)} alt="" draggable="false" /><span aria-hidden="true">+</span>
      </button>
    </li>
  ))
  return (
    // Tabbing to a frame scrolls the strip to it; leaving puts the strip back.
    <div className={`roll ${reverse ? 'roll--back' : ''}`} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.scrollLeft = 0 }}>
      <ul aria-label={label} style={{ '--seconds': `${seconds}s` }}>{frames(0)}{frames(1)}</ul>
    </div>
  )
}

/** Fusion before there is a blend: two strips, running against each other. */
export function BlendStart({ picks, add }) {
  const { titles } = useCover(24)
  const free = titles.filter((t) => !picks.some((p) => p.anime.id === t.id))
  const half = Math.ceil(free.length / 2)
  if (!free.length) return null
  return (
    <section className="cutting" aria-label="Popular titles to blend">
      <p>{picks.length ? 'One more, and the blend begins.' : 'Or take two from the reel.'}</p>
      {[free.slice(0, half), free.slice(half)].map((list, i) => <Reel key={i} titles={list} label={`Popular titles, strip ${i + 1}`} verb={(t) => `Add ${t}`} use={add} reverse={i === 1} seconds={list.length * 5.5} />)}
    </section>
  )
}

/** One person's side of Watch Together before their first favourite. The two strips run towards each other. */
export function SideStart({ side, name, add }) {
  const { titles } = useCover(24)
  const mine = titles.filter((_, i) => i % 2 === (side === 'first' ? 0 : 1))
  return <Reel titles={mine} label={`Popular titles for ${name}`} verb={(t) => `${name}: add ${t}`} use={add} reverse={side === 'first'} seconds={mine.length * 5} />
}
