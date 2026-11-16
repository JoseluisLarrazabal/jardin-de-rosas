import { useState } from 'react'
import { installHint } from '../logic'

const KEY = 'jardin-ayuda-instalar'

export function detectInstall() {
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches
  return installHint({
    userAgent: navigator.userAgent,
    standalone,
    maxTouchPoints: navigator.maxTouchPoints,
  })
}

function kind() {
  try {
    if (localStorage.getItem(KEY)) return null
  } catch {
    /* sin almacenamiento: se muestra y punto */
  }
  return detectInstall()
}

/** Icono de Compartir de iOS: cuadro abierto con flecha hacia arriba. */
const Share = () => (
  <svg
    width="18"
    height="22"
    viewBox="0 0 18 22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 14V2M5 6l4-4 4 4M5 9H3.5A1.5 1.5 0 0 0 2 10.5v9A1.5 1.5 0 0 0 3.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 14.5 9H13" />
  </svg>
)

// forced: la puerta de instalación está activa; la nota se muestra siempre, sin cerrar.
export default function InstallHint({ hidden, forced }: { hidden: boolean; forced: boolean }) {
  const [dismissed, setK] = useState(kind)
  const k = forced ? detectInstall() : dismissed
  if (!k || hidden) return null
  const dismiss = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      /* se vuelve a mostrar la próxima vez */
    }
    setK(null)
  }
  return (
    <aside className="install" aria-label="Cómo instalar el jardín">
      {k === 'in-app' ? (
        <p>Ábrelo en Safari para guardarlo en tu pantalla de inicio.</p>
      ) : (
        <ol>
          <li>
            <b>1</b> Toca <Share /> Compartir
          </li>
          <li>
            <b>2</b> Agregar a pantalla de inicio
          </li>
        </ol>
      )}
      {!forced && (
        <button type="button" className="close" onClick={dismiss} aria-label="Cerrar ayuda">
          ×
        </button>
      )}
    </aside>
  )
}
