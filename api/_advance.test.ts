import { describe, expect, it } from 'vitest'
import { advance, resolveToday, todayInLaPaz, view, type State } from './_advance.js'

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
    expect(JSON.stringify(v)).not.toContain('b')
    expect(Object.keys(v).sort()).toEqual(['canOpen', 'more', 'poems'])
  })
})

describe('todayInLaPaz', () => {
  it('cambia de día a las 04:00Z', () => {
    expect(todayInLaPaz(new Date('2026-11-20T03:59:00Z'))).toBe('2026-11-19')
    expect(todayInLaPaz(new Date('2026-11-20T04:00:00Z'))).toBe('2026-11-20')
  })
})

describe('resolveToday', () => {
  const now = new Date('2026-11-20T12:00:00Z')
  it('fuera de producción usa ?today= válido', () => {
    expect(resolveToday('preview', '2027-01-05', now)).toBe('2027-01-05')
    expect(resolveToday(undefined, '2027-01-05', now)).toBe('2027-01-05')
  })
  it('rechaza valores mal formados', () => {
    expect(resolveToday('preview', '2027-13-05', now)).toBe('2026-11-20')
    expect(resolveToday('preview', '2027-1-5', now)).toBe('2026-11-20')
    expect(resolveToday('preview', '2027-01-05x', now)).toBe('2026-11-20')
  })
  it('en producción se ignora', () => {
    expect(resolveToday('production', '2027-01-05', now)).toBe('2026-11-20')
  })
})
