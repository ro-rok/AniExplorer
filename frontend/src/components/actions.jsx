export function SkipLink() {
  return <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main').focus() }}>Skip to content</a>
}

export function FusionButton({ anime, fusion, className = 'btn' }) {
  const state = fusion.state(anime.id)
  return (
    <button type="button" className={className} disabled={state !== 'open'} onClick={() => fusion.add(anime)}>
      {state === 'added' ? 'In Fusion' : state === 'full' ? 'Fusion full' : 'Add to Fusion'}
      <span className="sr-only">: {anime.title}</span>
    </button>
  )
}

export const japanese = (anime) => anime?.alternative_titles?.ja || ''
