import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMusic, LOOP_BEATS, melody } from './music'

describe('caja de música', () => {
  it('cada vuelta cabe en su compás, en orden, en re mayor y en el registro de la caja', () => {
    for (let loop = 0; loop < 6; loop++) {
      const notes = melody(loop)
      expect(notes.length).toBeGreaterThan(60)
      notes.forEach((n, i) => {
        expect(n.t).toBeGreaterThanOrEqual(i ? notes[i - 1].t : 0)
        expect(n.t).toBeLessThan(LOOP_BEATS)
        expect(n.midi).toBeGreaterThanOrEqual(50)
        expect(n.midi).toBeLessThanOrEqual(93)
        expect([1, 2, 4, 6, 7, 9, 11]).toContain(n.midi % 12)
        expect(n.vel).toBeGreaterThan(0)
        expect(n.vel).toBeLessThanOrEqual(1)
      })
    }
  })
  it('es repetible y varía de una vuelta a otra', () => {
    expect(melody(0)).toEqual(melody(0))
    const pitches = (k: number) => melody(k).map((n) => n.midi).join()
    expect(pitches(1)).not.toBe(pitches(0))
    expect(pitches(2)).not.toBe(pitches(0))
  })
})

describe('modo silencio del iPhone', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  it("pide la sesión 'playback' antes de crear el contexto y la suelta al apagar, salvo que se reencienda", () => {
    vi.useFakeTimers()
    const audioSession = { type: 'auto' }
    const atCreation: string[] = []
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} })
    const node = () => ({ gain: param(), frequency: param(), connect: (n: unknown) => n, disconnect() {}, start() {}, stop() {} })
    class FakeContext {
      currentTime = 0
      createGain = node
      createOscillator = node
      resume = async () => {}
      close = async () => {}
      constructor() {
        atCreation.push(audioSession.type)
      }
    }
    vi.stubGlobal('navigator', { audioSession })
    vi.stubGlobal('AudioContext', FakeContext)
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {} })
    const m = createMusic()
    m.start()
    expect(atCreation).toEqual(['playback'])
    m.stop()
    m.start()
    vi.advanceTimersByTime(1000)
    expect(audioSession.type).toBe('playback')
    m.stop()
    vi.advanceTimersByTime(1000)
    expect(audioSession.type).toBe('auto')
  })
})
