import { Fragment, useEffect, useRef, useState } from 'react'
import { api } from '../../api/client'
import { useRequest } from '../../api/useRequest'
import AnimeSearch from '../../components/AnimeSearch'
import Poster from '../../components/Poster'
import { Failure, Loading } from '../../components/States'
import { englishTitle, genreNames, metaLine, posterOf } from '../../components/anime'
import { useFusionAdd } from '../../hooks/useDiscover'
import { href, navigate } from '../../router'
import { FusionButton, japanese } from '../../components/actions'
import { useCover } from '../../hooks/useCover'
import { LENGTH, SCENES, SLICES } from './timeline'
import { useStill } from '../../motion/useStill'
import { useFilm } from './useFilm'
import './film.css'

const WAYS = [
  ['fusion', 'Fusion', 'Blend up to five titles and weigh each one.'],
  ['together', 'Watch Together', 'Two people’s favourites, one shortlist, on one screen.'],
  ['universe', 'Universe', 'Walk from title to title through a graph of neighbours.'],
  ['swipe', 'Swipe', 'Like, pass or skip, and the next card follows.'],
]

const Lines = ({ text }) => text.split(' ').map((word, i) => (
  <Fragment key={i}><span className="line" style={{ '--i': i }}><span>{word}</span></span>{' '}</Fragment>
))

/** The sharpest pictures stand next to the lead; the weakest end up behind the visitor. */
const around = (titles) => {
  const ring = Array(titles.length)
  titles.forEach((t, i) => { ring[(i % 2 ? (i + 1) / 2 : titles.length - i / 2) % titles.length] = t })
  return ring
}

function Wall({ titles, live, still }) {
  const whole = around(titles)
  // Laid flat, the row shows its middle; standing as a ring, it faces the lead.
  const ring = still ? [...whole.slice(whole.length / 2), ...whole.slice(0, whole.length / 2)] : whole
  const step = 360 / ring.length
  const turned = (by) => ring.map((_, i) => ring[(i + by) % ring.length])
  const tile = (i) => ({ transform: `rotateY(${i * step}deg) translateZ(calc(var(--radius) * -1))` })
  const pictures = (list) => list.map((t, i) => <li key={t.id} className="wall3d__tile" style={tile(i)}><img {...{ [still ? 'src' : 'data-src']: posterOf(t, true) }} alt="" draggable="false" /></li>)
  return (
    <div className="wall3d__room">
      <div className="wall3d" data-film="wall">
        <ul aria-hidden="true">{pictures(turned(8))}</ul>
        <ul
          aria-label="Popular starting points"
          onPointerOver={(e) => { live.current.held = e.pointerType === 'mouse' }}
          onPointerLeave={() => { live.current.held = false }}
          onBlur={() => { live.current.aim = null }}
        >
          {ring.map((t, i) => (
            <li key={t.id} className={`wall3d__tile ${i ? '' : 'is-lead'}`} style={tile(i)}>
              <a href={href('discover', t.id)} aria-label={t.title} onFocus={(e) => { if (e.target.matches(':focus-visible')) live.current.aim = -i * step }}>
                <img {...{ [still ? 'src' : 'data-src']: posterOf(t, true) }} alt="" draggable="false" />
              </a>
            </li>
          ))}
        </ul>
        <ul aria-hidden="true">{pictures(turned(16))}</ul>
      </div>
    </div>
  )
}

/** What stands behind the picture: its own colours as light, and its Japanese title. */
function Backdrop({ anime }) {
  const ja = japanese(anime)
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="backdrop__light"><img src={posterOf(anime)} alt="" /></div>
      {ja && <p className="backdrop__ja" lang="ja" style={{ '--n': [...ja].length }}>{ja}</p>}
    </div>
  )
}

function Scene({ anime, on, fusion, children }) {
  return (
    <article className={`scene ${on ? 'is-on' : ''}`} aria-label={anime.title}>
      {children}
      <div className="scene__frame" aria-hidden="true">
        {Array.from({ length: SLICES }, (_, k) => <img key={k} className="scene__slice" src={posterOf(anime, true)} alt="" draggable="false" />)}
      </div>
      <div className="scene__words">
        <h2 className={anime.title.length > 26 ? 'is-long' : ''}><Lines text={anime.title} /></h2>
        <div className="scene__facts">
          <p className="billboard__meta">{[englishTitle(anime), metaLine(anime)].filter(Boolean).join('  /  ')}</p>
          <p className="billboard__genres">{genreNames(anime).slice(0, 5).join(', ')}</p>
          <div className="actions">
            <a className="strip" href={href('discover', anime.id)}><Poster anime={anime} /><span>See what is similar</span><i aria-hidden="true">→</i></a>
            <FusionButton anime={anime} fusion={fusion} />
          </div>
        </div>
      </div>
    </article>
  )
}

/** The last featured title, and what the model really answers for it. */
function Neighbours({ anime, on, wanted }) {
  const { data, error, retry } = useRequest((signal) => api.similar(anime.id, 6, { signal }), wanted ? `film:${anime.id}` : null)
  return (
    <section className={`near ${on ? 'is-on' : ''}`} aria-labelledby="near-title">
      <div className="near__words">
        <h2 id="near-title"><Lines text="One title in. Its neighbours out." /></h2>
        <p>The closest titles to {anime.title} in the model, nearest first. The number is cosine similarity.</p>
        <a className="btn" href={href('discover', anime.id)}>See more like it</a>
      </div>
      {error && <Failure error={error} onRetry={retry} />}
      <ol className="near__row">
        {(data?.results ?? []).map(({ anime: a, similarity }, i) => (
          <li key={a.id} className="near__item" style={{ '--i': i }}>
            <a href={href('discover', a.id)}><Poster anime={a} large /><span className="near__title">{a.title}</span></a>
            <b>{similarity.toFixed(3)}</b>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** The home page as one continuous shot: a turning wall of posters, five titles, one real answer, and the way in to each mode. */
export default function Film() {
  const film = useRef(null)
  const fusion = useFusionAdd()
  const popular = useCover(24)
  const still = useStill()
  const [paused, setPaused] = useState(false)
  const ready = popular.titles.length > 0
  const { beat, playing, setPlaying, goTo, live } = useFilm(film, { ready, still, paused })
  // The Japanese titles behind the pictures use a large font in many parts, so its styles load after the first paint.
  useEffect(() => { import('@fontsource/dela-gothic-one/400.css') }, [])
  const scenes = popular.titles.slice(0, SCENES)
  const last = scenes[scenes.length - 1]
  // The search is hidden while the film runs, so it can only take the focus once the opening is back.
  const [returning, setReturning] = useState(false)
  useEffect(() => {
    if (!returning || beat !== 'open') return
    film.current.querySelector('input[type="search"]').focus({ preventScroll: true })
    setReturning(false)
  }, [returning, beat])
  const toSearch = () => {
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' })
    setReturning(true)
  }
  return (
    <div className={`film ${still ? 'is-still' : ''} ${paused ? 'is-paused' : ''} ${ready ? 'is-ready' : ''}`} ref={film}>
      <div className="film__reel" style={{ '--length': LENGTH }}>
        <div className="film__stage" data-film="stage">
          <section className="card" data-film="card">
            <h1><span className="line" style={{ '--i': 0 }}><span>Start with</span></span>{' '}<span className="line" style={{ '--i': 1 }}><span>one title.</span></span></h1>
            <p>Pick an anime and see its nearest neighbours in a model learned from viewers&rsquo; ratings.</p>
            <AnimeSearch label="Find an anime" withTypes onSelect={(a) => navigate('discover', a.id)} />
            {popular.loading && <Loading waiting={popular.waiting} />}
            {popular.error && <Failure error={popular.error} onRetry={popular.retry} />}
          </section>
          {ready && (
            <>
              <Wall titles={popular.titles} live={live} still={still} />
              {!still && <div className="backdrops">{scenes.map((t) => <Backdrop key={t.id} anime={t} />)}</div>}
              <div className="scenes" data-film="reel">
                {scenes.map((t, i) => <Scene key={t.id} anime={t} on={still || beat === i} fusion={fusion}>{still && <Backdrop anime={t} />}</Scene>)}
              </div>
              <Neighbours anime={last} on={still || beat === 'close'} wanted={still || beat === 'close' || beat >= SCENES - 3} />
              {!still && (
                <>
                  <div className={`ticks ${typeof beat === 'number' || beat === 'none' ? 'is-on' : ''}`} role="group" aria-label="Featured titles">
                    {scenes.map((t, i) => <button key={t.id} type="button" aria-current={beat === i ? 'true' : undefined} onClick={() => goTo(i)}><i aria-hidden="true" /><span>{t.title}</span></button>)}
                  </div>
                  <div className="controls">
                    <button type="button" data-play aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? 'Stop' : 'Play the film'}</button>
                    {beat === 'open' && <button type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? 'Resume motion' : 'Pause motion'}</button>}
                  </div>
                </>
              )}
            </>
          )}
          <div className="grain" aria-hidden="true" />
          {!still && <div className="curtain" aria-hidden="true" />}
        </div>
      </div>
      <nav className="ways" aria-label="More ways to explore">
        {WAYS.map(([path, name, about]) => (
          <a key={path} className="way" href={href(path)}><span className="way__name">{name}</span><span className="way__about">{about}</span></a>
        ))}
        <button type="button" className="strip" onClick={toSearch}><span>Back to the search</span><i aria-hidden="true">↑</i></button>
      </nav>
    </div>
  )
}
