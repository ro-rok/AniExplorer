// The home page is a film you scroll: a turning wall of posters, five titles, one real answer. The other modes are
// pages in the same dark room. Pictures are drawn at about their own size throughout, so nothing is blown up.
import '@fontsource-variable/league-gothic'
import '@fontsource-variable/hanken-grotesk'
import { useEffect } from 'react'
import ErrorBoundary from './components/ErrorBoundary'
import Shell from './components/Shell'
import './styles/base.css'
import './styles/cinema.css'
import './styles/pages.css'
import './styles/final.css'
import './motion/tabs.css'
import Act from './motion/Act'
import Leaving from './motion/Leaving'
import Light from './motion/Light'
import Orbit from './motion/Orbit'
import { BlendStart, SideStart } from './motion/Reel'
import About from './pages/about/About'
import Discover from './pages/Discover'
import Film from './pages/film/Film'
import Fusion from './pages/Fusion'
import Swipe from './pages/Swipe'
import Together from './pages/Together'
import Universe from './pages/Universe'
import { useRoute } from './router'

// Long titles in the graph end on a whole word, so what is read aloud contains what is written.
const wholeWords = (title, n) => (title.length > n ? `${title.slice(0, n).replace(/[\s:;,.-]*\s\S*$/, '')}…` : title)

const PAGES = {
  discover: ({ id }) => (id ? <Discover id={id} /> : <Film />),
  fusion: () => <Act><Fusion Start={BlendStart} Light={Light} /></Act>,
  together: () => <Act><Together Start={SideStart} /></Act>,
  universe: ({ id }) => <Act><Universe id={id} Start={Orbit} Light={Light} cut={wholeWords} sparks /></Act>,
  swipe: () => <Act><Swipe Light={Light} Leaving={Leaving} /></Act>,
  about: () => <Act><About /></Act>,
}

export default function App() {
  const { page, id } = useRoute()
  const Page = PAGES[page]
  // On a phone the navigation scrolls sideways: keep the current mode in view.
  useEffect(() => {
    const link = document.querySelector('nav [aria-current="page"]')
    const bar = link?.closest('nav')
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = link.offsetLeft - (bar.clientWidth - link.offsetWidth) / 2
  }, [page])
  return (
    <Shell page={page}>
      <ErrorBoundary key={page}>
        <Page id={id} />
      </ErrorBoundary>
    </Shell>
  )
}
