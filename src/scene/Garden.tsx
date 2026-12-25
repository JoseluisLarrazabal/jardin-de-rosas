import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { assign, bedAt, bedLayout, bedOrigin, bedsDrawn, fenceArcs, fenceGaps, FENCE_X, FENCE_Z, inGap, MAX_BUDS, mulberry, pathX, clampZoom, pinchZoom, RX, RZ, sinkOf, SLOT_COUNT, slotOf, spring, viewDistance, type Bud, type Slot } from '../logic'
import Ambient from './Ambient'
import { ContactShadows, Grass, softTexture, Wind } from './Ground'

const DEG = Math.PI / 180
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeO = (k: number) => 1 - Math.pow(1 - k, 3)
const L = (color: number, o: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...o })
const ROSE_SCALE = 0.8

/* ---------- rosa procedural: pétalos opacos, apertura 0..1 ---------- */
// de dentro hacia fuera; c0: inclinación cerrada, c1: abierta; lip: el borde se vuelve hacia fuera
const LAYERS = [
  { n: 3, r: 0.016, h: 0.29, w: 0.2, y: 0.035, c0: -0.1, c1: 0.06, lip: false, color: 0x720923 },
  { n: 4, r: 0.04, h: 0.31, w: 0.23, y: 0.025, c0: -0.13, c1: 0.24, lip: false, color: 0x8d0f2e },
  { n: 5, r: 0.066, h: 0.32, w: 0.24, y: 0.012, c0: -0.16, c1: 0.46, lip: false, color: 0xb11b3e },
  { n: 5, r: 0.094, h: 0.33, w: 0.29, y: 0, c0: -0.19, c1: 0.7, lip: true, color: 0xd13756 },
  { n: 5, r: 0.122, h: 0.34, w: 0.34, y: -0.014, c0: -0.22, c1: 0.94, lip: true, color: 0xe96079 },
  { n: 5, r: 0.15, h: 0.34, w: 0.38, y: -0.03, c0: -0.24, c1: 1.18, lip: true, color: 0xf7929f },
]
const LCOL = LAYERS.map((Ly) => new THREE.Color(Ly.color))
/** Pétalo de tamaño 1 × 1: un casco redondo que abraza el eje. Las capas quedan una dentro de otra y, en cada capa,
 * un lado va por fuera y el otro por dentro para montar sobre el vecino sin atravesarlo. */
const SPAN = 0.8 // medio ángulo del casco
function petalGeometry(lip: boolean) {
  const g = new THREE.PlaneGeometry(1, 1, 10, 8)
  const p = g.attributes.position
  const col = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2 // -1..1
    const v = p.getY(i) + 0.5
    const wide = (0.34 + 0.66 * Math.sin((Math.min(v, 0.7) / 0.7) * Math.PI * 0.5)) * 1.16
    const x = (Math.sin(u * SPAN) / (2 * Math.sin(SPAN))) * wide
    const y = v * (1 - (0.24 * u ** 4 + 0.06 * u * u) * v * v) // punta redonda
    const cup = ((Math.cos(u * SPAN) - 1) / (2 * Math.sin(SPAN))) * wide
    const flare = lip ? 0.16 * Math.max(0, (v - 0.66) / 0.34) ** 2 : 0
    p.setXYZ(i, x, y - flare * 0.2, cup + 0.16 * Math.sin(v * Math.PI * 0.8) + 0.075 * u + flare)
    col.fill(0.66 + 0.36 * v + 0.16 * v ** 6, i * 3, i * 3 + 3) // base en sombra, canto claro
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}
// una malla instanciada por forma: pétalos de dentro y pétalos con borde vuelto
const petalGeo = [petalGeometry(false), petalGeometry(true)]
const hitGeo = new THREE.SphereGeometry(0.45, 8, 6)
const hitMat = new THREE.MeshBasicMaterial()
const petalPose = new THREE.Object3D()
petalPose.rotation.order = 'YXZ'
const stemMat = L(0x6e8f5c)
const leafMat = L(0x7fa06b, { side: THREE.DoubleSide })
const calyxMat = L(0x5e8250)
const stemGeo = new THREE.CylinderGeometry(0.016, 0.02, 1, 6)
const leafGeo = new THREE.SphereGeometry(0.1, 10, 6)
const calyxGeo = new THREE.ConeGeometry(0.085, 0.17, 8)
const budCalyxGeo = new THREE.ConeGeometry(0.07, 0.13, 8).rotateX(Math.PI)

let dotTex: THREE.CanvasTexture | null = null
const dotTexture = () => {
  if (dotTex) return dotTex
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, 'rgba(255,224,150,.95)')
  gr.addColorStop(0.35, 'rgba(255,200,120,.45)')
  gr.addColorStop(1, 'rgba(255,200,120,0)')
  g.fillStyle = gr
  g.fillRect(0, 0, 128, 128)
  return (dotTex = new THREE.CanvasTexture(c))
}

const SP = 14
function buildRose(slot: Slot) {
  const rng = mulberry(slot.seed)
  const group = new THREE.Group()
  const head = new THREE.Group()
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0xff9a6e, emissiveIntensity: 0 })
  const H = slot.stem
  head.position.y = H
  const stem = new THREE.Mesh(stemGeo, stemMat)
  stem.scale.y = H
  stem.position.y = H / 2
  group.add(stem)
  for (let k = 0; k < 2; k++) {
    const lf = new THREE.Mesh(leafGeo, leafMat)
    const a = k * Math.PI + rng()
    lf.scale.set(1.1, 0.1, 0.55)
    lf.position.set(Math.cos(a) * 0.12, H * (0.32 + k * 0.14), Math.sin(a) * 0.12)
    lf.rotation.set(0, -a, 0.45)
    group.add(lf)
  }
  const cal = new THREE.Mesh(calyxGeo, calyxMat)
  cal.rotation.x = Math.PI
  cal.position.y = -0.03
  head.add(cal)
  const meshes = petalGeo.map((geo, g) => {
    const m = new THREE.InstancedMesh(geo, mat, LAYERS.reduce((n, Ly) => n + (Number(Ly.lip) === g ? Ly.n : 0), 0))
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 0.8) // fija: los pétalos se mueven al abrir
    head.add(m)
    return m
  })
  const used = [0, 0]
  const petals: { m: THREE.InstancedMesh; i: number; li: number; a: number; jit: number; size: number }[] = []
  LAYERS.forEach((Ly, li) => {
    for (let k = 0; k < Ly.n; k++) {
      const a = (k / Ly.n) * Math.PI * 2 + li * 2.4 + (rng() - 0.5) * 0.12
      const g = Number(Ly.lip)
      const i = used[g]++
      meshes[g].setColorAt(i, LCOL[li])
      petals.push({ m: meshes[g], i, li, a, jit: (rng() - 0.5) * 0.06, size: 0.97 + rng() * 0.06 })
    }
  })
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), transparent: true, depthWrite: false, opacity: 0 }))
  halo.renderOrder = 2
  halo.position.y = 0.2
  head.add(halo)
  const spPos = new Float32Array(SP * 3)
  const spSeed = Array.from({ length: SP }, () => [rng() * 6.28, rng(), 0.25 + rng() * 0.4])
  const spGeo = new THREE.BufferGeometry()
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3))
  const sparks = new THREE.Points(
    spGeo,
    new THREE.PointsMaterial({ map: dotTexture(), size: 0.16, transparent: true, depthWrite: false, color: 0xffe9a8 }),
  )
  sparks.frustumCulled = false
  group.add(sparks)
  group.add(head)
  group.scale.setScalar(ROSE_SCALE)
  group.rotation.y = rng() * 6.28
  // resortes de la cabeza cuando la rozan (inclinación en x y en z)
  const sway = { x: { a: 0, v: 0 }, z: { a: 0, v: 0 } }
  return { group, head, meshes, petals, mat, halo, sparks, spPos, spGeo, spSeed, H, ph: rng() * 6.28, sway }
}

const touch = new THREE.Vector3()
/** Empuja la cabeza hacia el lado contrario al punto rozado. */
function brush(r: ReturnType<typeof buildRose>, point: THREE.Vector3) {
  r.group.worldToLocal(touch.copy(point))
  const d = Math.hypot(touch.x, touch.z) || 1
  r.sway.x.v = (-touch.z / d) * 3.2
  r.sway.z.v = (touch.x / d) * 3.2
}

function applyOpen(r: ReturnType<typeof buildRose>, o: number) {
  for (const p of r.petals) {
    const Ly = LAYERS[p.li]
    const k = easeO(clamp((o - (LAYERS.length - 1 - p.li) * 0.088) / 0.56, 0, 1)) // primero los de fuera
    petalPose.position.set(Math.sin(p.a) * Ly.r, Ly.y + 0.02, Math.cos(p.a) * Ly.r)
    petalPose.rotation.set(lerp(Ly.c0, Ly.c1 + p.jit, k), p.a, 0)
    // cerrada, la cuchara y el borde van recogidos; al abrir se despliegan
    petalPose.scale.set(Ly.w * p.size, Ly.h * p.size, Ly.w * p.size * lerp(0.6, 1, k))
    petalPose.updateMatrix()
    p.m.setMatrixAt(p.i, petalPose.matrix)
  }
  for (const m of r.meshes) m.instanceMatrix.needsUpdate = true
  r.head.scale.setScalar(lerp(0.9, 1, easeO(o)))
}

interface RoseProps {
  slot: Slot
  open: boolean
  glow: boolean
  reduced: boolean
  onTap: () => void
  onBloomed: () => void
}
function Rose({ slot, open, glow, reduced, onTap, onBloomed }: RoseProps) {
  const r = useMemo(() => buildRose(slot), [slot])
  const st = useRef({ o: open ? 1 : 0, shown: -1, g: 0 })
  useEffect(
    () => () => {
      r.meshes.forEach((m) => m.dispose())
      r.mat.dispose()
      r.halo.material.dispose()
      r.sparks.material.dispose()
      r.spGeo.dispose()
    },
    [r],
  )
  useFrame((state, dtRaw) => {
    const s = st.current
    const dt = Math.min(dtRaw, 0.05)
    const goal = open ? 1 : 0
    const prev = s.o
    s.o = reduced ? goal : s.o + clamp(goal - s.o, -dt * 0.5, dt * 0.5) // ~2 s de apertura
    if (prev < 1 && s.o >= 1) onBloomed()
    if (s.o !== s.shown) {
      applyOpen(r, s.o)
      s.shown = s.o
    }
    const t = state.clock.elapsedTime
    if (!reduced) {
      spring(r.sway.x, dt)
      spring(r.sway.z, dt)
      r.head.rotation.z = Math.sin(t * 0.9 + r.ph) * 0.025 + r.sway.z.a
      r.head.rotation.x = Math.cos(t * 0.7 + r.ph) * 0.02 + r.sway.x.a
    }
    s.g += ((glow ? 1 : 0) - s.g) * (1 - Math.exp(-dt * 3))
    const g = s.g * (1 - s.o)
    const pulse = reduced ? 0.7 : 0.5 + 0.5 * Math.sin(t * 2.6)
    r.mat.emissiveIntensity = g * (0.22 + 0.3 * pulse)
    r.halo.visible = g > 0.02
    r.halo.material.opacity = g * (0.55 + 0.4 * pulse)
    r.halo.scale.setScalar(lerp(1.2, 1.8, pulse))
    r.sparks.visible = g > 0.02 && !reduced
    if (r.sparks.visible) {
      for (let i = 0; i < SP; i++) {
        const q = r.spSeed[i]
        const u = (t * q[2] * 0.35 + q[1]) % 1
        const a = q[0] + t * 0.4
        r.spPos[i * 3] = Math.cos(a) * (0.25 + u * 0.25)
        r.spPos[i * 3 + 1] = r.H + 0.1 + u * 0.9
        r.spPos[i * 3 + 2] = Math.sin(a) * (0.25 + u * 0.25)
      }
      r.spGeo.attributes.position.needsUpdate = true
      r.sparks.material.opacity = g
    }
  })
  return (
    <group position={[slot.x, 0, slot.z]}>
      <primitive object={r.group} />
      {/* zona táctil invisible: ~1,1 unidades de diámetro, > 44 px en un móvil */}
      {/* visible={false}: three no la dibuja pero la sigue raycasteando */}
      <mesh
        geometry={hitGeo}
        material={hitMat}
        visible={false}
        position={[0, (slot.stem + 0.25) * ROSE_SCALE, 0]}
        onPointerOver={(e) => !reduced && brush(r, e.point)}
        onClick={(e) => {
          if (e.delta > 6) return // fue un arrastre
          e.stopPropagation()
          onTap()
        }}
      />
    </group>
  )
}

/* ---------- capullos decorativos (y puestos aún sin usar): una sola malla instanciada ---------- */
const BUD_COLORS = ['#C0213F', '#E4607A', '#F08FA2', '#A81C3C', '#E87B8C', '#F4B1BE'].map((h) => new THREE.Color(h))
function Buds({ items }: { items: Bud[] }) {
  const bud = useRef<THREE.InstancedMesh>(null)
  const cal = useRef<THREE.InstancedMesh>(null)
  const stm = useRef<THREE.InstancedMesh>(null)
  const lf = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const dm = new THREE.Object3D()
    items.forEach((d, i) => {
      dm.rotation.set(0, d.a, 0)
      dm.position.set(d.x, d.h + 0.13 * d.s, d.z)
      dm.scale.set(d.s, d.s * 1.5, d.s)
      dm.updateMatrix()
      bud.current!.setMatrixAt(i, dm.matrix)
      bud.current!.setColorAt(i, BUD_COLORS[d.c])
      dm.position.set(d.x, d.h, d.z)
      dm.scale.set(d.s, d.s, d.s)
      dm.updateMatrix()
      cal.current!.setMatrixAt(i, dm.matrix)
      dm.position.set(d.x, d.h / 2, d.z)
      dm.scale.set(1, d.h, 1)
      dm.updateMatrix()
      stm.current!.setMatrixAt(i, dm.matrix)
      for (let k = 0; k < 2; k++) {
        const a = d.a + k * Math.PI
        dm.position.set(d.x + Math.cos(a) * 0.08, d.h * (0.3 + k * 0.15), d.z + Math.sin(a) * 0.08)
        dm.rotation.set(0, -a, 0.45)
        dm.scale.set(0.8, 0.09, 0.45)
        dm.updateMatrix()
        lf.current!.setMatrixAt(i * 2 + k, dm.matrix)
      }
    })
    for (const [m, n] of [[bud, 1], [cal, 1], [stm, 1], [lf, 2]] as const) {
      const im = m.current!
      im.count = items.length * n
      im.instanceMatrix.needsUpdate = true
      if (im.instanceColor) im.instanceColor.needsUpdate = true
    }
  }, [items])
  return (
    <>
      <instancedMesh ref={bud} args={[undefined, undefined, MAX_BUDS]} frustumCulled={false}>
        <sphereGeometry args={[0.1, 12, 10]} />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={cal} args={[budCalyxGeo, calyxMat, MAX_BUDS]} frustumCulled={false} />
      <instancedMesh ref={stm} args={[stemGeo, stemMat, MAX_BUDS]} frustumCulled={false} />
      <instancedMesh ref={lf} args={[leafGeo, leafMat, MAX_BUDS * 2]} frustumCulled={false} />
    </>
  )
}

/* ---------- diorama: peana, musgo, anillo dorado, vallita, piedras, sombra ---------- */
function buildBase(gaps: ReturnType<typeof fenceGaps>) {
  const g = new THREE.Group()
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.04, 0.5, 64), L(0xf1d5d2))
  plinth.scale.set(RX + 0.12, 1, RZ + 0.12)
  plinth.position.y = -0.27
  const moss = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 64), L(0xa9c088))
  moss.scale.set(RX, 1, RZ)
  moss.position.y = -0.04
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.017, 6, 96), L(0xd9b554))
  ring.rotation.x = Math.PI / 2
  ring.scale.set(RX + 0.12, RZ + 0.12, 1)
  ring.position.y = -0.015
  g.add(plinth, moss, ring)
  const FX = FENCE_X
  const FZ = FENCE_Z
  const posts: number[] = []
  for (let i = 0; i < 52; i++) {
    const t = (i / 52) * Math.PI * 2
    if (!inGap(t, gaps)) posts.push(t)
  }
  const postMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.34, 0.05), L(0xfbefe6), posts.length)
  const capMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 8, 6), L(0xd9b554), posts.length)
  const dm = new THREE.Object3D()
  posts.forEach((t, i) => {
    dm.position.set(Math.cos(t) * FX, 0.13, Math.sin(t) * FZ)
    dm.rotation.set(0, -Math.atan2(FZ * Math.cos(t), -FX * Math.sin(t)), 0)
    dm.updateMatrix()
    postMesh.setMatrixAt(i, dm.matrix)
    dm.position.y = 0.32
    dm.updateMatrix()
    capMesh.setMatrixAt(i, dm.matrix)
  })
  g.add(postMesh, capMesh)
  const rail = L(0xfbefe6)
  for (const [from, len] of fenceArcs(gaps)) {
    for (const y of [0.14, 0.26]) {
      const tg = new THREE.TorusGeometry(1, 0.012, 5, Math.ceil((96 * len) / (Math.PI * 2)), len)
      tg.rotateZ(from)
      const r = new THREE.Mesh(tg, rail)
      r.rotation.x = Math.PI / 2
      r.scale.set(FX, FZ, 1)
      r.position.y = y
      g.add(r)
    }
  }
  const stones = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 10), L(0xefdcd2), 6)
  for (let i = 0; i < 6; i++) {
    const z = 3.45 - i * 0.36
    dm.position.set(pathX(z), 0.03, z)
    dm.rotation.set(0, i, 0)
    dm.scale.set(1.1 - i * 0.03, 1, 0.8)
    dm.updateMatrix()
    stones.setMatrixAt(i, dm.matrix)
  }
  g.add(stones)
  return g
}
function buildShadow() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')!
  const gr = x.createRadialGradient(64, 64, 10, 64, 64, 64)
  gr.addColorStop(0, 'rgba(75,32,48,.38)')
  gr.addColorStop(1, 'rgba(75,32,48,0)')
  x.fillStyle = gr
  x.fillRect(0, 0, 128, 128)
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  )
  m.rotation.x = -Math.PI / 2
  m.scale.set(RX * 2.6, RZ * 2.45, 1)
  m.position.y = -0.53
  return m
}

/* ---------- cámara: un dedo gira, dos (o la rueda) acercan; enfocar acerca la cámara con la rosa en la mitad alta ---------- */
const LOOK0 = new THREE.Vector3(0, 0.2, 0.2)
interface RigProps {
  focus: number | null
  bed: number | null
  reduced: boolean
  garden: React.RefObject<THREE.Group | null>
  onFocused: () => void
  /** cantero más cercano a la cámara, en cada fotograma */
  onCamBed: (bed: number) => void
}
function Rig({ focus, bed, reduced, garden, onFocused, onCamBed }: RigProps) {
  const gl = useThree((s) => s.gl)
  const s = useRef({ yaw: 0, yawS: 0, zoom: 1, zoomS: 1, lock: false, f: 0, last: 0, told: false, cx: 0, cz: 0, ready: false })
  const tmp = useMemo(() => ({ look: new THREE.Vector3(), head: new THREE.Vector3(), pos: new THREE.Vector3() }), [])
  if (focus !== null) s.current.last = focus
  s.current.lock = focus !== null // leyendo: los gestos no mueven nada
  useEffect(() => {
    s.current.zoom = 1
  }, [bed])
  useEffect(() => {
    const el = gl.domElement
    const fingers = new Map<number, { x: number; y: number }>()
    let pinched = false // hubo dos dedos: hasta soltar todos no se gira ni se toca nada
    const pd = (e: PointerEvent) => {
      if (!fingers.size) pinched = false
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (fingers.size > 1) pinched = true
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* sin captura: pointerup cubre el caso normal */
      }
    }
    const pm = (e: PointerEvent) => {
      const p = fingers.get(e.pointerId)
      if (!p) return
      const q = s.current
      if (!q.lock) {
        if (!pinched) q.yaw += (e.clientX - p.x) * 0.006
        else if (fingers.size === 2)
          for (const o of fingers.values()) if (o !== p) q.zoom = pinchZoom(q.zoom, Math.hypot(p.x - o.x, p.y - o.y), Math.hypot(e.clientX - o.x, e.clientY - o.y))
      }
      p.x = e.clientX
      p.y = e.clientY
    }
    const pu = (e: PointerEvent) => fingers.delete(e.pointerId)
    // R3F escucha en el contenedor del canvas: cortando aquí, soltar un pellizco no abre rosas
    const click = (e: MouseEvent) => pinched && e.stopPropagation()
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (!s.current.lock) s.current.zoom = clampZoom(s.current.zoom * Math.exp(-e.deltaY * 0.0015))
    }
    el.addEventListener('pointerdown', pd)
    el.addEventListener('pointermove', pm)
    el.addEventListener('pointerup', pu)
    el.addEventListener('pointercancel', pu)
    el.addEventListener('lostpointercapture', pu)
    el.addEventListener('click', click)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', pd)
      el.removeEventListener('pointermove', pm)
      el.removeEventListener('pointerup', pu)
      el.removeEventListener('pointercancel', pu)
      el.removeEventListener('lostpointercapture', pu)
      el.removeEventListener('click', click)
      el.removeEventListener('wheel', wheel)
    }
  }, [gl])
  useFrame(({ camera, size }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const q = s.current
    const cam = camera as THREE.PerspectiveCamera
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 12)
    if (!q.lock) q.yawS += (q.yaw - q.yawS) * ease
    q.zoomS += (q.zoom - q.zoomS) * ease
    // viaja al cantero actual (el primero que llega se coloca de golpe) y el giro es alrededor de su centro
    const o = bedOrigin(bed ?? 0)
    const k = reduced || !q.ready ? 1 : 1 - Math.exp(-dt * 4)
    q.cx += (o.x - q.cx) * k
    q.cz += (o.z - q.cz) * k
    if (bed !== null) {
      q.ready = true
      onCamBed(bedAt(q.cx))
    }
    if (garden.current) {
      garden.current.rotation.y = q.yawS
      tmp.pos.set(q.cx, 0, q.cz).applyAxisAngle(THREE.Object3D.DEFAULT_UP, q.yawS)
      garden.current.position.set(q.cx - tmp.pos.x, 0, q.cz - tmp.pos.z)
      // canteros y pasos que el giro puso delante del que se mira: se hunden fuera de la vista
      const [sin, cos] = [Math.sin(q.yawS), Math.cos(q.yawS)]
      for (const child of garden.current.children) {
        const ends = child.userData.ends as { x: number; z: number }[] | undefined
        if (!ends) continue
        let front = -Infinity
        for (const p of ends) front = Math.max(front, (p.z - q.cz) * cos - (p.x - q.cx) * sin)
        const sink = sinkOf(front)
        child.position.y = -14 * sink
        child.visible = sink < 1
      }
      garden.current.updateMatrixWorld(true)
    }
    const goal = focus !== null ? 1 : 0
    q.f = reduced || Math.abs(goal - q.f) < 0.002 ? goal : q.f + (goal - q.f) * (1 - Math.exp(-dt * 4))
    if (focus === null) q.told = false
    else if (!q.told && q.f >= 0.995) {
      q.told = true
      onFocused()
    }
    const tanH = Math.tan((cam.fov * DEG) / 2)
    const aspect = size.width / size.height
    const el = lerp(52, 42, q.f) * DEG
    // la vista enfocada no depende del giro ni del zoom; al cerrar se vuelve a los que había
    const dist = lerp(viewDistance(q.yawS, aspect, tanH) / q.zoomS, viewDistance(0, aspect, tanH) * 0.78, q.f)
    tmp.look.set(LOOK0.x + q.cx, LOOK0.y, LOOK0.z + q.cz)
    if (q.f > 0) {
      const { bed: sb, slot } = slotOf(q.last)
      const sl = bedLayout(sb).slots[slot]
      const so = bedOrigin(sb)
      tmp.head.set(so.x + sl.x, (sl.stem + 0.1) * ROSE_SCALE, so.z + sl.z)
      garden.current?.localToWorld(tmp.head)
      // la rosa queda en el ~22 % superior de la pantalla; la hoja ocupa como mucho el 60 % de abajo
      const shift = 0.3 * 2 * dist * tanH
      tmp.head.y -= Math.cos(el) * shift
      tmp.head.z += Math.sin(el) * shift
      tmp.look.lerp(tmp.head, q.f)
    }
    cam.position.set(tmp.look.x, tmp.look.y + Math.sin(el) * dist, tmp.look.z + Math.cos(el) * dist)
    cam.lookAt(tmp.look)
  })
  return null
}

/* paso entre el cantero `bed - 1` y el `bed`: piedras planas sobre cada cantero e islitas en el aire, hechas como la peana */
const PLINTH_Y = -0.53
function buildStones(bed: number) {
  const a = bedOrigin(bed - 1)
  const b = bedOrigin(bed)
  const len = Math.hypot(b.x - a.x, b.z - a.z)
  const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len]
  // radio de la valla y de la peana en la dirección del paso (igual desde los dos canteros)
  const fence = 1 / Math.hypot(ux / FENCE_X, uz / FENCE_Z)
  const edge = 1 / Math.hypot(ux / (RX + 0.12), uz / (RZ + 0.12))
  const third = (len - 2 * edge) / 3
  const R = third * 0.41 // las islitas no se tocan entre sí ni con las peanas
  const at = (s: number) => ({ x: a.x + ux * s, z: a.z + uz * s })
  const isles = [0.5, 1.5, 2.5].map((k) => at(edge + third * k))
  const flat = [...[fence, fence + 0.32, len - fence - 0.32, len - fence].map(at), ...isles]

  const g = new THREE.Group()
  g.userData.ends = [a, b]
  const dm = new THREE.Object3D()
  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    spots: { x: number; z: number }[],
    y: number,
    scale: (i: number) => [number, number, number],
  ) => {
    const m = new THREE.InstancedMesh(geo, mat, spots.length)
    spots.forEach((p, i) => {
      dm.position.set(p.x, y, p.z)
      dm.rotation.set(0, i * 1.7, 0)
      dm.scale.set(...scale(i))
      dm.updateMatrix()
      m.setMatrixAt(i, dm.matrix)
    })
    g.add(m)
  }
  const cyl = (top: number, bottom: number, h: number) => new THREE.CylinderGeometry(top, bottom, h, 28)
  add(cyl(R, R * 1.05, 0.5), L(0xf1d5d2), isles, -0.27, () => [1, 1, 1])
  add(cyl(R * 0.9, R * 0.9, 0.12), L(0xa9c088), isles, -0.04, () => [1, 1, 1])
  add(new THREE.TorusGeometry(R, 0.015, 6, 40).rotateX(Math.PI / 2), L(0xd9b554), isles, -0.015, () => [1, 1, 1])
  add(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 10), L(0xefdcd2), flat, 0.032, (i) => [1.05 - (i % 3) * 0.08, 1, 0.85])
  add(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: softTexture(), transparent: true, depthWrite: false, opacity: 0.6 }),
    isles,
    PLINTH_Y + 0.004,
    () => [R * 3, 1, R * 3],
  )
  return g
}
function Stones({ bed }: { bed: number }) {
  const g = useMemo(() => buildStones(bed), [bed])
  // sin disposeTree: la textura de la sombra es compartida
  useEffect(
    () => () => {
      for (const m of g.children as THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>[]) {
        m.dispose()
        m.geometry.dispose()
        m.material.dispose()
      }
    },
    [g],
  )
  return <primitive object={g} />
}

/** Libera de la GPU lo que se creó a mano (React Three Fiber no lo hace con <primitive>). */
function disposeTree(root: THREE.Object3D) {
  root.traverse((n) => {
    if (n instanceof THREE.InstancedMesh) n.dispose()
    if (!(n instanceof THREE.Mesh)) return
    n.geometry.dispose()
    n.material.map?.dispose()
    n.material.dispose()
  })
}

interface BedProps {
  bed: number
  beds: number
  count: number
  canOpen: boolean
  reduced: boolean
  onTap: (i: number) => void
  onBloomed: () => void
}
function BedView({ bed, beds, count, canOpen, reduced, onTap, onBloomed }: BedProps) {
  // la valla se rehace si aparece un cantero vecino al que abrir paso
  const last = bed >= beds - 1
  const base = useMemo(() => buildBase(fenceGaps(bed, last ? bed + 1 : bed + 2)), [bed, last])
  const shadow = useMemo(buildShadow, [])
  useEffect(() => () => disposeTree(base), [base])
  useEffect(() => () => disposeTree(shadow), [shadow])
  const a = useMemo(() => assign(count, canOpen, bed), [count, canOpen, bed])
  const rest = a.glow ? [...a.roses, a.glow] : a.roses
  const o = bedOrigin(bed)
  const spots = useMemo(
    () => [
      ...[...a.roses, ...(a.glow ? [a.glow] : [])].map((p) => ({ x: p.x, z: p.z, r: 0.36 })),
      ...a.buds.map((p) => ({ x: p.x, z: p.z, r: 0.2 * p.s })),
    ],
    [a],
  )
  return (
    <group position={[o.x, 0, o.z]} userData={{ ends: [o] }}>
      <primitive object={shadow} />
      <primitive object={base} />
      <Grass bed={bed} />
      <ContactShadows spots={spots} />
      <Buds items={a.buds} />
      {rest.map((slot, i) => (
        <Rose
          key={slot.seed}
          slot={slot}
          open={i < a.roses.length}
          glow={i === a.glowIdx}
          reduced={reduced}
          onTap={() => onTap(bed * SLOT_COUNT + i)}
          onBloomed={onBloomed}
        />
      ))}
    </group>
  )
}

function Scene(props: GardenProps) {
  const garden = useRef<THREE.Group>(null)
  const [camBed, setCamBed] = useState<number | null>(null)
  const bed = props.bed ?? 0
  return (
    <>
      {/* cielo cálido y rebote rosado; el sol, bajo y de lado, da volumen a los pétalos */}
      <hemisphereLight args={[0xfff6ec, 0xcf9a93, 1.4]} />
      <directionalLight args={[0xffdcae, 1.35]} position={[-5, 6, 4]} />
      <Wind reduced={props.reduced} />
      <group ref={garden}>
        {bedsDrawn(props.beds, bed, camBed ?? bed, props.count).map((k) => (
          <BedView key={k} bed={k} beds={props.beds} count={props.count} canOpen={props.canOpen} reduced={props.reduced} onTap={props.onTap} onBloomed={props.onBloomed} />
        ))}
        {Array.from({ length: props.beds - 1 }, (_, k) => (
          <Stones key={k} bed={k + 1} />
        ))}
        {/* espera a saber el cantero: si no, las mariposas cruzarían volando desde el primero */}
        {!props.reduced && props.bed !== null && <Ambient bed={camBed ?? bed} />}
      </group>
      <Rig focus={props.focus} bed={props.bed} reduced={props.reduced} garden={garden} onFocused={props.onFocused} onCamBed={setCamBed} />
    </>
  )
}

export interface GardenProps {
  count: number
  /** canteros visibles */
  beds: number
  /** cantero al que viaja la cámara (null: aún sin datos) */
  bed: number | null
  canOpen: boolean
  focus: number | null
  reduced: boolean
  onTap: (i: number) => void
  /** la cámara terminó de acercarse a la rosa enfocada */
  onFocused: () => void
  /** una rosa terminó de abrirse */
  onBloomed: () => void
}

export default function Garden(props: GardenProps) {
  const [epoch, setEpoch] = useState(0)
  const [visible, setVisible] = useState(!document.hidden)
  useEffect(() => {
    const f = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  return (
    <Canvas
      key={epoch}
      className="gl"
      flat
      dpr={[1, 1.5]}
      frameloop={visible ? 'always' : 'never'}
      camera={{ fov: 50, near: 0.5, far: 80, position: [0, 12, 10] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      onCreated={({ gl }) => {
        const el = gl.domElement
        el.addEventListener('webglcontextlost', (e) => e.preventDefault())
        el.addEventListener('webglcontextrestored', () => setEpoch((n) => n + 1))
      }}
    >
      <Scene {...props} />
    </Canvas>
  )
}
