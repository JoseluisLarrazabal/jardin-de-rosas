import { useState } from 'react'
import { needsInstallHint } from '../logic'

const KEY = 'jardin-ayuda-instalar'

function shouldShow() {
  try {
    if (localStorage.getItem(KEY)) return false
  } catch {
    /* sin almacenamiento: se muestra y punto */
  }
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches
  return needsInstallHint({ userAgent: navigator.userAgent, standalone, maxTouchPoints: navigator.maxTouchPoints })
}

/** Icono de Compartir de iOS: cuadro abierto con flecha hacia arriba. */
const Share = () => (
  <svg width="18" height="22" viewBox="0 0 18 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 14V2M5 6l4-4 4 4M5 9H3.5A1.5 1.5 0 0 0 2 10.5v9A1.5 1.5 0 0 0 3.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 14.5 9H13" />
  </svg>
)

export default function InstallHint() {
  const [show, setShow] = useState(shouldShow)
  if (!show) return null
  const dismiss = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      /* se vuelve a mostrar la próxima vez */
    }
    setShow(false)
  }
  return (
    <aside className="install" aria-label="Cómo instalar el jardín">
      <ol>
        <li>
          <b>1</b> Toca <Share /> Compartir
        </li>
        <li>
          <b>2</b> Agregar a pantalla de inicio
        </li>
      </ol>
      <button type="button" className="close" onClick={dismiss} aria-label="Cerrar ayuda">
        ×
      </button>
    </aside>
  )
}
