import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import { useRequest } from '../../api/useRequest'
import { Failure } from '../../components/States'
import { posterOf } from '../../components/anime'
import { useStill } from '../../motion/useStill'
import { cosine, degrees } from './numbers'

/** The cosine between two titles, as the server gives it: each stands alone as one person's profile in Watch Together. */
const between = (a, b) => (signal) => api.together({ first: [a], second: [b], strategy: 'average', influence: 0.5, limit: 1 }, { signal }).then((d) => d.profile_similarity)

const alternate = (a, b) => a.flatMap((x, i) => (b[i] ? [x, b[i]] : [x]))

function Choice({ title, list, wanted, timer, onPick, onDone }) {
  return (
    <div className="how-choice" role="group" aria-label={title}>
      <p>{title}</p>
      <ul>
        {list.map(({ anime }) => (
          <li key={anime.id}>
            <button type="button" aria-pressed={wanted === anime.id} aria-label={anime.title} onClick={() => onPick(anime.id)}><img src={posterOf(anime)} alt="" /></button>
            {timer && wanted === anime.id && <i className="how-timer" onAnimationEnd={onDone} />}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Two titles as two directions, with the true angle between them. It goes through the choices by itself until one is pressed. */
export default function Angle({ base, near, others }) {
  const still = useStill()
  const [auto, setAuto] = useState(true)
  const [known, setKnown] = useState(() => new Map(near.map((n) => [n.anime.id, n.similarity])))
  const [wanted, setWanted] = useState(near[0].anime.id)
  const [shown, setShown] = useState(near[0].anime.id)
  const missing = known.has(wanted) ? null : wanted
  const { data, error, retry } = useRequest(between(base.id, missing), missing && `pair:${base.id}:${missing}`)
  useEffect(() => {
    if (missing && data !== null) setKnown((old) => new Map(old).set(missing, data))
  }, [missing, data])
  // The old pair stays until the new angle is known: nothing is drawn that the model did not say.
  useEffect(() => { if (known.has(wanted)) setShown(wanted) }, [known, wanted])

  const all = alternate(near, others)
  const other = all.find((x) => x.anime.id === shown).anime
  const value = known.get(shown)
  const angle = degrees(value)
  const next = () => setWanted(all[(all.findIndex((x) => x.anime.id === wanted) + 1) % all.length].anime.id)
  const choice = { wanted, timer: auto && !still && shown === wanted, onPick: (id) => { setAuto(false); setWanted(id) }, onDone: next }
  return (
    <div className="how-angle">
      <div className="how-choices">
        <Choice title="Its nearest titles" list={near} {...choice} />
        <Choice title="Other popular titles" list={others} {...choice} />
      </div>
      <figure className="how-dial" style={{ '--turn-by': `${-angle}deg`, '--arc': angle }}>
        <svg viewBox="-100 -100 200 200" aria-hidden="true"><circle className="how-ticks" r="94" pathLength="360" /><circle className="how-arc" r="98.5" pathLength="360" /></svg>
        <span className="how-ray" aria-hidden="true" /><span className="how-ray how-ray--other" aria-hidden="true" />
        <span className="how-end"><img src={posterOf(base, true)} alt="" /></span>
        <span className="how-end how-end--other"><span key={other.id}><img src={posterOf(other, true)} alt="" /></span></span>
        <b className="how-degrees" aria-hidden="true"><span>{angle.toFixed(1)}°</span></b>
      </figure>
      <p className="how-reading" aria-live={auto ? 'off' : 'polite'}>
        <span className="how-reading__pair">{base.title} and {other.title}</span>
        <b key={other.id}>{cosine(value)}</b>
        <span>is the cosine of {angle.toFixed(1)}°. That is the similarity you see across the site.</span>
      </p>
      {error && <Failure error={error} onRetry={retry} />}
    </div>
  )
}
