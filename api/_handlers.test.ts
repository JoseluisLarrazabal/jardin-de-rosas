import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import open from './open.js'
import state from './state.js'

const url = 'http://localhost/api/x'

beforeEach(() => {
  for (const k of ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN'])
    vi.stubEnv(k, undefined)
})
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('métodos', () => {
  it('state responde 405 a POST', async () => {
    const res = await state.fetch(new Request(url, { method: 'POST' }))
    expect(res.status).toBe(405)
  })
  it('open responde 405 a GET', async () => {
    const res = await open.fetch(new Request(url))
    expect(res.status).toBe(405)
  })
})

describe('sin credenciales de Redis', () => {
  it.each([
    ['state', () => state.fetch(new Request(url))],
    ['open', () => open.fetch(new Request(url, { method: 'POST' }))],
  ])('%s devuelve 500 con mensaje fijo', async (_n, call) => {
    const res = await call()
    expect(res.status).toBe(500)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(await res.json()).toEqual({ error: 'Servidor sin configurar' })
  })

  it.each([
    ['state', () => state.fetch(new Request(url))],
    ['open', () => open.fetch(new Request(url, { method: 'POST' }))],
  ])('%s en producción sin STATE_KEY devuelve 500', async (_n, call) => {
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('STATE_KEY', undefined)
    vi.stubEnv('KV_REST_API_URL', 'https://example.invalid')
    vi.stubEnv('KV_REST_API_TOKEN', 'x')
    const res = await call()
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Servidor sin configurar' })
  })
})
