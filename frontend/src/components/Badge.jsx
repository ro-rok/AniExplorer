/** Person A is always a blue circle and person B always a red square, so shape alone tells them apart. */
export const Badge = ({ who }) => <span className={`badge badge--${who}`} aria-hidden="true">{who.toUpperCase()}</span>
