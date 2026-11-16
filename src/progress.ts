export type State = { opened: number; lastDay: string | null }

export const KEY = 'jardin-progreso'
export const INITIAL: State = { opened: 0, lastDay: null }

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
export const isDay = (s: string) => DAY.test(s)

/** Día local del dispositivo, AAAA-MM-DD (no UTC). */
export function localDay(d: Date): string {
  const p = (n: number, w = 2) => String(n).padStart(w, '0')
  return `${p(d.getFullYear(), 4)}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Lectura tolerante: cualquier cosa rara es estado inicial. */
export function parseState(raw: string | null, total: number): State {
  try {
    const s: unknown = JSON.parse(raw ?? '')
    const { opened, lastDay } = s as State
    if (Number.isInteger(opened) && opened >= 0 && (lastDay === null || (typeof lastDay === 'string' && isDay(lastDay)))) {
      return { opened: Math.min(opened, total), lastDay } // lista más corta que antes: se conserva el progreso
    }
  } catch {
    /* corrupto: estado inicial */
  }
  return INITIAL
}

// Un poema por día; un reloj atrasado (today < lastDay) tampoco abre.
export function advance(state: State, today: string, total: number): State {
  if (state.opened < total && (state.lastDay === null || today > state.lastDay)) {
    return { opened: state.opened + 1, lastDay: today }
  }
  return state
}

export function view<P>(state: State, today: string, total: number, poems: P[]) {
  return {
    poems: poems.slice(0, state.opened),
    canOpen: advance(state, today, total) !== state,
    more: state.opened < total,
  }
}
