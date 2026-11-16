// Lógica pura (sin three ni React): reparto de puestos y texto de la etiqueta.

export type Load = 'loading' | 'ok' | 'error'

export interface TagInfo {
  text: string
  action: 'open' | 'retry' | 'none'
}

/** Texto de la etiqueta. Nunca revela cuánto falta ni cuántas hay. */
/** `bud`: hay un capullo que brille a la vista (con WebGL y puestos libres). */
export function tagInfo(s: { load: Load; canOpen: boolean; more: boolean; bud: boolean; gate?: 'safari' | 'in-app' | null }): TagInfo {
  if (s.load === 'loading') return { text: 'Un momento…', action: 'none' }
  if (s.load === 'error') return { text: 'Algo falló. Toca para reintentar.', action: 'retry' }
  if (s.canOpen && s.gate) return { text: s.gate === 'in-app' ? 'Primero ábrelo en Safari' : 'Primero guárdalo en tu pantalla de inicio', action: 'none' }
  if (s.canOpen) return { text: s.bud ? 'Toca el capullo que brilla' : 'Toca para abrir la de hoy', action: 'open' }
  if (s.more) return { text: 'La de hoy ya abrió. Vuelve mañana.', action: 'none' }
  return { text: 'El jardín es tuyo. Quédate un rato.', action: 'none' }
}

/** En iPhone Safari y la app instalada no comparten almacenamiento: antes de abrir el primer poema se pide instalar. */
export const installGate = (hint: 'safari' | 'in-app' | null, opened: number) => (opened === 0 ? hint : null)

/** Ayuda de instalación: 'safari' (pasos), 'in-app' (navegador interno de iOS, sin "Agregar a pantalla de inicio") o null.
 * iPadOS se presenta como Mac con táctil. */
export function installHint(e: { userAgent: string; standalone: boolean; maxTouchPoints: number }): 'safari' | 'in-app' | null {
  const ios = /iPhone|iPad|iPod/.test(e.userAgent) || (/Macintosh/.test(e.userAgent) && e.maxTouchPoints > 1)
  if (!ios || e.standalone) return null
  if (/Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat/.test(e.userAgent)) return 'in-app'
  return /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\//.test(e.userAgent) ? null : 'safari'
}

// ---- geometría del jardín (semiejes del diorama) ----
export const RX = 3.3
export const RZ = 4.1
export const SLOT_COUNT = 28
export const DECOR_COUNT = 40

export const pathX = (z: number) => 0.35 + 0.18 * Math.sin(z * 2)

export function mulberry(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Slot {
  x: number
  z: number
  stem: number
  seed: number
}
export interface Bud {
  x: number
  z: number
  h: number
  s: number
  a: number
  c: number
}

const inGarden = (x: number, z: number) =>
  (x / (RX - 0.85)) ** 2 + (z / (RZ - 0.9)) ** 2 <= 1 && !(z > 1.1 && Math.abs(x - pathX(z)) < 0.55)

function build() {
  const rng = mulberry(11)
  const sample = () => {
    for (;;) {
      const x = (rng() * 2 - 1) * RX
      const z = (rng() * 2 - 1) * RZ
      if (inGarden(x, z)) return { x, z }
    }
  }
  // Mejor candidato (Mitchell): cada puesto nuevo cae lo más lejos posible de los anteriores,
  // así los primeros ya quedan repartidos y el orden no cambia nunca.
  const slots: Slot[] = []
  for (let i = 0; i < SLOT_COUNT; i++) {
    let best = sample()
    let bd = -1
    for (let k = 0; k < 60; k++) {
      const c = sample()
      const d = slots.length
        ? Math.min(...slots.map((q) => Math.hypot(q.x - c.x, q.z - c.z)))
        : -Math.hypot(c.x, c.z + 0.4)
      if (d > bd) {
        bd = d
        best = c
      }
    }
    slots.push({ ...best, stem: 0.5 + rng() * 0.15, seed: 100 + i })
  }
  const decor: Bud[] = []
  for (let tries = 0; decor.length < DECOR_COUNT && tries < 6000; tries++) {
    const { x, z } = sample()
    if (slots.some((q) => Math.hypot(q.x - x, q.z - z) < 0.6)) continue
    if (decor.some((q) => Math.hypot(q.x - x, q.z - z) < 0.42)) continue
    decor.push({ x, z, h: 0.35 + rng() * 0.35, s: 0.8 + rng() * 0.35, a: rng() * 6.28, c: Math.floor(rng() * 6) })
  }
  // Aspecto de capullo de cada puesto (se usa cuando aún no tiene poema).
  const slotBuds: Bud[] = slots.map((q, i) => ({
    x: q.x,
    z: q.z,
    h: 0.35 + ((q.seed * 7) % 10) / 28,
    s: 0.9 + ((q.seed * 3) % 7) / 20,
    a: i * 2.1,
    c: (i * 5) % 6,
  }))
  return { slots, decor, slotBuds }
}

export const LAYOUT = build()

/** Reparto para `n` poemas abiertos: rosas = primeros n puestos, el siguiente brilla si canOpen,
 * el resto se ve como capullo decorativo. Prefijo estable al crecer n. */
export function assign(n: number, canOpen: boolean) {
  const used = Math.min(n, LAYOUT.slots.length)
  const glowIdx = canOpen && used < LAYOUT.slots.length ? used : -1
  const firstBud = used + (glowIdx >= 0 ? 1 : 0)
  return {
    roses: LAYOUT.slots.slice(0, used),
    glow: glowIdx >= 0 ? LAYOUT.slots[glowIdx] : null,
    glowIdx,
    buds: [...LAYOUT.decor, ...LAYOUT.slotBuds.slice(firstBud)],
  }
}

/** Puesto de la rosa de un poema: más allá de los puestos se reutilizan en orden (estable). */
export const slotOf = (i: number) => ((i % SLOT_COUNT) + SLOT_COUNT) % SLOT_COUNT
