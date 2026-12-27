import { useArtwork } from '../hooks/useArtwork'

/** Gives its children an accent taken from the artwork: hue only, with lightness fixed for contrast. */
export function Tinted({ anime, as: Tag = 'div', className, children, ...rest }) {
  const { hue, chroma } = useArtwork(anime)
  return <Tag className={className} style={{ '--hue': hue, '--chroma': chroma, '--accent': `oklch(0.45 ${chroma} ${hue})` }} {...rest}>{children}</Tag>
}
