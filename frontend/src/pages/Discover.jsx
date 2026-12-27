import { useState } from 'react'
import AnimeSearch from '../components/AnimeSearch'
import Poster from '../components/Poster'
import { Empty, Failure, Loading } from '../components/States'
import { englishTitle, genreNames, malUrl, metaLine } from '../components/anime'
import { useDiscover, useFusionAdd } from '../hooks/useDiscover'
import { href, navigate } from '../router'
import { FusionButton } from '../components/actions'
import { Meter, Rail, Stage } from '../components/stage'

const Search = () => <AnimeSearch label="Find an anime" withTypes onSelect={(anime) => navigate('discover', anime.id)} />

function Billboard({ anime, level: Heading = 'h2', children }) {
  return (
    <div className="billboard">
      <Heading className={`billboard__title ${anime.title.length > 34 ? 'is-long' : ''}`}>{anime.title}</Heading>
      <p className="billboard__meta">
        {[englishTitle(anime), metaLine(anime), anime.num_episodes ? `${anime.num_episodes} episodes` : null].filter(Boolean).join('  /  ')}
      </p>
      <p className="billboard__genres">{genreNames(anime).join(', ')}</p>
      {anime.synopsis && <p className="billboard__synopsis">{anime.synopsis}</p>}
      <div className="actions">{children}</div>
    </div>
  )
}

function Home({ fusion }) {
  const { popular } = useDiscover(null)
  const [featured, setFeatured] = useState(0)
  const titles = popular.data?.results ?? []
  const anime = titles[featured] ?? null
  return (
    <Stage anime={anime} className="stage--home">
      <div className="opening">
        <h1>Start with one title.</h1>
        <p>Pick an anime and see its nearest neighbours in a model learned from viewers&rsquo; ratings.</p>
        <Search />
      </div>
      {popular.loading && <Loading waiting={popular.waiting} />}
      {popular.error && <Failure error={popular.error} onRetry={popular.retry} />}
      {anime && (
        <>
          <Billboard anime={anime}>
            <a className="strip" href={href('discover', anime.id)}>
              <Poster anime={anime} /><span>See what is similar</span><i aria-hidden="true">→</i>
            </a>
            <FusionButton anime={anime} fusion={fusion} />
          </Billboard>
          <div className="reel" role="group" aria-label="Popular starting points">
            {titles.map((t, i) => (
              <button key={t.id} type="button" aria-pressed={i === featured} onClick={() => setFeatured(i)}>
                <Poster anime={t} /><span className="sr-only">Feature {t.title}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </Stage>
  )
}

function Lead({ rank, anime, similarity, fusion }) {
  return (
    <li className="lead">
      <a className="lead__art" href={href('discover', anime.id)} tabIndex={-1} aria-hidden="true"><Poster anime={anime} large /></a>
      <div className="lead__body">
        <span className="lead__rank" aria-hidden="true">{rank}</span>
        <h3><a href={href('discover', anime.id)}>{anime.title}</a></h3>
        <p className="meta">{metaLine(anime)}</p>
        {anime.synopsis && <p className="lead__synopsis">{anime.synopsis}</p>}
        <Meter label="Similarity" value={similarity} />
        <div className="actions"><FusionButton anime={anime} fusion={fusion} /><a className="btn" href={href('universe', anime.id)}>Universe</a></div>
      </div>
    </li>
  )
}

export default function Discover({ id }) {
  const fusion = useFusionAdd()
  const { similar } = useDiscover(id)
  if (!id) return <Home fusion={fusion} />
  const { data } = similar
  return (
    <>
      <Stage anime={data?.anime} className="stage--detail">
        <div className="opening opening--compact"><Search /></div>
        {similar.loading && <Loading waiting={similar.waiting} label="Finding neighbours" />}
        {similar.error && <Failure error={similar.error} onRetry={similar.retry} />}
        {data && (
          <Billboard anime={data.anime} level="h1">
            <a className="strip" href={href('universe', data.anime.id)}>
              <Poster anime={data.anime} /><span>Explore its universe</span><i aria-hidden="true">→</i>
            </a>
            <FusionButton anime={data.anime} fusion={fusion} />
            <a className="btn" href={malUrl(data.anime.id)} target="_blank" rel="noopener noreferrer">MyAnimeList</a>
            {fusion.count > 0 && <a className="textlink" href={href('fusion')}>{fusion.count} in Fusion</a>}
          </Billboard>
        )}
      </Stage>
      {data && data.results.length === 0 && <Empty title="No neighbours to show." />}
      {data && data.results.length > 0 && (
        <>
          <section className="leads">
            <div className="rail__head"><h2>Closest in the model</h2><p>Cosine similarity, highest first</p></div>
            <ol>{data.results.slice(0, 3).map((r, i) => <Lead key={r.anime.id} rank={i + 1} {...r} fusion={fusion} />)}</ol>
          </section>
          <Rail title="Also close" note={`Ranks 4 to ${data.results.length}`}>
            {data.results.slice(3).map(({ anime, similarity }) => (
              <li key={anime.id} className="tile">
                <a href={href('discover', anime.id)}><Poster anime={anime} large /><h3>{anime.title}</h3></a>
                <p className="meta">{metaLine(anime)}</p>
                <Meter value={similarity} />
                <FusionButton anime={anime} fusion={fusion} />
              </li>
            ))}
          </Rail>
        </>
      )}
    </>
  )
}
