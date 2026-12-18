import { describe, expect, it } from 'vitest'
import md from '../docs/poemas.md?raw'
import { poems } from './poems'

// Misma lectura que el documento: "## N. Título" y, debajo, los versos.
const doc = md
  .split(/^## \d+\. /m)
  .slice(1)
  .map((p) => {
    const [title, ...rest] = p.split('\n')
    return { title, lines: rest.join('\n').trim().split('\n') }
  })

// Poemas ya abiertos: ni se editan, ni se borran, ni se reordenan. Solo se añaden al final.
const OPENED = [
  'La piedra', 'Tus manos', 'Clarita', 'La libreta', 'Cuando bailas', 'Por fuera', 'Cosas pequeñas',
  'Tu voz', 'En las malas', 'Orgullo', 'Tus juegos', 'Lo primero', 'Tus ojos', 'Despacio', 'Mañanas',
  'Lluvia', 'El regreso', 'Tu silencio', 'Regar', 'Quedarme', 'Tan hermosos', 'La niña de mis ojos',
  'Mar adentro', 'Tu risa', 'Abrazo', 'Luna', 'Diciembre', 'El jardín',
]

describe('poemas definitivos', () => {
  it('los 28 primeros mantienen su título y su orden', () => {
    expect(poems.slice(0, 28).map((p) => p.title)).toEqual(OPENED)
  })
  it('son al menos 28, con título y versos limpios', () => {
    expect(poems.length).toBeGreaterThanOrEqual(28)
    for (const p of poems) {
      expect(p.title?.trim()).toBeTruthy()
      for (const l of p.lines) expect(l).toBe(l.trim())
    }
  })
  it('coinciden con docs/poemas.md, en orden', () => {
    expect(poems).toEqual(doc)
  })
})
