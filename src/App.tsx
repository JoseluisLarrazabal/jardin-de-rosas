import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { getState, openNext, type GardenState } from './api'
import { bedOf, bedsVisible, startBed, tagInfo, type Load } from './logic'
import { music } from './music'
import Book from './ui/Book'
import InstallHint from './ui/InstallHint'
import Poem from './ui/Poem'
import Tools from './ui/Tools'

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
  const [data, setData] = useState<GardenState>({ poems: [], canOpen: false, more: true, total: 0, offline: false })
  const [focus, setFocus] = useState<number | null>(null)
  const [bed, setBed] = useState<number | null>(null)
  const [reading, setReading] = useState<{ idx: number; fresh: boolean } | null>(null)
  const [webgl, setWebgl] = useState(hasWebGL)
  const busy = useRef(false)
  const retryOpen = useRef(false)
  const tagRef = useRef<HTMLButtonElement>(null)
  const appRef = useRef<HTMLDivElement>(null)
  const bookRef = useRef<HTMLButtonElement>(null)
  const [book, setBook] = useState(false)
  // apagada siempre al abrir: no se guarda
  const [musicOn, setMusicOn] = useState(false)
  useEffect(() => () => music.stop(), [])
  const toggleMusic = () => {
    try {
      if (musicOn) music.stop()
      else music.start() // dentro del toque: iOS no deja arrancar audio de otra forma
      setMusicOn(!musicOn)
    } catch {
      /* sin WebAudio: el botón queda apagado */
    }
  }

  const fail = () => setLoad('error')
  // sin escena no hay botón de música: que no quede sonando
  const sceneFailed = () => {
    music.stop()
    setMusicOn(false)
    setWebgl(false)
  }

  const reload = useCallback(async () => {
    setLoad('loading')
    try {
      const st = await getState()
      setData(st)
      setBed(startBed(st.poems.length, st.canOpen))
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
    setBook(false) // pudo abrirse mientras el servidor respondía
    setFocus(idx)
    setBed(bedOf(idx))
    if (!reduced && webgl) {
      await new Promise<void>((res) => {
        pending.current = { need: bloom ? 2 : 1, done: res }
        setTimeout(res, fresh ? 3500 : 1800)
      })
      pending.current.need = 0
    }
    setReading({ idx, fresh })
  }

  // Sin capullo (no hay próximo poema) no hay rosa que se abra ni onBloomed: no se espera a esa animación.
  const bud = data.more
  const beds = bedsVisible(data.poems.length, data.total)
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
        if (fresh) music.chime()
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

  const canOpen = data.canOpen
  const tap = (i: number) => (i < data.poems.length ? void reread(i) : canOpen ? void open() : undefined)

  const closeBook = () => {
    setBook(false)
    requestAnimationFrame(() => bookRef.current?.focus({ preventScroll: true }))
  }

  const close = () => {
    setReading(null)
    setFocus(null)
    busy.current = false
    requestAnimationFrame(() => (tagRef.current ?? appRef.current)?.focus({ preventScroll: true }))
  }

  const tag = tagInfo({ load, canOpen: data.canOpen, more: data.more, bud: webgl && bud, offline: data.offline })
  const onTag = () => (tag.action === 'open' ? void open() : tag.action === 'retry' ? void (retryOpen.current ? open() : reload()) : undefined)
  const poem = reading && data.poems[reading.idx]

  return (
    <div className="app" lang="es" ref={appRef} tabIndex={-1}>
      {webgl && (
        <div className="stage" aria-hidden="true">
          <SceneBoundary onFail={sceneFailed}>
            <Suspense fallback={null}>
              <Garden count={data.poems.length} beds={beds} bed={bed} canOpen={canOpen && load === 'ok'} focus={focus} reduced={reduced} onTap={tap} onFocused={signal} onBloomed={signal} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}

      {/* sin escena no hay rosas que tocar ni libro: la lista es el jardín */}
      {!webgl && (
        <nav className="plain" aria-label="Poemas">
          <p className="plain-note">El jardín no se pudo dibujar, pero tus poemas siguen aquí.</p>
          <ul>
            {data.poems.map((p, i) => (
              <li key={i}>
                <button type="button" onClick={() => void reread(i)}>
                  {label(p)}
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
      )}

      <div className="tag-wrap" role="status">
        {tag.action === 'none' ? (
          <p className="tag">{tag.text}</p>
        ) : (
          <button type="button" className="tag" ref={tagRef} onClick={onTag}>
            {tag.text}
          </button>
        )}
      </div>

      {/* con una rosa enfocada no se navega: su cantero podría dejar de dibujarse */}
      {webgl && beds > 1 && focus === null && bed !== null && (
        <nav className="beds" aria-label="Canteros">
          {/* aria-disabled y no disabled: al llegar al borde, el foco no se pierde */}
          <button type="button" className="bed-arrow" aria-label="Cantero anterior" aria-disabled={bed <= 0} onClick={() => setBed(Math.max(0, bed - 1))}>
            ‹
          </button>
          {Array.from({ length: beds }, (_, k) => (
            <button key={k} type="button" className="bed-dot" aria-label={`Cantero ${k + 1}`} aria-current={k === bed ? 'true' : undefined} onClick={() => setBed(k)} />
          ))}
          <button type="button" className="bed-arrow" aria-label="Cantero siguiente" aria-disabled={bed >= beds - 1} onClick={() => setBed(Math.min(beds - 1, bed + 1))}>
            ›
          </button>
        </nav>
      )}

      <header className="top">
        {!reading && <h1>Daniela's Garden of Flowers</h1>}
        <InstallHint hidden={!!reading} />
        {/* debajo de la ayuda: así no la empuja sobre el jardín */}
        {webgl && focus === null && (
          <Tools onBook={data.poems.length ? () => setBook(true) : null} bookRef={bookRef} music={musicOn} onMusic={toggleMusic} />
        )}
      </header>

      {book && (
        <Book
          titles={data.poems.map(label)}
          reduced={reduced}
          onPick={(i) => {
            setBook(false)
            void reread(i)
          }}
          onClose={closeBook}
        />
      )}
      {poem && reading && <Poem poem={poem} fresh={reading.fresh} reduced={reduced} onClose={close} />}
    </div>
  )
}
