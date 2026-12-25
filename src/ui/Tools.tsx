import type { Ref } from 'react'

// Iconos de Tabler (book, music, music-off), con el mismo trazo que el de Compartir.
const Icon = ({ d }: { d: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)
const BOOK = 'M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6v13m9-13v13m9-13v13'
const MUSIC = 'M3 17a3 3 0 1 0 6 0a3 3 0 0 0-6 0m10 0a3 3 0 1 0 6 0a3 3 0 0 0-6 0M9 17V4h10v13M9 8h10'
const MUSIC_OFF = 'M3 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0m11.42-2.55a3 3 0 1 0 4.138 4.119M9 17V9m0-4V4h10v11m-7-7h7M3 3l18 18'

interface Props {
  /** null: aún no hay poemas abiertos, sin libro */
  onBook: (() => void) | null
  bookRef: Ref<HTMLButtonElement>
  music: boolean
  onMusic: () => void
}

/** Los dos botones de papel bajo el título: el libro y la música. */
export default function Tools({ onBook, bookRef, music, onMusic }: Props) {
  return (
    <div className="tools">
      {onBook && (
        <button type="button" className="tool" ref={bookRef} aria-label="Mis poemas" aria-haspopup="dialog" onClick={onBook}>
          <Icon d={BOOK} />
        </button>
      )}
      <button type="button" className="tool music" aria-label="Música" aria-pressed={music} onClick={onMusic}>
        <Icon d={music ? MUSIC : MUSIC_OFF} />
      </button>
    </div>
  )
}
