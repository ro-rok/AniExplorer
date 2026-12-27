import AnimeSearch from '../components/AnimeSearch'
import Poster from '../components/Poster'
import { Empty, Failure, Loading } from '../components/States'
import { metaLine, posterOf, score } from '../components/anime'
import { useFusion } from '../hooks/useFusion'
import { href } from '../router'
import { MAX_PICKS } from '../state/picks'

const TONES = ['#ffb35c', '#7fc8ff', '#ff8f8a', '#b7e07a', '#d3a8ff']

function Parts({ parts, blend }) {
  const scale = parts.reduce((sum, p) => sum + Math.abs(p.contribution), 0) || 1
  const tone = (id) => TONES[blend.indexOf(id)]
  return (
    <div className="parts">
      <div className="parts__stack" aria-hidden="true">
        {parts.map((p) => <i key={p.anime_id} className={p.contribution < 0 ? 'negative' : ''} style={{ width: `${(Math.abs(p.contribution) / scale) * 100}%`, background: tone(p.anime_id) }} />)}
      </div>
      <ul aria-label="Contribution of each pick">
        {parts.map((p) => (
          <li key={p.anime_id}><i style={{ background: tone(p.anime_id) }} aria-hidden="true" /><span>{blend.names[p.anime_id]}</span><b>{p.contribution < 0 ? '' : '+'}{score(p.contribution)}</b></li>
        ))}
      </ul>
    </div>
  )
}

/** `Start` fills the page before there is a blend, `Light` stands behind it. Both are optional. */
export default function Fusion({ Start, Light }) {
  const blend = useFusion()
  const { picks, results } = blend
  const [first, ...rest] = results ?? []
  return (
    <>
      {Light && <Light of={picks.map((p) => p.anime)} shares={blend.shares} />}
      <header className="title-card">
        <div><h1>Anime Fusion</h1><p>Blend two to five favourites. Each frame is as wide as that title&rsquo;s share of the blend.</p></div>
        <AnimeSearch
          label={`Add anime (${picks.length} of ${MAX_PICKS})`} exclude={picks.map((p) => p.anime.id)} disabled={picks.length >= MAX_PICKS}
          disabledHint="Remove one to add another" onSelect={blend.add}
        />
      </header>

      {picks.length > 0 && (
        <section className="composite" aria-label="Your picks">
          <ul className="composite__frames">
            {picks.map((p, i) => (
              <li key={p.anime.id} style={{ flexGrow: Math.max(0.04, blend.shares[i]), '--tone': TONES[i] }}>
                <img src={posterOf(p.anime, true)} alt="" />
                <div className="composite__share">{Math.round(blend.shares[i] * 100)}<small>%</small></div>
              </li>
            ))}
          </ul>
          <ul className="composite__controls">
            {picks.map((p, i) => (
              <li key={p.anime.id} style={{ '--tone': TONES[i], '--fill': `${p.weight}%` }}>
                <p>{p.anime.title}</p>
                <input
                  type="range" min="0" max="100" value={p.weight} aria-label={`Weight for ${p.anime.title}`}
                  aria-valuetext={`${Math.round(blend.shares[i] * 100)}% of the blend`} onChange={(e) => blend.setWeight(p.anime.id, Number(e.target.value))}
                />
                <button type="button" className="textlink" onClick={() => blend.remove(p.anime.id)}>Remove<span className="sr-only"> {p.anime.title}</span></button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn" onClick={blend.clear}>Clear all</button>
        </section>
      )}

      <section aria-label="Blended recommendations" aria-live="polite" className="blend-results">
        {blend.needsPicks && <Empty title="Add at least two anime.">The ranking is the weighted average of their similarity to every candidate.</Empty>}
        {Start && blend.needsPicks && <Start picks={picks} add={blend.add} />}
        {blend.allZero && <Empty title="Every weight is zero.">Raise at least one slider.</Empty>}
        {blend.loading && <Loading waiting={blend.waiting} label="Blending" />}
        {blend.error && <Failure error={blend.error} onRetry={blend.retry} />}
        {first && (
          <>
            <article className="feature">
              <a href={href('discover', first.anime_id)} tabIndex={-1} aria-hidden="true"><Poster anime={first.anime} large /></a>
              <div>
                <p className="kicker">Closest to the blend</p>
                <h2><a href={href('discover', first.anime_id)}>{first.anime.title}</a></h2>
                <p className="meta">{metaLine(first.anime)}</p>
                {first.anime.synopsis && <p className="feature__synopsis">{first.anime.synopsis}</p>}
                <p className="feature__score"><b>{score(first.score)}</b> weighted average similarity</p>
                <Parts parts={first.contributions} blend={blend} />
              </div>
            </article>
            <ol className="blend-grid" start={2}>
              {rest.map((r, i) => (
                <li key={r.anime_id}>
                  <a href={href('discover', r.anime_id)} tabIndex={-1} aria-hidden="true"><Poster anime={r.anime} large /></a>
                  <div>
                    <h3><span aria-hidden="true">{i + 2}</span> <a href={href('discover', r.anime_id)}>{r.anime.title}</a></h3>
                    <p className="meta">{metaLine(r.anime)}</p>
                    <p className="feature__score"><b>{score(r.score)}</b> combined</p>
                    <Parts parts={r.contributions} blend={blend} />
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </>
  )
}
