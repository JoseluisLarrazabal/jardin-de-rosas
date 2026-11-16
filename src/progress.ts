/** Último `opened` confirmado por el servidor (solo para releer sin conexión). */
export const CACHE_KEY = 'jardin-abiertos'

const acota = (n: number, total: number) => Math.min(Math.max(n, 0), total)

/** Respuesta de FCALL: [opened, puedeHoy]. Cualquier otra forma es null (error). */
export function parseReply(r: unknown, total: number): { opened: number; today: boolean } | null {
  if (!Array.isArray(r) || r.length !== 2) return null
  const [opened, today] = r
  if (!Number.isInteger(opened) || (today !== 0 && today !== 1)) return null
  return { opened: acota(opened, total), today: today === 1 }
}

/** Caché local tolerante: cualquier cosa rara es 0. */
export function parseCache(raw: string | null, total: number): number {
  const n = Number(raw)
  return raw !== null && raw.trim() !== '' && Number.isInteger(n) ? acota(n, total) : 0
}

export function view<P>(opened: number, today: boolean, total: number, poems: P[]) {
  return { poems: poems.slice(0, opened), canOpen: today && opened < total, more: opened < total }
}
