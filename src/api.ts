import { CACHE_KEY, parseCache, parseReply, view } from './progress'
import type { Poem } from './poems'

export type { Poem }
export interface GardenState {
  poems: Poem[]
  canOpen: boolean
  more: boolean
  /** cuántos poemas hay (solo para decidir qué canteros se ven; nunca se muestra) */
  total: number
  /** no se pudo leer del servidor: se muestran los poemas de la caché */
  offline: boolean
}

const URL = 'https://famous-octopus-97111.upstash.io'
// Token público a propósito: su usuario solo puede ejecutar jardin_state/jardin_open sobre jardin:prod y jardin:dev.
const TOKEN = 'gwAAAAAAAXtXAAIKQHAxamFyZGluX2FwcA02jIVH7SlhI-E39uLzk41K-P-f0kvEHhr4Gjl-DvJKQJggRpOl_cTUJ0UEzf3vR-6jhHM3fU2nYZn5YEapl1s'
const KEY = import.meta.env.DEV ? 'jardin:dev' : 'jardin:prod'

async function call(cmd: string[]): Promise<unknown> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), 10000) // sin red a medias, que no se quede colgado (AbortSignal.timeout no existe en Safari < 16)
  try {
    const res = await fetch(URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmd),
      signal: ctl.signal,
    })
    const body = (await res.json()) as { result?: unknown; error?: string }
    if (!res.ok || body.error) throw new Error('servidor')
    return body.result
  } finally {
    clearTimeout(t)
  }
}

// Solo desarrollo: ?fake=ABIERTOS&total=N&today=1 salta la red y rellena con poemas de prueba (ver docs/plan-jardin-v2.md, H1).
const fake = import.meta.env.DEV
  ? (() => {
      const q = new URLSearchParams(location.search)
      return q.has('fake') ? { opened: Number(q.get('fake')) || 0, total: Number(q.get('total')) || 0, today: q.get('today') === '1' } : null
    })()
  : null

async function load() {
  try {
    const poems = (await import('./poems')).poems
    if (!import.meta.env.DEV || !fake) return poems
    return Array.from({ length: fake.total }, (_, k): Poem => poems[k] ?? { title: `Poema de prueba ${k + 1}`, lines: ['Verso de prueba.'] })
  } catch {
    throw new Error('poems')
  }
}

function cached(total: number) {
  try {
    return parseCache(localStorage.getItem(CACHE_KEY), total)
  } catch {
    return 0
  }
}

function confirm(r: unknown, poems: Poem[]): GardenState {
  const p = parseReply(r, poems.length)
  if (!p) throw new Error('respuesta')
  try {
    localStorage.setItem(CACHE_KEY, String(p.opened))
  } catch {
    /* sin caché: solo se pierde releer sin conexión */
  }
  return { ...view(p.opened, p.today, poems.length, poems), total: poems.length, offline: false }
}

function fakeState(poems: Poem[]): GardenState {
  const opened = Math.min(fake!.opened, poems.length)
  return { ...view(opened, fake!.today, poems.length, poems), total: poems.length, offline: false }
}

export async function getState(): Promise<GardenState> {
  const poems = await load()
  if (import.meta.env.DEV && fake) return fakeState(poems)
  try {
    return confirm(await call(['FCALL', 'jardin_state', '1', KEY]), poems)
  } catch {
    return { ...view(cached(poems.length), false, poems.length, poems), total: poems.length, offline: true }
  }
}

// Nunca abre sin confirmación del servidor: si falla, lanza y la interfaz ofrece reintentar.
export async function openNext(): Promise<GardenState> {
  const poems = await load()
  if (import.meta.env.DEV && fake) {
    if (fake.today && fake.opened < poems.length) (fake.opened++, (fake.today = false))
    return fakeState(poems)
  }
  return confirm(await call(['FCALL', 'jardin_open', '1', KEY, String(poems.length)]), poems)
}
