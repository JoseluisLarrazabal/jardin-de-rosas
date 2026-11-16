import { describe, expect, it } from 'vitest'
import { parseCache, parseReply, view } from './progress'

const poems = ['a', 'b', 'c']

describe('parseReply', () => {
  it('lee [opened, puedeHoy]', () => {
    expect(parseReply([2, 1], 3)).toEqual({ opened: 2, today: true })
    expect(parseReply([0, 0], 3)).toEqual({ opened: 0, today: false })
  })
  it('opened se acota a [0, total]', () => {
    expect(parseReply([9, 1], 3)).toEqual({ opened: 3, today: true })
    expect(parseReply([-4, 0], 3)).toEqual({ opened: 0, today: false })
  })
  it.each([null, undefined, 'x', 7, {}, [], [1], [1, 1, 1], ['1', 1], [1.5, 1], [1, 2], [1, true], [1, '1'], [NaN, 1]])(
    'mal formada %j: null',
    (r) => expect(parseReply(r, 3)).toBeNull(),
  )
})

describe('parseCache', () => {
  it('lee un entero y lo acota', () => {
    expect(parseCache('2', 3)).toBe(2)
    expect(parseCache('9', 3)).toBe(3)
    expect(parseCache('-1', 3)).toBe(0)
  })
  it.each([null, '', ' ', 'abc', '1.5', '{"opened":1}', 'NaN'])('corrupta %j: 0', (raw) => expect(parseCache(raw, 3)).toBe(0))
})

describe('view', () => {
  it('solo expone abiertos y ningún total', () => {
    const v = view(1, true, 3, poems)
    expect(v).toEqual({ poems: ['a'], canOpen: true, more: true })
    expect(Object.keys(v).sort()).toEqual(['canOpen', 'more', 'poems'])
  })
  it('hoy ya abierto: no abre', () => expect(view(1, false, 3, poems).canOpen).toBe(false))
  it('tras el último no abre más', () => {
    expect(view(3, true, 3, poems)).toEqual({ poems, canOpen: false, more: false })
  })
  it('con todos menos uno abiertos, more sigue true', () => expect(view(2, false, 3, poems).more).toBe(true))
})
