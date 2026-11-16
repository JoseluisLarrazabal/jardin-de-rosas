import { useEffect, useRef, useState } from 'react'
import type { Poem as PoemData } from '../api'

interface Props {
  poem: PoemData
  /** primera lectura: los versos llegan despacio */
  fresh: boolean
  reduced: boolean
  onClose: () => void
}

/** Hoja del poema: <dialog> modal (foco atrapado, Escape, el resto inerte). Texto real. */
export default function Poem({ poem, fresh, reduced, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    body.current?.focus({ preventScroll: true }) // sin recuadro de foco: no es un control
    return () => d.close()
  }, [])

  const close = () => {
    if (closing) return
    setClosing(true)
    window.setTimeout(onClose, reduced ? 0 : 320)
  }

  // Estrofas: una línea vacía separa.
  const stanzas: string[][] = [[]]
  for (const l of poem.lines) l === '' ? stanzas.push([]) : stanzas[stanzas.length - 1].push(l)
  let n = 0

  return (
    <dialog
      ref={ref}
      className={'sheet' + (closing ? ' out' : '')}
      aria-labelledby={poem.title ? 'poem-title' : undefined}
      aria-label={poem.title ? undefined : 'Poema'}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="sheet-seam" aria-hidden="true" />
      <button type="button" className="close" onClick={close}>
        Cerrar
      </button>
      <div className="sheet-scroll" tabIndex={-1} ref={body}>
        {poem.title && <h2 id="poem-title">{poem.title}</h2>}
        <div className="poem">
          {stanzas
            .filter((s) => s.length)
            .map((s, i) => (
              <p key={i}>
                {s.map((line) => {
                  const k = n++
                  return (
                    <span
                      key={k}
                      className="v"
                      style={{ animationDelay: reduced ? '0s' : `${(fresh ? 0.9 + k * 0.6 : 0.35 + k * 0.18).toFixed(2)}s` }}
                    >
                      {line}
                    </span>
                  )
                })}
              </p>
            ))}
        </div>
      </div>
    </dialog>
  )
}
