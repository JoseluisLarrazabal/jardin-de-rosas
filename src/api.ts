export interface Poem {
  title?: string
  lines: string[]
}
export interface GardenState {
  poems: Poem[]
  canOpen: boolean
  more: boolean
}
export class ApiError extends Error {
  kind: 'offline' | 'error'
  constructor(kind: 'offline' | 'error') {
    super(kind)
    this.kind = kind
  }
}

const isState = (x: unknown): x is GardenState => {
  const s = x as GardenState
  return !!s && Array.isArray(s.poems) && typeof s.canOpen === 'boolean' && typeof s.more === 'boolean'
}


async function call(method: 'GET' | 'POST', path: string): Promise<GardenState> {
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('mock')) return (await import('./mock')).mock(method)
  let res: Response
  try {
    res = await fetch(path, { method, headers: { accept: 'application/json' } })
  } catch {
    throw new ApiError('offline')
  }
  const json = res.headers.get('content-type')?.includes('json')
  if (import.meta.env.DEV && (res.status === 404 || !json)) return (await import('./mock')).mock(method) // sin servidor de API
  if (!res.ok || !json) throw new ApiError('error')
  const data: unknown = await res.json().catch(() => null)
  if (!isState(data)) throw new ApiError('error')
  return data
}

export const getState = () => call('GET', '/api/state')
export const openNext = () => call('POST', '/api/open')
