import { useEffect, useRef, useState } from 'react'
import { api } from '../../api/client'
import { useRequest } from '../../api/useRequest'
import { Failure, Loading } from '../../components/States'
import { posterOf } from '../../components/anime'
import { href } from '../../router'
import { cosine } from './numbers'

const RIM = [[50, 13], [86, 30], [86, 74], [50, 88], [14, 74], [14, 30]] // in per cent of the picture

/** True from the moment the element is almost on screen, so an example is asked for only when someone gets there. */
function useNearby() {
  const ref = useRef(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true) }, { rootMargin: '500px' })
    watcher.observe(ref.current)
    return () => watcher.disconnect()
  }, [])
  return [ref, near]
}

const Title = ({ anime, to = 'discover', children, className = '' }) => (
  <a className={`how-title ${className}`} href={href(to, anime.id)}><img src={posterOf(anime, true)} alt="" /><span>{anime.title}</span>{children}</a>
)

function Mode({ path, name, label, words, example, load, children }) {
  const [ref, near] = useNearby()
  const { data, error, loading, waiting, retry } = useRequest(load ?? (() => null), load && near ? `about:${path}` : null)
  return (
    <article className="how-mode reach" ref={ref}>
      <div className="how-mode__words">
        <h3>{name}</h3>
        <p>{words}</p>
        <a className="btn" href={href(path)}>Open {label ?? name}</a>
      </div>
      <figure className={`how-mode__show how-mode__show--${path}`}>
        {error && <Failure error={error} onRetry={retry} />}
        {loading && <Loading waiting={waiting} label="Asking the model" />}
        {(data || !load) && children(data)}
        {(data || !load) && <figcaption>{typeof example === 'function' ? example(data) : example}</figcaption>}
      </figure>
    </article>
  )
}

/** The first cards someone would get after liking one title and skipping what follows. */
async function deal(liked, signal) {
  const cards = []
  while (cards.length < 4) {
    const { card } = await api.discover({ liked: [liked], disliked: [], skipped: cards.map((c) => c.anime_id), seed: 7 }, { signal })
    if (!card) break
    cards.push(card)
  }
  return cards
}

/** The picks of the Fusion example, shown again under "Your data". */
export const blendOf = (a, b) => [{ anime_id: a.id, weight: 50 }, { anime_id: b.id, weight: 50 }]

/** The five modes, each with an answer the model gives right now. */
export default function Modes({ a, b, near }) {
  const together = async (signal) => {
    const ask = (strategy) => api.together({ first: [a.id], second: [b.id], strategy, influence: 0.5, limit: 1 }, { signal })
    return Promise.all(['average', 'minimum'].map(ask))
  }
  return (
    <section className="how-modes" aria-labelledby="how-modes">
      <h2 id="how-modes" className="reach">Five ways to use it</h2>
      <Mode path="discover" name="Similar" words="The nearest titles to one anime." example={`The nearest to ${a.title}, with their similarity.`}>
        {() => <ol className="how-row">{near.slice(0, 5).map((n, i) => <li key={n.anime.id} style={{ '--i': i }}><Title anime={n.anime}><b>{cosine(n.similarity)}</b></Title></li>)}</ol>}
      </Mode>
      <Mode
        path="fusion" name="Fusion" words="A weighted average of the similarity to each pick. The parts shown under a result add up to its score."
        example="Half of each pick, and the title that comes first. Figures are rounded."
        load={(signal) => api.fusion(blendOf(a, b), { signal }).then((d) => d.results[0])}
      >
        {(top) => (
          <div className="how-sum">
            {top.contributions.map((part, i) => {
              const pick = part.anime_id === a.id ? a : b
              return <div key={pick.id} className="how-sum__part" style={{ '--i': i }}><Title anime={pick} /><p>{part.weight.toFixed(2)} × {cosine(part.similarity)}</p></div>
            })}
            <div className="how-sum__part how-sum__part--total" style={{ '--i': 2 }}><Title anime={top.anime} /><p>{cosine(top.score)}</p></div>
          </div>
        )}
      </Mode>
      <Mode
        path="together" name="Together" label="Watch Together"
        words="Each person’s picks become one profile. Results are ranked by a weighted average of the two scores, or by the lower one."
        example={`A likes ${a.title}, B likes ${b.title}. The two rules put different titles first.`} load={together}
      >
        {(answers) => answers.map(({ strategy, results: [top] }) => (
          <div key={strategy} className="how-rule">
            <Title anime={top.anime}><em>{strategy === 'average' ? 'Highest average' : 'Highest lower score'}</em></Title>
            <div className="how-scores">
              <p><i>A</i><span><u style={{ width: `${Math.max(0, top.score_a) * 100}%` }} /></span>{cosine(top.score_a)}</p>
              <p><i>B</i><span><u style={{ width: `${Math.max(0, top.score_b) * 100}%` }} /></span>{cosine(top.score_b)}</p>
            </div>
          </div>
        ))}
      </Mode>
      <Mode path="universe" name="Universe" words="Nearest neighbours as an expandable graph." example="The first ring. Any title in it can be opened next.">
        {() => (
          <div className="how-ring">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{near.map((n, i) => <path key={n.anime.id} d={`M50 50L${RIM[i].join(' ')}`} style={{ '--i': i }} />)}</svg>
            {near.map((n, i) => <span key={n.anime.id} className="how-spark" aria-hidden="true" style={{ '--i': i, '--to-x': `${RIM[i][0] - 50}%`, '--to-y': `${RIM[i][1] - 50}%` }} />)}
            <a href={href('universe', a.id)} aria-label={`${a.title}, the starting title`} style={{ left: '50%', top: '50%' }} className="is-start"><img src={posterOf(a)} alt="" /></a>
            {near.map((n, i) => <a key={n.anime.id} href={href('universe', n.anime.id)} aria-label={`${n.anime.title}, similarity ${cosine(n.similarity)}`} style={{ left: `${RIM[i][0]}%`, top: `${RIM[i][1]}%`, '--i': i }}><img src={posterOf(n.anime)} alt="" /></a>)}
          </div>
        )}
      </Mode>
      <Mode
        path="swipe" name="Swipe"
        words="Likes pull the ranking towards them, passes push it away, and every fourth card looks somewhere new. These settings were chosen by hand and have not been evaluated."
        example={`One like, ${a.title}, then the next four cards with their similarity to it. The liked title counts as the first card.`} load={(signal) => deal(a.id, signal)}
      >
        {(cards) => (
          <ol className="how-row how-row--deal">
            {cards.map((c, i) => <li key={c.anime_id} style={{ '--i': i }} className={c.reason === 'explore' ? 'is-new' : ''}><Title anime={c.anime}><b>{cosine(c.preference_similarity)}</b>{c.reason === 'explore' && <em>Somewhere new</em>}</Title></li>)}
          </ol>
        )}
      </Mode>
    </section>
  )
}
