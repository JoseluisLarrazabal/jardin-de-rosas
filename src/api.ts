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

// ---- simulador solo en desarrollo (?mock, o cuando /api no existe) ----
const MOCK_POEMS: Poem[] = [
  { lines: ['Amanece en el jardín sin prisa;', 'el rocío cuenta sus gotas.', '', 'Una rosa despierta despacio', 'y se asoma al borde de la luz.'] },
  {
    title: 'Poema de relleno',
    lines: Array.from({ length: 5 }, (_, s) =>
      Array.from({ length: 4 }, (_, i) => `Verso ${s * 4 + i + 1} de un poema largo para probar el desplazamiento.`).concat(s < 4 ? [''] : []),
    ).flat(),
  },
  { lines: ['Hoy no hace falta decir nada,', 'basta con que la rosa abra.'] },
]
// ?mock=N arranca con N poemas abiertos (y alguno más por delante).
const mockN = Math.min(60, Math.max(0, Number.parseInt(new URLSearchParams(location.search).get('mock') ?? '', 10) || 1))
const mockPoems = (n: number): Poem[] =>
  n <= MOCK_POEMS.length ? MOCK_POEMS : [...MOCK_POEMS, ...Array.from({ length: n - MOCK_POEMS.length }, (_, i) => ({ lines: [`Poema de relleno ${i + 4}`, 'para probar muchas rosas.'] }))]
const mockTotal = Math.max(MOCK_POEMS.length, mockN + 2)
let mockOpened = mockN
let mockCanOpen = true
const mockState = (): GardenState => ({
  poems: mockPoems(mockTotal).slice(0, mockOpened),
  canOpen: mockCanOpen && mockOpened < mockTotal,
  more: mockOpened < mockTotal,
})
const mock = async (method: string): Promise<GardenState> => {
  await new Promise((r) => setTimeout(r, 150))
  if (method === 'POST' && mockCanOpen && mockOpened < mockTotal) {
    mockOpened++
    mockCanOpen = false
  }
  return mockState()
}
const wantsMock = import.meta.env.DEV && new URLSearchParams(location.search).has('mock')

async function call(method: 'GET' | 'POST', path: string): Promise<GardenState> {
  if (wantsMock) return mock(method)
  let res: Response
  try {
    res = await fetch(path, { method, headers: { accept: 'application/json' } })
  } catch {
    throw new ApiError('offline')
  }
  const json = res.headers.get('content-type')?.includes('json')
  if (import.meta.env.DEV && (res.status === 404 || !json)) return mock(method) // sin servidor de API
  if (!res.ok || !json) throw new ApiError('error')
  const data: unknown = await res.json().catch(() => null)
  if (!isState(data)) throw new ApiError('error')
  return data
}

export const getState = () => call('GET', '/api/state')
export const openNext = () => call('POST', '/api/open')
