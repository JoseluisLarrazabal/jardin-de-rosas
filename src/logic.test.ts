import { describe, expect, it } from 'vitest'
import { assign, installGate, LAYOUT, SLOT_COUNT, slotOf, tagInfo, installHint } from './logic'

describe('puestos', () => {
  it('hay al menos 24, repartidos sin pisarse', () => {
    expect(LAYOUT.slots.length).toBeGreaterThanOrEqual(24)
    for (const a of LAYOUT.slots)
      for (const b of LAYOUT.slots) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.5)
  })
  it('es estable: sembrada con semilla fija', () => {
    expect(LAYOUT.slots[0]).toEqual({ ...LAYOUT.slots[0] })
    expect(assign(3, true).glow).toBe(LAYOUT.slots[3])
  })
  it('al crecer poems.length las rosas existentes no se mueven', () => {
    for (let n = 0; n < 15; n++) {
      const a = assign(n, true)
      const b = assign(n + 1, false)
      expect(b.roses.slice(0, n)).toEqual(a.roses)
      expect(b.roses[n]).toBe(a.glow) // el capullo que brillaba pasa a ser la rosa nueva
    }
  })
  it('puestos sin usar se ven como capullos, sin dejar huecos', () => {
    const decor = LAYOUT.decor.length
    for (const [n, can] of [[0, false], [2, true], [5, false]] as const) {
      const r = assign(n, can)
      expect(r.buds.length).toBe(decor + SLOT_COUNT - n - (can ? 1 : 0))
    }
  })
  it('no desborda si llegan más poemas que puestos', () => {
    const r = assign(SLOT_COUNT + 5, true)
    expect(r.roses.length).toBe(SLOT_COUNT)
    expect(r.glow).toBeNull()
  })
})

describe('slotOf', () => {
  it('nunca sale de rango y es estable pasados los puestos', () => {
    for (let i = -3; i < SLOT_COUNT * 3; i++) {
      expect(LAYOUT.slots[slotOf(i)]).toBeDefined()
    }
    expect(slotOf(5)).toBe(5)
    expect(slotOf(SLOT_COUNT + 5)).toBe(5)
  })
})

describe('etiqueta', () => {
  const ok = { load: 'ok' as const, more: true, bud: true }
  it('hay rosa nueva', () => {
    expect(tagInfo({ ...ok, canOpen: true })).toEqual({ text: 'Toca el capullo que brilla', action: 'open' })
  })
  it('sin capullo visible (jardín lleno o sin escena): no habla de capullo', () => {
    expect(tagInfo({ ...ok, canOpen: true, bud: false })).toEqual({ text: 'Toca para abrir la de hoy', action: 'open' })
  })
  it('ya abrió la de hoy', () => {
    expect(tagInfo({ ...ok, canOpen: false }).text).toBe('La de hoy ya abrió. Vuelve mañana.')
  })
  it('sin más: sin promesa de mañana ni cifras', () => {
    const t = tagInfo({ load: 'ok', canOpen: false, more: false, bud: true }).text
    expect(t).not.toMatch(/mañana|último|\d/i)
  })
  it('errores y carga tienen prioridad y ofrecen reintento', () => {
    expect(tagInfo({ ...ok, load: 'error', canOpen: true }).action).toBe('retry')
    expect(tagInfo({ ...ok, load: 'loading', canOpen: true }).action).toBe('none')
  })
})

describe('instalar antes de abrir', () => {
  it('solo con ayuda de instalación y sin poemas abiertos', () => {
    expect(installGate('safari', 0)).toBe('safari')
    expect(installGate('in-app', 0)).toBe('in-app')
    expect(installGate('safari', 1)).toBeNull()
    expect(installGate(null, 0)).toBeNull()
  })
  it('la etiqueta no ofrece abrir y no cuenta nada', () => {
    const t = tagInfo({ load: 'ok', canOpen: true, more: true, bud: true, gate: 'safari' })
    expect(t).toEqual({ text: 'Primero guárdalo en tu pantalla de inicio', action: 'none' })
    expect(tagInfo({ load: 'ok', canOpen: true, more: true, bud: true, gate: 'in-app' }).text).toBe('Primero ábrelo en Safari')
    expect(tagInfo({ load: 'ok', canOpen: true, more: true, bud: true, gate: null }).action).toBe('open')
  })
})

describe('ayuda de instalación', () => {
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
  const IPAD_COMO_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'
  const base = { userAgent: IPHONE, standalone: false, maxTouchPoints: 5 }
  it('iPhone Safari sin instalar: sí', () => expect(installHint(base)).toBe('safari'))
  it('instalada: no', () => expect(installHint({ ...base, standalone: true })).toBe(null))
  it('Chrome y Firefox en iOS: no', () => {
    expect(installHint({ ...base, userAgent: IPHONE.replace('Version/17.5', 'CriOS/125.0') })).toBe(null)
    expect(installHint({ ...base, userAgent: IPHONE.replace('Version/17.5', 'FxiOS/126.0') })).toBe(null)
  })
  it('iPad que se presenta como Mac: sí; Mac real: no', () => {
    expect(installHint({ userAgent: IPAD_COMO_MAC, standalone: false, maxTouchPoints: 5 })).toBe('safari')
    expect(installHint({ userAgent: IPAD_COMO_MAC, standalone: false, maxTouchPoints: 0 })).toBe(null)
  })
  it('navegadores internos de iOS: in-app; instalada: null', () => {
    const insta = IPHONE.replace('Safari/604.1', 'Instagram 330.0.0.35.108 (iPhone14,5; iOS 17_5; es_BO; es; scale=3.00)')
    expect(installHint({ ...base, userAgent: insta })).toBe('in-app')
    expect(installHint({ ...base, userAgent: insta, standalone: true })).toBe(null)
    for (const t of ['FBAN/FBIOS', 'FBAV/450', 'FB_IAB/FB4A', 'Line/14.0', 'TikTok_34', 'musical_ly_34', 'Snapchat/12'])
      expect(installHint({ ...base, userAgent: IPHONE + ' ' + t })).toBe('in-app')
  })
  it('Android y escritorio: no', () => {
    expect(installHint({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/125.0 Mobile Safari/537.36', standalone: false, maxTouchPoints: 5 })).toBe(null)
    expect(installHint({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/125.0 Safari/537.36', standalone: false, maxTouchPoints: 0 })).toBe(null)
  })
})
