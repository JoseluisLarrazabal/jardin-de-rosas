export type State = { opened: number; lastDay: string | null }

// Misma regla que el script Lua de _store.ts: mantener ambas sincronizadas.
export function advance(state: State, today: string, total: number): State {
  if (state.opened < total && (state.lastDay === null || today > state.lastDay)) {
    return { opened: state.opened + 1, lastDay: today }
  }
  return state
}

export function view<P>(state: State, today: string, total: number, poems: P[]) {
  return {
    poems: poems.slice(0, state.opened),
    canOpen: state.opened < total && (state.lastDay === null || today > state.lastDay),
    more: state.opened < total,
  }
}

export function todayInLaPaz(date: Date): string {
  // 'en-CA' formatea como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(date)
}

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

// Solo fuera de producción el parámetro ?today= sustituye al día real.
export function resolveToday(vercelEnv: string | undefined, param: string | null, now: Date): string {
  if (vercelEnv !== 'production' && param !== null && DAY.test(param)) return param
  return todayInLaPaz(now)
}
