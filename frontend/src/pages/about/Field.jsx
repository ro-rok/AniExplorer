import { useEffect, useRef } from 'react'
import { count, narrowing, scatter } from './numbers'

const LAYERS = 3 // the lit dots glow in three groups, so only whole layers have to change

function draw(canvas, places, { across, pitch, width, height, radius, colour }) {
  const scale = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const pen = canvas.getContext('2d')
  pen.scale(scale, scale)
  pen.fillStyle = colour
  pen.beginPath()
  for (const place of places) {
    const x = ((place % across) + 0.5) * pitch
    const y = (Math.floor(place / across) + 0.5) * pitch
    pen.moveTo(x + radius, y)
    pen.arc(x, y, radius, 0, 7)
  }
  pen.fill()
}

/** Every title the model knows as one dot, with the ones that can be recommended lit. */
export default function Field({ status }) {
  const box = useRef(null)
  const total = status.model.titles
  const { size } = status.catalog
  useEffect(() => {
    const everything = Array.from({ length: total }, (_, i) => i)
    const lit = scatter(total, size)
    let last = 0
    const paint = () => {
      const { clientWidth: width, clientHeight: room } = box.current
      if (!width || width === last) return
      last = width
      let across = Math.ceil(Math.sqrt((total * width) / room))
      while (Math.ceil(total / across) * (width / across) > room) across += 1
      const pitch = width / across
      const at = { across, pitch, width, height: room }
      const [ground, ...glow] = box.current.querySelectorAll('canvas')
      draw(ground, everything, { ...at, radius: pitch * 0.17, colour: 'rgb(255 255 255 / 0.3)' })
      glow.forEach((canvas, k) => draw(canvas, lit.filter((_, i) => i % LAYERS === k), { ...at, radius: pitch * 0.36, colour: '#fff' }))
    }
    paint()
    const watcher = new ResizeObserver(paint)
    watcher.observe(box.current)
    return () => watcher.disconnect()
  }, [total, size])
  const narrowed = narrowing(status.catalog)
  return (
    <section className="how-field" aria-labelledby="how-field">
      <h2 id="how-field" className="reach"><span>The model knows <b>{count(total)}</b> titles.</span> <span><b>{count(size)}</b> of them can be recommended.</span></h2>
      <div className="how-field__dots reach" ref={box} role="img" aria-label={`${count(total)} dots, ${count(size)} of them lit`}>
        <canvas />{Array.from({ length: LAYERS }, (_, k) => <canvas key={k} className="how-lit" style={{ '--k': k }} />)}
      </div>
      <div className="how-field__notes reach">
        <p>Each dot is one title. The lit ones can be recommended. Where a dot stands means nothing.</p>
        {narrowed && <p>The server starts from the {count(narrowed.from)} most popular titles on MyAnimeList. {narrowed.out.map(([n, why]) => `${count(n)} ${why}`).join(' and ')}. That leaves {count(size)}.</p>}
      </div>
    </section>
  )
}
