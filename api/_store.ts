import { Redis } from '@upstash/redis'
import type { State } from './_advance.js'

// Misma regla que advance() en _advance.ts: mantener ambas sincronizadas.
const ADVANCE = `
local opened = tonumber(redis.call('HGET', KEYS[1], 'opened') or '0')
local last = redis.call('HGET', KEYS[1], 'lastDay')
if opened < tonumber(ARGV[2]) and (not last or ARGV[1] > last) then
  opened = opened + 1
  last = ARGV[1]
  redis.call('HSET', KEYS[1], 'opened', opened, 'lastDay', last)
end
return {opened, last or ''}
`

export class ConfigError extends Error {}

export function stateKey(): string {
  if (process.env.STATE_KEY) return process.env.STATE_KEY
  // Producción nunca comparte clave con preview/dev.
  if (process.env.VERCEL_ENV === 'production') throw new ConfigError('STATE_KEY requerida en producción')
  return 'jardin:dev'
}

// fromEnv lee UPSTASH_REDIS_REST_* y, si faltan, KV_REST_API_* (integración de Vercel).
export function getRedis(): Redis {
  const e = process.env
  if (!(e.UPSTASH_REDIS_REST_URL ?? e.KV_REST_API_URL) || !(e.UPSTASH_REDIS_REST_TOKEN ?? e.KV_REST_API_TOKEN)) {
    throw new ConfigError('Credenciales de Redis no configuradas')
  }
  return Redis.fromEnv()
}

const toState = (opened: unknown, lastDay: unknown): State => ({
  opened: Number(opened ?? 0),
  lastDay: lastDay ? String(lastDay) : null,
})

export async function readState(): Promise<State> {
  const h = await getRedis().hgetall<{ opened?: number; lastDay?: string }>(stateKey())
  return toState(h?.opened, h?.lastDay)
}

export async function advanceState(today: string, total: number): Promise<State> {
  const [opened, lastDay] = await getRedis().eval<string[], [number, string]>(
    ADVANCE, [stateKey()], [today, String(total)],
  )
  return toState(opened, lastDay)
}
