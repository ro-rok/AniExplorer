import { useEffect, useId, useState } from 'react'
import { api } from '../api/client'
import { useRequest } from '../api/useRequest'
import Poster from './Poster'
import { metaLine } from './anime'

const MIN = 3
const TYPES = ['all', 'tv', 'movie', 'ova', 'ona', 'special']

export default function AnimeSearch({ onSelect, label, placeholder = 'Search by title', exclude = [], disabled, disabledHint, withTypes }) {
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [type, setType] = useState('all')
  const listId = useId()

  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim().length >= MIN ? text.trim() : ''), 350)
    return () => clearTimeout(timer)
  }, [text])

  const { data, error, loading, retry } = useRequest((signal) => api.search(term, { signal }), term || null)
  const results = (data?.results ?? []).filter((r) => type === 'all' || r.anime.media_type === type)
  const selectable = (r) => r.in_model && !exclude.includes(r.anime.id)
  useEffect(() => setActive(-1), [term, type])

  const choose = (result) => {
    if (!selectable(result)) return
    onSelect(result.anime)
    setText('')
    setTerm('')
    setOpen(false)
  }

  const onKeyDown = (event) => {
    if (event.key === 'Escape') return setOpen(false)
    if (!results.length) return undefined
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (i + step + results.length) % results.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(results[active] ?? results.find(selectable) ?? results[0])
    }
    return undefined
  }

  const show = open && text.trim().length > 0 && !disabled
  return (
    <div className="search" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <label className="eyebrow" htmlFor={`${listId}-input`}>{label}</label>
      <input
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        maxLength={64}
        placeholder={disabled ? disabledHint : placeholder}
        disabled={disabled}
        value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {withTypes && (
        <div className="chips" role="group" aria-label="Filter search by type">
          {TYPES.map((t) => (
            <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => { setType(t); setOpen(true) }}>{t}</button>
          ))}
        </div>
      )}
      {show && (
        <div className="search__panel">
          {text.trim().length < MIN && <p className="search__note">Type at least {MIN} characters.</p>}
          {text.trim().length >= MIN && (loading || term !== text.trim()) && <p className="search__note" role="status">Searching…</p>}
          {error && (
            <p className="search__note" role="alert">
              {error.message} <button type="button" className="linklike" onClick={retry}>Retry</button>
            </p>
          )}
          {data && term === text.trim() && results.length === 0 && <p className="search__note">No matching titles.</p>}
          <ul id={listId} role="listbox" aria-label={`${label} results`}>
            {term === text.trim() && results.map((r, i) => (
              <li
                key={r.anime.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                aria-disabled={!selectable(r)}
                className="search__option"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(r)}
              >
                <Poster anime={r.anime} />
                <span>
                  <strong>{r.anime.title}</strong>
                  <span className="meta">{metaLine(r.anime)}</span>
                  {!r.in_model && <span className="meta warn">Not in the model (newer than its training data)</span>}
                  {r.in_model && exclude.includes(r.anime.id) && <span className="meta warn">Already selected</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
