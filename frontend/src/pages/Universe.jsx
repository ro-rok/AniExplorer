import AnimeSearch from '../components/AnimeSearch'
import Poster from '../components/Poster'
import { Empty, Failure, Loading } from '../components/States'
import { genreNames, malUrl, metaLine, posterOf } from '../components/anime'
import { useUniverse } from '../hooks/useUniverse'
import { href, navigate } from '../router'
import { MAX_DEPTH, MAX_NODES, NEIGHBOURS } from '../state/graphModel'
import { GraphCanvas, GraphList, shorten, useGraphView } from '../components/Graph'
import { Tinted } from '../components/artwork'

const STRETCH = [1.42, 1.08]

const node = ({ id, anime, root, isSelected, open, from, cut }) => {
  const s = isSelected ? 92 : root ? 74 : 56
  const c = s * 0.3
  return (
    <g className="bead" style={{ '--from-x': `${from.x}px`, '--from-y': `${from.y}px` }}>
      <rect className="bead__glass" x={-s / 2 - 6} y={-s / 2 - 6} width={s + 12} height={s + 12} rx={c + 5} />
      <clipPath id={`b${id}`}><rect x={-s / 2} y={-s / 2} width={s} height={s} rx={c} /></clipPath>
      <image href={posterOf(anime)} x={-s / 2} y={-s * 0.62} width={s} height={s * 1.42} preserveAspectRatio="xMidYMid slice" clipPath={`url(#b${id})`} />
      {open && !isSelected && <g transform={`translate(${s / 2 - 1} ${-s / 2 + 1})`} className="bead__more"><circle r="9" /><path d="M-4 0h8M0-4v8" /></g>}
      <text y={s / 2 + 27}>{cut(anime.title, isSelected ? 40 : 22)}</text>
    </g>
  )
}
const edge = ({ from, to, similarity, lit, a, selected }) => {
  const mx = (from.x + to.x) / 2
  const my = (from.y + to.y) / 2
  const bend = { x: mx - (to.y - from.y) * 0.1, y: my + (to.x - from.x) * 0.1 }
  const line = `M${from.x} ${from.y}Q${bend.x} ${bend.y} ${to.x} ${to.y}`
  // The number stands half way. With sparks it moves towards the lower title, because every name hangs below its picture.
  const t = selected === undefined ? 0.5 : 0.5 + 0.1 * Math.max(-1, Math.min(1, (to.y - from.y) / 120))
  const on = (k) => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * bend[k] + t ** 2 * to[k]
  return (
    <g className={`thread ${lit ? 'is-lit' : ''}`}>
      <path d={line} pathLength="1" strokeWidth={1 + Math.max(0, similarity) * 3}><title>similarity {similarity.toFixed(3)}</title></path>
      {lit && selected !== undefined && <path className={`thread__spark ${a === selected ? '' : 'is-inward'}`} d={line} pathLength="1" aria-hidden="true" />}
      {lit && <g transform={`translate(${on('x')} ${on('y')})`}><rect x="-21" y="-12" width="42" height="24" rx="12" /><text y="5">{similarity.toFixed(2)}</text></g>}
    </g>
  )
}

/** `Start` replaces the message shown before a title is chosen, `Light` stands behind the page, `sparks` run along the chosen title's links, and `cut` shortens a long title. All optional. */
export default function Universe({ id, Start, Light, sparks = false, cut = shorten }) {
  const universe = useUniverse(id)
  const { graph, pending, error, reset, node: chosen, allowed, links, path, select, grow } = universe
  const [view, setView] = useGraphView()
  // Where a title comes from: the one it was expanded from, seen from its own place.
  const origin = (n) => {
    const [own, parent] = [universe.positions.get(n.id), universe.positions.get(n.parent)]
    return parent ? { x: (parent.x - own.x) * STRETCH[0], y: (parent.y - own.y) * STRETCH[1] } : { x: 0, y: 0 }
  }
  return (
    <Tinted anime={chosen?.anime}>
      {Light && <Light of={chosen?.anime} />}
      <header className="orrery__head">
        <div><h1>Anime Universe</h1><p>Follow nearest neighbours from one title to the next. Lines are real similarities; the distance between covers means nothing.</p></div>
        <AnimeSearch label="Choose a starting anime" onSelect={(anime) => (anime.id === id ? reset() : navigate('universe', anime.id))} />
      </header>
      {!id && Start && <Start />}
      {!id && !Start && <Empty title="Choose a title to start the graph.">Each expansion adds up to {NEIGHBOURS} neighbours, to at most {MAX_NODES} titles and {MAX_DEPTH} steps.</Empty>}
      {id && !graph && pending && <Loading label="Building the first ring" />}
      {id && !graph && error && <Failure error={error} onRetry={reset} />}
      {graph && (
        <div className={`orrery orrery--${view}`}>
          <div className="orrery__tools glass">
            <p aria-live="polite">{graph.nodes.size} of {MAX_NODES} titles, {graph.edges.size} links</p>
            <div role="group" aria-label="View" className="pair">{['graph', 'list'].map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{v}</button>)}</div>
            <button type="button" className="btn" onClick={reset}>Reset</button>
          </div>
          {(graph.nodes.size >= MAX_NODES || graph.truncated) && <p className="notice">The graph is full ({MAX_NODES} titles). Reset, or start from another title, to keep exploring.</p>}
          {error && <p className="notice" role="alert">{error.message}</p>}
          {view === 'graph' ? <GraphCanvas universe={universe} node={(n) => node({ ...n, from: origin(n), cut })} edge={sparks ? (e) => edge({ ...e, selected: universe.selected }) : edge} stretch={STRETCH} reach={78} inset={{ top: 76, left: 24, right: 24, bottom: 24 }} /> : <div className="glass"><GraphList universe={universe} /></div>}
          {chosen && (
            <aside className="glass inspector" aria-label="Selected title">
              <Poster key={chosen.id} anime={chosen.anime} large />
              <h2>{chosen.anime.title}</h2>
              <p className="meta">{metaLine(chosen.anime)}<br />{genreNames(chosen.anime).slice(0, 5).join(', ')}</p>
              <button type="button" className="btn btn--main" disabled={!allowed.ok || pending !== null} onClick={() => grow(chosen.id)}>{pending === chosen.id ? 'Expanding…' : 'Expand neighbours'}</button>
              {!allowed.ok && <p className="meta">{allowed.reason}</p>}
              <div className="row"><a className="soft-link" href={href('discover', chosen.id)}>Details</a><a className="soft-link" href={malUrl(chosen.id)} target="_blank" rel="noopener noreferrer">MyAnimeList</a></div>
              <h3>How you got here</h3>
              <nav aria-label="Path from the starting title" className="steps">{path.map((n) => <button key={n.id} type="button" aria-current={n.id === chosen.id ? 'true' : undefined} onClick={() => select(n.id)}>{n.anime.title}</button>)}</nav>
              <h3>Links in this graph</h3>
              <ul>{links.map(({ other, similarity }) => <li key={other.id}><button type="button" onClick={() => select(other.id)}><Poster anime={other.anime} /><span>{other.anime.title}</span><b>{similarity.toFixed(3)}</b></button></li>)}</ul>
            </aside>
          )}
        </div>
      )}
    </Tinted>
  )
}
