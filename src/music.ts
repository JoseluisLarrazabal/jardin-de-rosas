// Caja de música generada con WebAudio: sin archivos ni dependencias. Vals de nana propio, en re mayor.
import { mulberry } from './logic'

export const BEAT = 0.72 // segundos por pulso
export const LOOP_BEATS = 17 * 3 // 16 compases de tema y uno de aire
export const VOLUME = 0.9

export interface Note {
  /** pulsos desde el comienzo de la vuelta */
  t: number
  midi: number
  vel: number
}

// melodía, un compás por fila: [nota, pulsos]
const THEME = [
  [[78, 2], [81, 1]],
  [[74, 1.5], [76, 0.5], [78, 1]],
  [[71, 2], [74, 1]],
  [[76, 3]],
  [[78, 2], [74, 1]],
  [[73, 1.5], [69, 0.5], [78, 1]],
  [[79, 1], [76, 1], [71, 1]],
  [[73, 2], [76, 1]],
  [[74, 1], [79, 2]],
  [[76, 1.5], [73, 0.5], [69, 1]],
  [[69, 1], [73, 2]],
  [[74, 2], [78, 1]],
  [[79, 1.5], [78, 0.5], [74, 1]],
  [[76, 1], [79, 1], [71, 1]],
  [[73, 1], [76, 1], [79, 1]],
  [[78, 1], [74, 2]],
]
// acompañamiento de vals, un compás por fila: bajo y dos notas suaves
const CHORDS = [
  [50, 57, 66], [59, 62, 66], [55, 59, 62], [57, 61, 64], [50, 57, 66], [54, 57, 61], [55, 59, 62], [57, 61, 64],
  [55, 59, 62], [57, 61, 64], [54, 57, 61], [59, 62, 66], [55, 59, 62], [52, 55, 59], [57, 61, 67], [50, 57, 66],
]

/** Las notas de la vuelta `loop`: tres variantes que se turnan, con un pulso apenas humano. */
export function melody(loop: number): Note[] {
  const v = loop % 3
  const rng = mulberry(31 + loop)
  const notes: Note[] = []
  const add = (t: number, midi: number, vel: number) =>
    notes.push({ t: Math.max(0, t + (rng() - 0.5) * 0.04), midi, vel: vel * (0.9 + rng() * 0.2) })
  THEME.forEach((bar, b) => {
    const high = v === 2 && b >= 8 // tercera vuelta: la segunda mitad, una octava arriba y más bajito
    let t = b * 3
    for (const [midi, len] of bar) {
      add(t, high ? midi + 12 : midi, high ? 0.5 : 0.8)
      if (v === 1 && t === b * 3 && b % 4 === 0) add(t + 0.12, midi - 12, 0.3)
      t += len
    }
    const [low, mid, top] = CHORDS[b]
    add(b * 3, low, 0.4)
    add(b * 3 + (v === 1 ? 1.5 : 1), mid, 0.24)
    if (v !== 2) add(b * 3 + 2, top, 0.24)
  })
  if (v === 2) add(48, 86, 0.25) // una campanita en el compás de aire
  return notes.sort((a, b) => a.t - b.t)
}

// lámina de caja de música: fundamental larga y dos parciales cortos [múltiplo, amplitud, segundos]
const PARTIALS = [[1, 1, 2.2], [3, 0.12, 0.7], [6.27, 0.05, 0.2]]

export function pluck(ctx: BaseAudioContext, out: AudioNode, midi: number, t: number, vel: number) {
  const f = 440 * 2 ** ((midi - 69) / 12)
  for (const [mult, amp, decay] of PARTIALS) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = f * mult
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vel * amp * 0.22, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
    o.connect(g).connect(out)
    o.onended = () => g.disconnect()
    o.start(t)
    o.stop(t + decay + 0.02)
  }
}

// Safari en iPhone trata WebAudio como sonido de ambiente y el modo silencio lo calla; 'playback' suena igual que un video
const session = (type: 'playback' | 'auto') => {
  const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (s) s.type = type
}

export function createMusic() {
  let ctx: AudioContext | null = null
  let bus: GainNode
  let timer = 0
  // iOS puede dejar el contexto "interrumpido" al volver: cualquier toque lo reanuda
  const wake = () => {
    if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {})
  }
  return {
    /** Llamar dentro de un gesto del usuario (iOS). */
    start() {
      if (ctx) return
      session('playback') // antes de crear el contexto
      const c = (ctx = new AudioContext())
      void c.resume()
      bus = c.createGain()
      bus.gain.setValueAtTime(0, c.currentTime)
      bus.gain.linearRampToValueAtTime(VOLUME, c.currentTime + 1.2)
      bus.connect(c.destination)
      let loop = 0
      let notes = melody(loop)
      let i = 0
      let start = c.currentTime + 0.1
      // se programa con un segundo de adelanto; suspendido, el reloj no avanza y no se acumula nada
      const tick = () => {
        while (start + notes[i].t * BEAT < c.currentTime + 1) {
          pluck(c, bus, notes[i].midi, start + notes[i].t * BEAT, notes[i].vel)
          if (++i === notes.length) {
            i = 0
            start += LOOP_BEATS * BEAT
            notes = melody(++loop)
          }
        }
      }
      tick()
      timer = window.setInterval(tick, 200)
      document.addEventListener('visibilitychange', wake)
      document.addEventListener('pointerup', wake) // en táctil, pointerdown no cuenta como gesto
    },
    /** Apaga con un desvanecido y libera el contexto (lo ya programado muere con él). */
    stop() {
      if (!ctx) return
      const old = ctx
      ctx = null
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
      document.removeEventListener('pointerup', wake)
      bus.gain.cancelScheduledValues(old.currentTime)
      bus.gain.setValueAtTime(bus.gain.value, old.currentTime)
      bus.gain.linearRampToValueAtTime(0, old.currentTime + 0.5)
      setTimeout(() => {
        void old.close()
        if (!ctx) session('auto') // salvo que la hayan vuelto a encender
      }, 650)
    },
    /** Destello al abrirse una rosa; en silencio si la música está apagada. */
    chime() {
      if (!ctx) return
      const t = ctx.currentTime + 0.15
      ;[86, 90, 93].forEach((midi, k) => pluck(ctx!, bus, midi, t + k * 0.11, 0.35))
    },
  }
}

export const music = createMusic()
