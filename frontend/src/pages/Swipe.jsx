import Poster from '../components/Poster'
import { Empty, Failure, Loading } from '../components/States'
import { englishTitle, genreNames, malUrl, metaLine } from '../components/anime'
import { useSwipe } from '../hooks/useSwipe'
import { href } from '../router'

const Signal = ({ label, value, tone }) => (
  <div className={`reading reading--${tone}`}>
    <dt>{label}</dt>
    <dd><b className="num">{value === null || value === undefined ? 'none yet' : value.toFixed(3)}</b><span className="gauge" aria-hidden="true"><i style={{ width: `${Math.max(0, value ?? 0) * 100}%` }} /></span></dd>
  </div>
)

/** `Light` stands behind the page and `Leaving` shows the card that was just judged. Both optional. */
export default function Swipe({ Light, Leaving }) {
  const deck = useSwipe()
  const { card, drag, hint, act, count, liked, history } = deck
  return (
    <>
      {Light && <Light of={card?.anime} />}
      <header className="plate-head"><div><h1>Swipe to Discover</h1><p>Like, pass or skip. Your choices re-rank the next card; the model itself does not change.</p></div></header>
      <div className="bay">
        <section className="bay__signal" aria-label="Why this card">
          <h2>Why this card</h2>
          {card && !deck.full && (
            <>
              <p>{deck.reason}</p>
              <dl>
                <Signal label="Similarity to your likes" value={card.preference_similarity} tone="plus" />
                <Signal label="Pulled down by your passes" value={card.dislike_penalty} tone="minus" />
              </dl>
              {deck.remaining !== undefined && <p className="meta"><span className="num">{deck.remaining}</span> titles left to see</p>}
            </>
          )}
        </section>
        <section className="bay__deck" aria-label="Discovery deck">
          {Leaving && <Leaving deck={deck} />}
          {deck.full && <Empty title="This session is full.">Reset to start a new one.</Empty>}
          {deck.loading && <Loading waiting={deck.waiting} label="Dealing the next card" />}
          {deck.error && <><Failure error={deck.error} onRetry={deck.retry} />{deck.error.status === 422 && <p className="meta">Saved history could not be used. Reset to start again.</p>}</>}
          {deck.exhausted && <Empty title="You have seen every title in the catalog.">Reset to start over.</Empty>}
          {!deck.full && card && (
            <>
              <article key={card.anime_id} className={`swipecard ${deck.dragging ? 'is-dragging' : ''} ${hint ? `to-${hint}` : ''}`} data-testid="swipe-card" style={{ transform: `translate(${drag.x}px, ${Math.min(0, drag.y)}px) rotate(${drag.x / 45}deg)` }} {...deck.bind}>
                <Poster anime={card.anime} large />
                {hint && <span className="swipecard__hint" aria-hidden="true">{hint === 'dislike' ? 'Pass' : hint}</span>}
                <div className="swipecard__body">
                  <h2 aria-live="polite">{card.anime.title}</h2>
                  {englishTitle(card.anime) && <p>{englishTitle(card.anime)}</p>}
                  <p className="meta">{metaLine(card.anime)}</p>
                  <p className="meta">{genreNames(card.anime).join(', ')}</p>
                  {card.anime.synopsis && <p className="swipecard__synopsis">{card.anime.synopsis}</p>}
                  <a className="link" href={malUrl(card.anime_id)} target="_blank" rel="noopener noreferrer">MyAnimeList</a>
                </div>
              </article>
              <div className="triggers">
                <button type="button" onClick={() => act('dislike')}>Pass <kbd>←</kbd></button>
                <button type="button" onClick={() => act('skip')}>Skip <kbd>↑</kbd></button>
                <button type="button" className="is-like" onClick={() => act('like')}>Like <kbd>→</kbd></button>
              </div>
              <p className="meta">Pass hides it and pushes similar titles down. Skip only hides it.</p>
            </>
          )}
        </section>
        <aside className="bay__log" aria-label="This session">
          <h2>This session</h2>
          <p className="meta">Saved only in this browser</p>
          <div className="mix" aria-hidden="true">{['like', 'dislike', 'skip'].map((a) => count(a) > 0 && <i key={a} className={`mix--${a}`} style={{ flexGrow: count(a) }} />)}</div>
          <p className="counts"><span><b className="num">{count('like')}</b> liked</span><span><b className="num">{count('dislike')}</b> passed</span><span><b className="num">{count('skip')}</b> skipped</span></p>
          {liked.length === 0 && <p className="meta">Titles you like appear here.</p>}
          <ul>{liked.map((e) => <li key={e.id}><Poster anime={e.anime} /><a href={href('discover', e.id)}>{e.anime.title}</a></li>)}</ul>
          {history.length > 0 && <button type="button" className="btn" onClick={deck.reset}>Clear history</button>}
        </aside>
      </div>
    </>
  )
}
