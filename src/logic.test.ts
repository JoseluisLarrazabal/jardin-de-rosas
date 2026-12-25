import { describe, expect, it } from 'vitest'
import { assign, bedAt, bedLayout, bedOf, bedOrigin, bedsDrawn, bedsVisible, fenceArcs, fenceGaps, flierPath, FLIERS, grassSpots, underTitle, inGap, pathX, startBed, FENCE_X, FENCE_Z, LAYOUT, MAX_BUDS, RX, RZ, SLOT_COUNT, slotOf, tagInfo, installHint, clampZoom, pinchZoom, viewDistance, titlePush, startleOut, spring, sinkOf } from './logic'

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

// [x, z, stem, seed] del cantero 0 al 2026-12-17: las rosas ya abiertas no pueden moverse nunca.
const PIN = [
  [-0.025992969470098614, -0.07212028610520065, 0.5480660175555385, 100],
  [-0.41953140310943127, -3.1337938539218153, 0.6282823449233547, 101],
  [1.0439462623558937, 2.733904585894197, 0.6000722576747648, 102],
  [1.7811027482617645, -1.9449315670877694, 0.5266459163394757, 103],
  [-1.8027485066559166, 1.8893349700141697, 0.5150254652835429, 104],
  [-2.0536679110955447, -1.3604553557932375, 0.5608889305032789, 105],
  [2.233281162427738, 0.6920520132873207, 0.5534235766739585, 106],
  [-2.251240204973146, 0.2567770721390843, 0.5052209805464372, 107],
  [-0.009767010994255542, -1.6411513857543467, 0.547123565513175, 108],
  [-0.5472543524578214, 2.988384212460369, 0.512295657186769, 109],
  [1.58527105897665, -0.6380948540288954, 0.6344233496347442, 110],
  [0.794259194098413, 1.06163910087198, 0.6354112434317358, 111],
  [-0.7371134895365685, 1.169266760861501, 0.6028169668046758, 112],
  [-0.8833565026056021, -0.839243197068572, 0.61040630787611, 113],
  [0.9128081995993852, -2.8539926751051095, 0.5888910125824622, 114],
  [-1.2332118743564933, -2.0032952031586317, 0.546449867321644, 115],
  [1.910051828669384, 1.7524150049779563, 0.5716443936340511, 116],
  [-1.3167430938687175, 0.10698638837784528, 0.5604299681144767, 117],
  [-0.7561086277943104, 2.1808346080128103, 0.586963715730235, 118],
  [1.3490969628095626, 0.34395342702046033, 0.6257603377569467, 119],
  [0.5910386417526752, -0.895432537421584, 0.5205014712410048, 120],
  [0.06225337050855159, -2.500743993325159, 0.530779407848604, 121],
  [2.38696680245921, -0.6017142069060355, 0.5649478327133692, 122],
  [1.1514383289031684, 1.913699224637821, 0.6367387290927582, 123],
  [0.11995408628135919, 0.7367031765636056, 0.584683803038206, 124],
  [-1.8305455718189476, -0.48946821829304094, 0.5828193684341386, 125],
  [-1.9890175375621766, 1.0842338202055544, 0.5496087972191163, 126],
  [0.7418435696046799, -1.7916337290313094, 0.624018335796427, 127],
]
describe('cantero 0 congelado', () => {
  it('los 28 puestos y la decoración siguen idénticos', () => {
    expect(LAYOUT.slots.length).toBe(28)
    expect(LAYOUT.decor.length).toBe(30)
    PIN.forEach(([x, z, stem, seed], i) => {
      expect(LAYOUT.slots[i].x).toBeCloseTo(x, 9)
      expect(LAYOUT.slots[i].z).toBeCloseTo(z, 9)
      expect(LAYOUT.slots[i].stem).toBeCloseTo(stem, 9)
      expect(LAYOUT.slots[i].seed).toBe(seed)
    })
    expect(bedLayout(0)).toBe(LAYOUT)
  })
})

describe('cantero y puesto de cada poema', () => {
  it('poema i vive en el cantero floor(i/28), puesto i%28', () => {
    expect(slotOf(5)).toEqual({ bed: 0, slot: 5 })
    expect(slotOf(27)).toEqual({ bed: 0, slot: 27 })
    expect(slotOf(28)).toEqual({ bed: 1, slot: 0 })
    expect(slotOf(57)).toEqual({ bed: 2, slot: 1 })
    expect(bedOf(28 * 3)).toBe(3)
  })
  it('los demás canteros tienen su propio diseño, estable y sin pisarse', () => {
    for (const k of [1, 2, 7]) {
      const b = bedLayout(k)
      expect(b).toBe(bedLayout(k))
      expect(b.slots.length).toBe(SLOT_COUNT)
      expect(b.slots[0]).not.toEqual(LAYOUT.slots[0])
      expect(b.slots[0].seed).toBe(100 + 1000 * k)
      for (const a of b.slots) for (const c of b.slots) if (a !== c) expect(Math.hypot(a.x - c.x, a.z - c.z)).toBeGreaterThan(0.5)
      expect(assign(0, false, k).buds.length).toBeLessThanOrEqual(MAX_BUDS)
    }
  })
  it('los canteros no se solapan en el mundo', () => {
    for (let k = 1; k < 6; k++) expect(bedOrigin(k).x - bedOrigin(k - 1).x).toBeGreaterThan(8)
  })
})

describe('canteros visibles', () => {
  it('el 0 siempre; el k solo con 28k abiertas y poema 28k+1', () => {
    expect(bedsVisible(0, 0)).toBe(1)
    expect(bedsVisible(23, 28)).toBe(1)
    expect(bedsVisible(28, 28)).toBe(1) // no hay poema 29: no promete rosas
    expect(bedsVisible(27, 29)).toBe(1) // aún no abrió las 28
    expect(bedsVisible(28, 29)).toBe(2)
    expect(bedsVisible(28, 100)).toBe(2) // no revela cuántos hay
    expect(bedsVisible(40, 60)).toBe(2)
    expect(bedsVisible(56, 57)).toBe(3)
    expect(bedsVisible(57, 57)).toBe(3)
  })
  it('arranca en el cantero de la rosa de hoy, o de la última abierta', () => {
    expect(startBed(28, true)).toBe(1)
    expect(startBed(27, true)).toBe(0)
    expect(startBed(40, false)).toBe(1)
    expect(startBed(28, false)).toBe(0)
    expect(startBed(0, false)).toBe(0)
  })
})

describe('canteros que se dibujan', () => {
  it('solo el actual y sus vecinos', () => {
    expect(bedsDrawn(6, 5, 5, 150)).toEqual([4, 5])
    expect(bedsDrawn(1, 0, 0, 3)).toEqual([0])
  })
  it('en un salto largo siguen el origen y el destino', () => {
    expect(bedsDrawn(8, 7, 1, 200)).toEqual([0, 1, 2, 6, 7])
  })
  it('el de la próxima rosa siempre está, aunque mire otro cantero', () => {
    expect(bedsDrawn(6, 0, 0, 5 * SLOT_COUNT + 3)).toEqual([0, 1, 5])
  })
  it('bedAt es la inversa de bedOrigin', () => {
    for (let k = 0; k < 6; k++) expect(bedAt(bedOrigin(k).x)).toBe(k)
  })
})

describe('reparto por cantero', () => {
  it('el capullo que brilla está en el cantero de la próxima rosa', () => {
    expect(assign(28, true, 0).glow).toBeNull()
    expect(assign(28, true, 0).roses.length).toBe(28)
    const b1 = assign(28, true, 1)
    expect(b1.glow).toBe(bedLayout(1).slots[0])
    expect(b1.roses.length).toBe(0)
    expect(b1.buds.length).toBe(bedLayout(1).decor.length + 27)
    expect(assign(30, true, 1).roses).toEqual(bedLayout(1).slots.slice(0, 2))
    expect(assign(30, true, 1).glowIdx).toBe(2)
    expect(assign(30, false, 1).glow).toBeNull()
  })
  it('prefijo estable también en el cantero 1', () => {
    for (let n = 28; n < 40; n++) {
      const a = assign(n, true, 1)
      const b = assign(n + 1, false, 1)
      expect(b.roses.slice(0, n - 28)).toEqual(a.roses)
      expect(b.roses[n - 28]).toBe(a.glow)
    }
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

describe('sin conexión', () => {
  it('ofrece reintentar, sin cifras', () => {
    const t = tagInfo({ load: 'ok', canOpen: false, more: true, bud: true, offline: true })
    expect(t).toEqual({ text: 'Sin conexión. Toca para reintentar.', action: 'retry' })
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

describe('pasto', () => {
  it('queda dentro de la valla, fuera del sendero, y es estable', () => {
    for (const bed of [0, 3]) {
      const g = grassSpots(bed, 500)
      expect(g.length).toBe(500)
      expect(g).toEqual(grassSpots(bed, 500))
      for (const { x, z } of g) {
        expect((x / FENCE_X) ** 2 + (z / FENCE_Z) ** 2).toBeLessThan(1)
        if (z > 1.2) expect(Math.abs(x - pathX(z))).toBeGreaterThanOrEqual(0.36)
      }
    }
  })
})

describe('aberturas de la valla', () => {
  const front = Math.PI / 2
  it('con un solo cantero, solo el frente, como antes', () => {
    const gaps = fenceGaps(0, 1)
    expect(gaps).toEqual([{ t: front, half: 0.2 }])
    const [[from, len]] = fenceArcs(gaps)
    expect(from).toBeCloseTo(front + 0.23)
    expect(len).toBeCloseTo(Math.PI * 2 - 0.46)
  })
  it('abre hacia el cantero anterior y el siguiente', () => {
    const toward = (bed: number, k: number) => {
      const a = bedOrigin(bed)
      const b = bedOrigin(k)
      return Math.atan2((b.z - a.z) / FENCE_Z, (b.x - a.x) / FENCE_X)
    }
    expect(fenceGaps(0, 2).length).toBe(2)
    expect(inGap(toward(0, 1), fenceGaps(0, 2))).toBe(true)
    expect(inGap(toward(0, 1), fenceGaps(0, 1))).toBe(false)
    const mid = fenceGaps(1, 3)
    expect(mid.length).toBe(3)
    for (const k of [0, 2]) expect(inGap(toward(1, k), mid)).toBe(true)
    expect(fenceArcs(mid).reduce((s, [, len]) => s + len, 0)).toBeLessThan(Math.PI * 2 - 1)
    for (const [, len] of fenceArcs(mid)) expect(len).toBeGreaterThan(0.5)
  })
})

describe('mariposas', () => {
  it('en toda su trayectoria quedan bajo la franja del título', () => {
    const tanH = Math.tan((25 * Math.PI) / 180)
    const el = (52 * Math.PI) / 180
    // [ancho, alto, borde inferior del título con área segura]
    for (const [w, h, title] of [[390, 844, 98], [320, 568, 98], [844, 390, 45]]) {
      const aspect = w / h
      // misma cámara que Rig sin rosa enfocada
      const d = viewDistance(0, aspect, tanH)
      const [cy, cz] = [0.2 + Math.sin(el) * d, 0.2 + Math.cos(el) * d]
      let top = Infinity
      for (const f of FLIERS)
        for (let t = 0; t < 3000; t += 0.2) {
          const p = flierPath(f, t, aspect)
          const [ry, rz] = [p.y - cy, p.z - cz]
          const depth = ry * -Math.sin(el) + rz * -Math.cos(el)
          const up = underTitle(ry * Math.cos(el) - rz * Math.sin(el), -depth, tanH, w, h)
          const wing = (0.4 / (depth * tanH)) * (h / 2)
          top = Math.min(top, ((1 - up / (depth * tanH)) * h) / 2 - wing)
        }
      expect(top).toBeGreaterThan(title)
    }
  })
})

describe('zoom y giro', () => {
  it('el zoom queda entre 1 y 2 y sigue la separación de los dedos', () => {
    expect(clampZoom(0.2)).toBe(1)
    expect(clampZoom(7)).toBe(2)
    expect(pinchZoom(1, 100, 150)).toBeCloseTo(1.5)
    expect(pinchZoom(1.5, 150, 100)).toBe(1)
    expect(pinchZoom(1.3, 0, 100)).toBe(1.3)
  })
  it('sin girar es la vista de siempre; de costado se aleja para que entre', () => {
    const tanH = Math.tan((25 * Math.PI) / 180)
    const a = 390 / 844
    expect(viewDistance(0, a, tanH)).toBeCloseTo((RX + 0.5) / (tanH * a))
    expect(viewDistance(Math.PI / 2, a, tanH)).toBeCloseTo((RZ + 0.5) / (tanH * a))
    expect(viewDistance(Math.PI * 2, a, tanH)).toBeCloseTo(viewDistance(0, a, tanH))
  })
})

describe('vecino delante', () => {
  it('sin girar ningún vecino se hunde; puesto delante, desaparece', () => {
    for (let k = 0; k < 40; k++) expect(sinkOf(Math.abs(bedOrigin(k + 1).z - bedOrigin(k).z))).toBe(0)
    expect(sinkOf(-9.6)).toBe(0)
    expect(sinkOf(9.6)).toBe(1)
  })
})

describe('susto de mariposa', () => {
  it('empieza y termina en la ruta, llega lejos y no salta', () => {
    expect(startleOut(0)).toBe(0)
    expect(startleOut(1)).toBe(0)
    expect(startleOut(0.25)).toBeCloseTo(1)
    for (let u = 0; u < 1; u += 0.005) expect(Math.abs(startleOut(u + 0.005) - startleOut(u))).toBeLessThan(0.07)
  })
  it('si el piso la deja sobre el título, se corre hacia la cámara hasta quedar debajo', () => {
    const tanH = Math.tan((25 * Math.PI) / 180)
    const [ny, nz] = [-Math.sin(0.9), Math.cos(0.9)]
    const [y, z] = [3, -8]
    const d = titlePush(y, z, ny, nz, tanH, 390, 844)
    expect(d).toBeGreaterThan(0)
    expect(y + ny * d).toBeCloseTo(underTitle(Infinity, z + nz * d, tanH, 390, 844))
    expect(titlePush(-1, -8, ny, nz, tanH, 390, 844)).toBe(0)
  })
})

describe('rosa rozada', () => {
  it('se mece y se aquieta sin desbocarse', () => {
    const s = { a: 0, v: 3.2 }
    let max = 0
    let back = 0
    for (let i = 0; i < 100; i++) {
      spring(s, 0.05)
      max = Math.max(max, Math.abs(s.a))
      back = Math.min(back, s.a)
    }
    expect(max).toBeGreaterThan(0.2)
    expect(max).toBeLessThan(0.6)
    expect(back).toBeLessThan(-0.05) // rebota al otro lado
    expect(Math.abs(s.a) + Math.abs(s.v)).toBeLessThan(0.01)
  })
})
