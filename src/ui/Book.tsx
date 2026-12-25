import { useEffect, useRef } from 'react'
import Sheet from './Sheet'

interface Props {
  /** títulos de los poemas abiertos, en orden; nunca los que faltan ni cuántos son */
  titles: string[]
  reduced: boolean
  onPick: (i: number) => void
  onClose: () => void
}

/** El libro: los poemas ya abiertos, para releer. */
export default function Book({ titles, reduced, onPick, onClose }: Props) {
  const list = useRef<HTMLUListElement>(null)
  // se abre en el más reciente
  useEffect(() => {
    const scroller = list.current!.parentElement!
    scroller.scrollTop = scroller.scrollHeight
  }, [])
  return (
    <Sheet className="book" labelledBy="book-title" reduced={reduced} onClose={onClose} head={<h2 id="book-title">Mis poemas</h2>}>
      {(close) => (
        <ul ref={list}>
          {titles.map((t, i) => (
            <li key={i}>
              <button type="button" onClick={() => close(() => onPick(i))}>
                {t}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
