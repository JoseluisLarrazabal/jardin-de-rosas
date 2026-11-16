import { advance, INITIAL, isDay, KEY, localDay, parseState, view, type State } from './progress'
import type { Poem } from './poems'

export type { Poem }
export interface GardenState {
  poems: Poem[]
  canOpen: boolean
  more: boolean
}

// Si localStorage falla, el estado vive aquí durante la sesión.
let mem: State = INITIAL
let simDay: string | null = null

// Herramientas de prueba: solo existen en desarrollo (?today=AAAA-MM-DD, ?reset).
if (import.meta.env.DEV) {
  const q = new URLSearchParams(location.search)
  const t = q.get('today')
  if (t && isDay(t)) simDay = t
  if (q.has('reset')) {
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* nada que borrar */
    }
  }
}

const today = () => simDay ?? localDay(new Date())

function read(total: number): State {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    /* inaccesible: se usa la memoria */
  }
  const s = parseState(raw, total)
  return mem.opened > s.opened ? mem : s
}

async function load() {
  try {
    return (await import('./poems')).poems
  } catch {
    throw new Error('poems')
  }
}

export async function getState(): Promise<GardenState> {
  const poems = await load()
  return view(read(poems.length), today(), poems.length, poems)
}

export async function openNext(): Promise<GardenState> {
  const poems = await load()
  const cur = read(poems.length)
  const next = advance(cur, today(), poems.length)
  if (next !== cur) {
    mem = next
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* se muestra igual; vive en memoria */
    }
    void Promise.resolve(navigator.storage?.persist?.()).catch(() => {})
  }
  return view(next, today(), poems.length, poems)
}
