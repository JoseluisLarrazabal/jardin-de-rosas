// Lógica pura (sin three ni React): reparto de puestos y texto de la etiqueta.

export type Load = 'loading' | 'ok' | 'error'

export interface TagInfo {
  text: string
  action: 'open' | 'retry' | 'none'
}

/** Texto de la etiqueta. Nunca revela cuánto falta ni cuántas hay. */
/** `bud`: hay un capullo que brille a la vista (con WebGL y puestos libres). */
export function tagInfo(s: { load: Load; canOpen: boolean; more: boolean; bud: boolean; offline?: boolean }): TagInfo {
  if (s.load === 'loading') return { text: 'Un momento…', action: 'none' }
  if (s.load === 'error') return { text: 'Algo falló. Toca para reintentar.', action: 'retry' }
  if (s.offline) return { text: 'Sin conexión. Toca para reintentar.', action: 'retry' }
  if (s.canOpen) return { text: s.bud ? 'Toca el capullo que brilla' : 'Toca para abrir la de hoy', action: 'open' }
  if (s.more) return { text: 'La de hoy ya abrió. Vuelve mañana.', action: 'none' }
  return { text: 'El jardín es tuyo. Quédate un rato.', action: 'none' }
}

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
/** Capacidad de cada malla de capullos (decoración + puestos de un cantero). */
export const MAX_BUDS = 120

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

function build(bed: number) {
  const rng = mulberry(11 + 7919 * bed) // bed 0 = 11: no tocar, mueve rosas ya abiertas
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
    slots.push({ ...best, stem: 0.5 + rng() * 0.15, seed: 100 + i + 1000 * bed })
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

export const LAYOUT = build(0)

const beds = new Map<number, ReturnType<typeof build>>([[0, LAYOUT]])
/** Puestos y decoración del cantero `bed` (cada uno con su propio generador). */
export function bedLayout(bed: number) {
  let b = beds.get(bed)
  if (!b) beds.set(bed, (b = build(bed)))
  return b
}

/** Centro del cantero en el mundo: una cadena suave hacia +x. */
const BED_GAP = 9.6
export const bedOrigin = (bed: number) => ({ x: BED_GAP * bed, z: 1.2 * Math.sin(bed * 1.3) })
/** Cantero más cercano a la coordenada `x` del mundo. */
export const bedAt = (x: number) => Math.round(x / BED_GAP)

/** Cantero del poema `i` (0-based). */
export const bedOf = (i: number) => Math.floor(i / SLOT_COUNT)

/** Cuántos canteros se ven: el 0 siempre; el k ≥ 1 solo si ya abrió las 28k anteriores Y existe un poema 28k+1
 * (así nunca insinúa cuántos hay ni promete rosas inexistentes). */
export function bedsVisible(opened: number, total: number) {
  return 1 + Math.max(0, Math.min(bedOf(opened), bedOf(total - 1)))
}

/** Canteros que se dibujan: los vecinos del destino y los de la cámara (mientras viaja), y el de la próxima rosa,
 * que debe estar montado antes de abrirse para que se vea florecer.
 * shortcut: solo vecinos inmediatos; en ventanas 21:9 y con el jardín girado asomaría el siguiente. Ampliar a 2 si importa el escritorio. */
export const bedsDrawn = (beds: number, bed: number, cam: number, opened: number) =>
  Array.from({ length: beds }, (_, k) => k).filter((k) => Math.abs(k - bed) <= 1 || Math.abs(k - cam) <= 1 || k === bedOf(opened))

/** Cantero donde arranca la cámara: el de la rosa de hoy; si no hay, el de la última abierta. */
export const startBed = (opened: number, canOpen: boolean) => bedOf(canOpen ? opened : Math.max(0, opened - 1))

/** Reparto del cantero `bed` para `n` poemas abiertos en total: rosas = primeros puestos de ese cantero, el siguiente
 * brilla si canOpen, el resto se ve como capullo decorativo. Prefijo estable al crecer n. */
export function assign(n: number, canOpen: boolean, bed = 0) {
  const L = bedLayout(bed)
  const local = n - bed * SLOT_COUNT
  const used = Math.min(Math.max(local, 0), SLOT_COUNT)
  const glowIdx = canOpen && local >= 0 && local < SLOT_COUNT ? local : -1
  const firstBud = used + (glowIdx >= 0 ? 1 : 0)
  return {
    roses: L.slots.slice(0, used),
    glow: glowIdx >= 0 ? L.slots[glowIdx] : null,
    glowIdx,
    buds: [...L.decor, ...L.slotBuds.slice(firstBud)],
  }
}

/** Dónde vive la rosa del poema `i`: cantero + puesto. */
export const slotOf = (i: number) => ({ bed: bedOf(i), slot: ((i % SLOT_COUNT) + SLOT_COUNT) % SLOT_COUNT })

/* ---- pasto y valla ---- */
export const FENCE_X = RX - 0.3
export const FENCE_Z = RZ - 0.3

/** Matas de pasto del cantero `bed`: dentro de la valla y fuera del sendero de piedras.
 * Generador propio: no toca el de los puestos. */
export function grassSpots(bed: number, n: number) {
  const rng = mulberry(5003 + 131 * bed)
  const out: { x: number; z: number; a: number; s: number; c: number }[] = []
  while (out.length < n) {
    const x = (rng() * 2 - 1) * FENCE_X
    const z = (rng() * 2 - 1) * FENCE_Z
    if ((x / (FENCE_X - 0.1)) ** 2 + (z / (FENCE_Z - 0.1)) ** 2 > 1) continue
    if (z > 1.2 && Math.abs(x - pathX(z)) < 0.36) continue
    out.push({ x, z, a: rng() * 6.28, s: 0.7 + rng() * 0.6, c: rng() })
  }
  return out
}

const TAU = Math.PI * 2
const turn = (t: number) => ((t % TAU) + TAU) % TAU

/** Aberturas de la valla (ángulo de la elipse y medio ancho): el frente siempre, y una hacia cada cantero unido. */
export function fenceGaps(bed: number, beds: number) {
  const o = bedOrigin(bed)
  const gaps = [{ t: Math.PI / 2, half: 0.2 }]
  for (const k of [bed - 1, bed + 1]) {
    if (k < 0 || k >= beds) continue
    const p = bedOrigin(k)
    gaps.push({ t: turn(Math.atan2((p.z - o.z) / FENCE_Z, (p.x - o.x) / FENCE_X)), half: 0.15 })
  }
  return gaps.sort((a, b) => a.t - b.t)
}

export const inGap = (t: number, gaps: { t: number; half: number }[]) =>
  gaps.some((g) => Math.abs(turn(t - g.t + Math.PI) - Math.PI) <= g.half)

/** Tramos de baranda entre aberturas: [ángulo inicial, largo]. */
export const fenceArcs = (gaps: { t: number; half: number }[]) =>
  gaps.map((g, i) => {
    const next = gaps[(i + 1) % gaps.length]
    const from = g.t + g.half + 0.03
    return [from, turn(next.t - next.half - 0.03 - from)] as const
  })

/* ---- mariposas ---- */
export const FLIERS = [
  { p: 0.3, w: 0.23, y: 2.6, rx: 2.5, rz: 2.0, z: -1.4, s: 1 },
  { p: 2.7, w: 0.19, y: 1.7, rx: 2.9, rz: 2.6, z: 0.2, s: 0.85 },
  { p: 4.6, w: 0.16, y: 3.5, rx: 2.0, rz: 1.6, z: -2.4, s: 0.9 },
]

/** Posición respecto del centro del cantero; en pantalla apaisada vuelan más bajo y menos al fondo. */
export function flierPath(f: (typeof FLIERS)[number], t: number, aspect: number) {
  const a = t * f.w + f.p
  const low = Math.min(1, 1 / aspect + 0.2)
  return {
    x: Math.sin(a) * f.rx + Math.sin(a * 2.7) * 0.4,
    y: (f.y + Math.sin(a * 3.1) * 0.35 + Math.sin(t * 2.3 + f.p) * 0.08) * low,
    z: (f.z + Math.cos(a * 1.3) * f.rz) * low,
  }
}

/** Altura máxima en el espacio de la cámara para no cruzar la franja del título (px desde arriba). */
export function underTitle(y: number, z: number, tanHalfFov: number, width: number, height: number) {
  const band = width > height ? 60 : 110 // en vertical, el título baja con el área segura del iPhone
  return Math.min(y, (1 - (2 * band) / height) * tanHalfFov * -z - 0.45) // 0.45: media envergadura
}

/* ---------- vista: giro libre y zoom ---------- */
export const clampZoom = (z: number) => Math.min(2, Math.max(1, z))
/** Zoom tras mover un dedo del pellizco: la separación pasa de `before` a `after` px. */
export const pinchZoom = (z: number, before: number, after: number) => (before > 0 ? clampZoom((z * after) / before) : z)

/** Distancia de la cámara para que el diorama entre entero con el giro `yaw` (la elipse cambia de ancho al girar). */
export function viewDistance(yaw: number, aspect: number, tanHalfFov: number) {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  return Math.max(10, (Math.hypot(RX * c, RZ * s) + 0.5) / (tanHalfFov * aspect), (Math.hypot(RZ * c, RX * s) + 0.4) / (tanHalfFov * 1.5))
}

/** Cuánto se hunde (0..1) un cantero vecino que el giro dejó delante del que se mira: `front` es su distancia hacia la cámara.
 * Desde 3 para no tocar la vista sin girar, donde los vecinos se desvían hasta ~2,4. */
export function sinkOf(front: number) {
  const k = Math.min(1, Math.max(0, (front - 3) / 4))
  return k * k * (3 - 2 * k)
}

/** Con la cámara cerca, el piso del musgo puede dejar a una mariposa por encima del techo del título: en vez de
 * hundirla, se corre hacia la cámara. (`y`, `z`) en espacio de cámara; (`ny`, `nz`): el eje z del mundo en ese espacio.
 * Devuelve cuánto sumar a la z del mundo. */
export function titlePush(y: number, z: number, ny: number, nz: number, tanHalfFov: number, width: number, height: number) {
  const over = y - underTitle(y, z, tanHalfFov, width, height)
  if (over <= 0) return 0
  const k = underTitle(Infinity, -1, tanHalfFov, width, height) + 0.45
  return -over / (ny + k * nz)
}

/** Susto de una mariposa, `u` de 0 a 1: sale disparada y vuelve despacio. 0 = en su ruta. */
export function startleOut(u: number) {
  if (u <= 0 || u >= 1) return 0
  if (u < 0.25) return 1 - (1 - u / 0.25) ** 3
  const k = (u - 0.25) / 0.75
  return 1 - k * k * (3 - 2 * k)
}

/** Resorte amortiguado de una rosa rozada (ángulo `a`, velocidad `v`); modifica el objeto. */
export function spring(s: { a: number; v: number }, dt: number) {
  s.v += (-60 * s.a - 5 * s.v) * dt
  s.a += s.v * dt
}
