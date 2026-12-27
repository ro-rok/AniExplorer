import { useEffect, useState } from 'react'
import { posterOf } from '../components/anime'

/**
 * The light in the room: the pictures of the titles in play, far out of focus, one fading over the other as they change.
 * With `shares`, each picture gets as much of the room as its title has of the blend.
 */
export default function Light({ of, shares }) {
  const list = [of].flat().filter(Boolean)
  const ids = list.map((a) => a.id).join()
  const [layers, setLayers] = useState([])
  useEffect(() => {
    if (ids) setLayers((old) => (old.at(-1)?.ids === ids ? old : [...old.slice(-1), { ids, list }]))
  }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`light ${ids ? '' : 'is-low'}`} aria-hidden="true">
      <div className="light__drift">
        {layers.map((layer) => (
          <div key={layer.ids} className="light__layer">
            {layer.list.map((a, i) => <img key={a.id} src={posterOf(a)} alt="" style={{ flexGrow: Math.max(0.05, (layer.ids === ids && shares?.[i]) || 0.2) }} />)}
          </div>
        ))}
      </div>
    </div>
  )
}
