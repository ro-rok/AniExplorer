import { api } from '../../api/client'
import { useRequest } from '../../api/useRequest'
import { Failure, Loading } from '../../components/States'
import { href } from '../../router'
import { useCover } from '../../hooks/useCover'
import Light from '../../motion/Light'
import Angle from './Angle'
import Field from './Field'
import Modes, { blendOf } from './Modes'
import './about.css'

const LIMITS = [
  ['Its quality is unmeasured.', 'The recommendation quality has not been measured. A high similarity is not a promise you will enjoy a title.'],
  ['It stops at its training data.', 'Titles released after the training data are not in the model.'],
  ['It leaves titles out.', 'Only popular, non-adult titles with a known rating are recommended.'],
  ['It repeats itself.', 'Sequels and spin-offs often sit close together and can crowd a list.'],
  ['It does not know the story.', 'The numbers describe viewing patterns, not plot or genre. No genre is used to rank.'],
]

/** How it works, shown with the model's own answers instead of drawings of them. */
export default function About() {
  const popular = useCover(24)
  const { titles } = popular
  const [a] = titles
  const b = titles[4] ?? titles[1]
  const near = useRequest((signal) => api.similar(a.id, 6, { signal }), a ? `about:near:${a.id}` : null)
  const status = useRequest((signal) => api.status({ signal }), a ? 'about:status' : null) // by now the catalog is loaded
  const ring = near.data?.results
  const failed = popular.error ? popular : near
  return (
    <>
      <Light of={a} />
      <header className="how-top">
        <div className="how-top__words">
          <h1>How it works</h1>
          <p>Each anime is a list of 128 numbers learned by a collaborative-filtering model from viewers&rsquo; ratings. Titles that the same people rated in similar ways point in similar directions.</p>
          <p>The similarity on screen is the cosine of the angle between two of those directions. Small angle, high number. A right angle is zero.</p>
        </div>
        {ring && <Angle base={a} near={ring.slice(0, 4)} others={[1, 9, 2, 4].map((i) => titles[i]).filter(Boolean).map((anime) => ({ anime }))} />}
        {!ring && (failed.error ? <Failure error={failed.error} onRetry={failed.retry} /> : <Loading waiting={popular.waiting} label="Asking the model" />)}
      </header>
      {status.data?.catalog?.size > 0 && <Field status={status.data} />}
      {ring && <Modes a={a} b={b} near={ring} />}
      <section className="how-split" aria-labelledby="how-limits">
        <h2 id="how-limits">What it cannot do</h2>
        <ul>{LIMITS.map(([short, long]) => <li key={short} className="reach"><h3>{short}</h3><p>{long}</p></li>)}</ul>
      </section>
      <section className="how-split" aria-labelledby="how-data">
        <h2 id="how-data">Your data</h2>
        <div className="how-data reach">
          <p>There are no accounts. Picks and swipe history stay in this browser. A request sends only the anime ids and settings it needs, and the server does not store them.</p>
          {a && b && <><p>This is all the Fusion example on this page sends:</p><code>{JSON.stringify({ picks: blendOf(a, b) }, null, 1).replace(/\n\s*/g, ' ')}</code></>}
          <a className="strip" href={href('discover')}><span>Start with one title</span><i aria-hidden="true">→</i></a>
        </div>
      </section>
    </>
  )
}
