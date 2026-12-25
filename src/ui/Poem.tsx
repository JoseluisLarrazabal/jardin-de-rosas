import type { Poem as PoemData } from '../api'
import Sheet from './Sheet'

interface Props {
  poem: PoemData
  /** primera lectura: los versos llegan despacio */
  fresh: boolean
  reduced: boolean
  onClose: () => void
}

export default function Poem({ poem, fresh, reduced, onClose }: Props) {
  // Estrofas: una línea vacía separa.
  const stanzas: string[][] = [[]]
  for (const l of poem.lines) l === '' ? stanzas.push([]) : stanzas[stanzas.length - 1].push(l)

  return (
    <Sheet labelledBy={poem.title ? 'poem-title' : undefined} label="Poema" reduced={reduced} onClose={onClose}>
      {() => {
        let n = 0 // aquí dentro: si siguiera contando al volver a dibujar, los versos se borrarían al cerrar
        return (
          <>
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
          </>
        )
      }}
    </Sheet>
  )
}
