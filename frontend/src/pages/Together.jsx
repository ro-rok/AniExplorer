import AnimeSearch from '../components/AnimeSearch'
import Poster from '../components/Poster'
import { Empty, Failure, Loading } from '../components/States'
import { metaLine, score } from '../components/anime'
import { MAX_FAVOURITES, tradeOff, useTogether } from '../hooks/useTogether'
import { href } from '../router'
import { Badge } from '../components/Badge'

const PEOPLE = [{ side: 'first', name: 'Person A', who: 'a' }, { side: 'second', name: 'Person B', who: 'b' }]
const at = (v) => `${Math.max(0, Math.min(1, v)) * 100}%`

/** `Start` takes the place of a person's empty slots. Optional. */
export default function Together({ Start }) {
  const state = useTogether()
  const { data, strategy, influence } = state
  return (
    <>
      <header className="heading heading--page"><h1>Watch Together</h1><p>Two people, one screen. Each adds favourites; choose how to settle the difference.</p></header>
      <div className="players">
        {PEOPLE.map(({ side, name, who }) => (
          <section key={side} className={`player player--${who}`} aria-label={name}>
            <header><Badge who={who} /><h2>{name}</h2><span>{state[side].length} of {MAX_FAVOURITES}</span></header>
            <AnimeSearch label={`${name}: add a favourite`} exclude={state[side].map((a) => a.id)} disabled={state[side].length >= MAX_FAVOURITES} disabledHint="Five is the maximum" onSelect={(anime) => state.add(side, anime)} />
            {Start && state[side].length === 0 && <Start side={side} name={name} exclude={state[side]} add={(anime) => state.add(side, anime)} />}
            {(!Start || state[side].length > 0) && <ul>
              {state[side].map((anime) => <li key={anime.id}><Poster anime={anime} large /><span>{anime.title}</span><button type="button" className="text-link" onClick={() => state.remove(side, anime.id)}>Remove<span className="sr-only"> {anime.title} from {name}</span></button></li>)}
              {Array.from({ length: MAX_FAVOURITES - state[side].length }, (_, i) => <li key={`slot${i}`} className="slot" aria-hidden="true" />)}
            </ul>}
          </section>
        ))}
      </div>
      <fieldset className="tile deal">
        <legend className="sr-only">Ranking strategy</legend>
        <label><input type="radio" name="strategy" checked={strategy === 'average'} onChange={() => state.setStrategy('average')} /><span><strong>Average</strong>Highest combined score. A title one of you is very close to can win even if the other is not.</span></label>
        <label><input type="radio" name="strategy" checked={strategy === 'minimum'} onChange={() => state.setStrategy('minimum')} /><span><strong>Protect the lower score</strong>Ranks by the smaller of the two scores, so nothing wins on one person&rsquo;s taste alone. It cannot promise either of you will like it.</span></label>
        {strategy === 'average' && <div className="tug"><span><Badge who="a" /> {influence}%</span><input type="range" min="0" max="100" value={influence} style={{ '--fill': `${influence}%` }} aria-label="Influence of person A" aria-valuetext={`A ${influence}%, B ${100 - influence}%`} onChange={(e) => state.setInfluence(Number(e.target.value))} /><span>{100 - influence}% <Badge who="b" /></span></div>}
      </fieldset>
      {!state.ready && <Empty title="Both people need at least one favourite.">Titles either of you picked are left out of the results.</Empty>}
      <div aria-live="polite">
        {state.loading && <Loading waiting={state.waiting} label="Matching" />}
        {state.error && <Failure error={state.error} onRetry={state.retry} />}
        {data && (
          <section>
            <header className="heading"><h2>For both of you</h2><p>Profile similarity {score(data.profile_similarity)}. On each line, further right is closer to that person&rsquo;s favourites.</p></header>
            {data.far_apart && <p className="notice">Your tastes are far apart (profile similarity {score(data.profile_similarity)}). Expect every suggestion to be a compromise.</p>}
            <ol className="settled">
              {data.results.map((r, i) => (
                <li key={r.anime_id} className="tile">
                  <b className="settled__rank" aria-hidden="true">{i + 1}</b>
                  <a href={href('discover', r.anime_id)} tabIndex={-1} aria-hidden="true"><Poster anime={r.anime} large /></a>
                  <div className="settled__title"><h3><a href={href('discover', r.anime_id)}>{r.anime.title}</a></h3><p className="meta">{metaLine(r.anime)}</p><p className="meta">{tradeOff(r.score_a, r.score_b)}</p></div>
                  <div className="race">
                    <div className="race__line" aria-hidden="true"><i style={{ left: at(Math.min(r.score_a, r.score_b)), right: `calc(100% - ${at(Math.max(r.score_a, r.score_b))})` }} /><span style={{ left: at(r.score_a) }}><Badge who="a" /></span><span style={{ left: at(r.score_b) }}><Badge who="b" /></span></div>
                    <p><span>A <b>{r.score_a.toFixed(3)}</b></span><span>B <b>{r.score_b.toFixed(3)}</b></span></p>
                  </div>
                  <p className="settled__score"><b>{score(r.score)}</b>{data.strategy === 'average' ? 'weighted average' : 'lower of the two'}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </>
  )
}
