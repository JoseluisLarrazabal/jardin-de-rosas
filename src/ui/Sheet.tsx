import { useEffect, useRef, useState, type ReactNode } from 'react'

interface Props {
  className?: string
  label?: string
  labelledBy?: string
  reduced: boolean
  onClose: () => void
  /** encabezado fijo, fuera de lo que se desplaza */
  head?: ReactNode
  /** `close(after)`: cierra con la animación y luego hace `after` en vez de `onClose` */
  children: (close: (after?: () => void) => void) => ReactNode
}

/** Hoja de papel: <dialog> modal (foco atrapado, Escape, el resto inerte) que entra y sale desde abajo. */
export default function Sheet({ className, label, labelledBy, reduced, onClose, head, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    body.current?.focus({ preventScroll: true }) // sin recuadro de foco: no es un control
    return () => d.close()
  }, [])

  const close = (after = onClose) => {
    if (closing) return
    setClosing(true)
    window.setTimeout(after, reduced ? 0 : 320)
  }

  return (
    <dialog
      ref={ref}
      className={['sheet', className, closing && 'out'].filter(Boolean).join(' ')}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="sheet-seam" aria-hidden="true" />
      <button type="button" className="close" onClick={() => close()}>
        Cerrar
      </button>
      {head}
      <div className="sheet-scroll" tabIndex={-1} ref={body}>
        {children(close)}
      </div>
    </dialog>
  )
}
