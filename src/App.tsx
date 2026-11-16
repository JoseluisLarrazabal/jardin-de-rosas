import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { getState, openNext, type GardenState } from './api'
import { installGate, SLOT_COUNT, tagInfo, type Load } from './logic'
import InstallHint, { detectInstall } from './ui/InstallHint'
import Poem from './ui/Poem'

const Garden = lazy(() => import('./scene/Garden'))

const label = (p: GardenState['poems'][number]) => p.title ?? p.lines.find(Boolean) ?? 'Poema'

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
function useReducedMotion() {
  const [r, setR] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const f = () => setR(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return r
}

class SceneBoundary extends Component<{ onFail: () => void; children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() {
    return { bad: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.bad ? null : this.props.children
  }
}

export default function App() {
  const reduced = useReducedMotion()
  const [load, setLoad] = useState<Load>('loading')
  const [data, setData] = useState<GardenState>({ poems: [], canOpen: false, more: true })
  const [focus, setFocus] = useState<number | null>(null)
  const [reading, setReading] = useState<{ idx: number; fresh: boolean } | null>(null)
  const [webgl, setWebgl] = useState(hasWebGL)
  const [hint] = useState(detectInstall)
  const busy = useRef(false)
  const retryOpen = useRef(false)
  const tagRef = useRef<HTMLButtonElement>(null)
  const appRef = useRef<HTMLDivElement>(null)

  const fail = () => setLoad('error')

  const reload = useCallback(async () => {
    setLoad('loading')
    try {
      setData(await getState())
      setLoad('ok')
    } catch {
      fail()
    }
  }, [])
  useEffect(() => {
    void reload()
  }, [reload])

  // La hoja espera a que Garden avise (cámara acercada y, si es nueva, rosa abierta); el tiempo es solo un tope.
  const pending = useRef({ need: 0, done: () => {} })
  const signal = useCallback(() => {
    const p = pending.current
    if (p.need > 0 && --p.need === 0) p.done()
  }, [])
  const read = async (idx: number, fresh: boolean, bloom = fresh) => {
    setFocus(idx)
    if (!reduced && webgl) {
      await new Promise<void>((res) => {
        pending.current = { need: bloom ? 2 : 1, done: res }
        setTimeout(res, fresh ? 3500 : 1800)
      })
      pending.current.need = 0
    }
    setReading({ idx, fresh })
  }

  // Sin capullo (jardín lleno) no hay rosa que se abra ni onBloomed: no se espera a esa animación.
  const bud = data.poems.length < SLOT_COUNT
  const open = async () => {
    if (busy.current) return
    busy.current = true
    try {
      const next = await openNext()
      retryOpen.current = false
      setData(next)
      setLoad('ok')
      if (next.poems.length) {
        const fresh = next.poems.length > data.poems.length
        await read(next.poems.length - 1, fresh, fresh && bud)
      }
      else busy.current = false
    } catch {
      retryOpen.current = true
      fail()
      busy.current = false
    }
  }

  const reread = async (i: number) => {
    if (busy.current || i >= data.poems.length) return
    busy.current = true
    await read(i, false)
  }

  const gate = data.canOpen ? installGate(hint, data.poems.length) : null
  const canOpen = data.canOpen && !gate
  const tap = (i: number) => (i < data.poems.length ? void reread(i) : canOpen ? void open() : undefined)

  const close = () => {
    setReading(null)
    setFocus(null)
    busy.current = false
    requestAnimationFrame(() => (tagRef.current ?? appRef.current)?.focus({ preventScroll: true }))
  }

  const tag = tagInfo({ load, canOpen: data.canOpen, more: data.more, bud: webgl && bud, gate })
  const onTag = () => (tag.action === 'open' ? void open() : tag.action === 'retry' ? void (retryOpen.current ? open() : reload()) : undefined)
  const poem = reading && data.poems[reading.idx]

  return (
    <div className="app" lang="es" ref={appRef} tabIndex={-1}>
      {webgl && (
        <div className="stage" aria-hidden="true">
          <SceneBoundary onFail={() => setWebgl(false)}>
            <Suspense fallback={null}>
              <Garden count={data.poems.length} canOpen={canOpen && load === 'ok'} focus={focus} reduced={reduced} onTap={tap} onFocused={signal} onBloomed={signal} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}

      <nav className={webgl ? 'sr' : 'plain'} aria-label="Poemas">
        {!webgl && <p className="plain-note">El jardín no se pudo dibujar, pero tus poemas siguen aquí.</p>}
        <ul>
          {data.poems.map((p, i) => (
            <li key={i}>
              <button type="button" onClick={() => void reread(i)}>
                {webgl ? `Releer: ${label(p)}` : label(p)}
              </button>
            </li>
          ))}
          {canOpen && load === 'ok' && (
            <li>
              <button type="button" onClick={() => void open()}>
                Abrir la rosa de hoy
              </button>
            </li>
          )}
        </ul>
      </nav>

      <div className="tag-wrap" role="status">
        {tag.action === 'none' ? (
          <p className="tag">{tag.text}</p>
        ) : (
          <button type="button" className="tag" ref={tagRef} onClick={onTag}>
            {tag.text}
          </button>
        )}
        {gate && load === 'ok' && (
          <button type="button" className="tag-alt" onClick={() => void open()}>
            Abrir aquí de todos modos
          </button>
        )}
      </div>

      <InstallHint hidden={!!reading} forced={!!gate} />

      {poem && reading && <Poem poem={poem} fresh={reading.fresh} reduced={reduced} onClose={close} />}
    </div>
  )
}
