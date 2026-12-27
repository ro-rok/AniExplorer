import { useEffect, useState } from 'react'
import { posterOf } from './anime'

export default function Poster({ anime, large = false, className = '' }) {
  const src = posterOf(anime, large)
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [src])
  return (
    <span className={`poster ${className}`}>
      {src && !broken ? (
        <img src={src} alt="" loading="lazy" decoding="async" draggable="false" onError={() => setBroken(true)} />
      ) : (
        <span className="poster__missing" aria-hidden="true">No image</span>
      )}
    </span>
  )
}
