import { describe, expect, it } from 'vitest'
import { advance, localDay, parseState, view, type State } from './progress'

const fresh: State = { opened: 0, lastDay: null }
const poems = ['a', 'b', 'c']

describe('advance', () => {
  it('abre solo uno el mismo día', () => {
    const once = advance(fresh, '2026-11-20', 3)
    expect(once).toEqual({ opened: 1, lastDay: '2026-11-20' })
    expect(advance(once, '2026-11-20', 3)).toEqual(once)
  })
  it('abre otro al día siguiente', () => {
    expect(advance({ opened: 1, lastDay: '2026-11-20' }, '2026-11-21', 3).opened).toBe(2)
  })
  it('un salto de varios días abre solo uno', () => {
    expect(advance({ opened: 1, lastDay: '2026-11-20' }, '2026-12-25', 3).opened).toBe(2)
  })
  it('reloj atrasado: no abre', () => {
    const s = { opened: 1, lastDay: '2026-11-20' }
    expect(advance(s, '2026-11-19', 3)).toBe(s)
    expect(view(s, '2026-11-19', 3, poems).canOpen).toBe(false)
  })
  it('tras el último no abre más', () => {
    const last = { opened: 3, lastDay: '2026-11-22' }
    expect(advance(last, '2026-11-30', 3)).toEqual(last)
    expect(view(last, '2026-11-30', 3, poems).more).toBe(false)
  })
})

describe('view', () => {
  it('con todos menos uno abiertos, more sigue true', () => {
    expect(view({ opened: 2, lastDay: '2026-11-21' }, '2026-11-21', 3, poems).more).toBe(true)
  })
  it('solo expone abiertos y ningún total', () => {
    const v = view({ opened: 1, lastDay: '2026-11-20' }, '2026-11-21', 3, poems)
    expect(v).toEqual({ poems: ['a'], canOpen: true, more: true })
    expect(Object.keys(v).sort()).toEqual(['canOpen', 'more', 'poems'])
  })
})

describe('localDay', () => {
  it('usa la fecha local, con ceros', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(localDay(new Date(2026, 10, 20, 0, 0))).toBe('2026-11-20')
  })
})

describe('parseState', () => {
  it('lee un estado válido', () => {
    expect(parseState('{"opened":2,"lastDay":"2026-11-20"}', 3)).toEqual({ opened: 2, lastDay: '2026-11-20' })
    expect(parseState('{"opened":0,"lastDay":null}', 3)).toEqual(fresh)
  })
  it('opened mayor que el total se acota, conservando lastDay', () => {
    expect(parseState('{"opened":9,"lastDay":"2026-11-20"}', 3)).toEqual({ opened: 3, lastDay: '2026-11-20' })
  })
  it.each([
    null,
    '',
    '{no json',
    'null',
    '7',
    '{}',
    '{"opened":"2","lastDay":null}',
    '{"opened":-1,"lastDay":null}',
    '{"opened":1.5,"lastDay":null}',
    '{"opened":1,"lastDay":5}',
    '{"opened":1,"lastDay":"ayer"}',
  ])('inválido %j: estado inicial', (raw) => {
    expect(parseState(raw, 3)).toEqual(fresh)
  })
})
