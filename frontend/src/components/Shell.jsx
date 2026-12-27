import { SIMILARITY_NOTE, useCoverage } from '../hooks/useCoverage'
import { MODES, href } from '../router'
import { SkipLink } from './actions'

export default function Shell({ page, children }) {
  const coverage = useCoverage(page)
  return (
    <div className="cine">
      <SkipLink />
      <header className="bar-top">
        <a className="wordmark" href={href('discover')}>AniExplorer</a>
        <nav aria-label="Discovery modes">
          {MODES.map((m) => <a key={m.path} href={href(m.path)} aria-current={page === m.path ? 'page' : undefined}>{m.label}</a>)}
        </nav>
      </header>
      <main id="main" tabIndex={-1} className={`screen screen--${page}`}>{children}</main>
      <footer className="credits">
        <p>{coverage}</p>
        <p>{SIMILARITY_NOTE} Titles and images from <a href="https://myanimelist.net" target="_blank" rel="noopener noreferrer">MyAnimeList</a>.</p>
      </footer>
    </div>
  )
}
