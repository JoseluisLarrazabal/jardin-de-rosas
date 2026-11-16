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

describe('poemas definitivos', () => {
  it('son 15, con título y versos limpios', () => {
    expect(poems).toHaveLength(15)
    for (const p of poems) {
      expect(p.title?.trim()).toBeTruthy()
      for (const l of p.lines) expect(l).toBe(l.trim())
    }
  })
  it('coinciden con docs/poemas.md, en orden', () => {
    expect(poems).toEqual(doc)
  })
})
