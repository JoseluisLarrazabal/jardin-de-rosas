import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { grassSpots } from '../logic'

/* Lo que se apoya en el musgo (tapa en y = 0,02): pasto y sombras de contacto.
   Geometrías, materiales y textura se comparten entre canteros: aquí solo se liberan las instancias. */

/* ---------- sombra de contacto ---------- */
let soft: THREE.CanvasTexture | null = null
export const softTexture = () => {
  if (soft) return soft
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, 'rgba(48,28,24,.62)')
  gr.addColorStop(0.5, 'rgba(48,28,24,.34)')
  gr.addColorStop(1, 'rgba(48,28,24,0)')
  g.fillStyle = gr
  g.fillRect(0, 0, 64, 64)
  return (soft = new THREE.CanvasTexture(c))
}
const spotGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
let spotMat: THREE.MeshBasicMaterial | null = null

export function ContactShadows({ spots }: { spots: { x: number; z: number; r: number }[] }) {
  const mesh = useMemo(() => {
    spotMat ??= new THREE.MeshBasicMaterial({ map: softTexture(), transparent: true, depthWrite: false })
    const m = new THREE.InstancedMesh(spotGeo, spotMat, spots.length)
    const dm = new THREE.Object3D()
    spots.forEach((s, i) => {
      // corrida un poco al lado contrario de la luz
      dm.position.set(s.x + s.r * 0.18, 0.024, s.z - s.r * 0.18)
      dm.scale.setScalar(s.r * 2)
      dm.updateMatrix()
      m.setMatrixAt(i, dm.matrix)
    })
    return m
  }, [spots])
  useEffect(() => () => void mesh.dispose(), [mesh])
  return <primitive object={mesh} />
}

/* ---------- pasto ---------- */
const TUFTS = 850
const wind = { uTime: { value: 0 }, uWind: { value: 0 } }

/** Mata de tres briznas, un triángulo cada una; el color oscurece en la base. */
function tuftGeometry() {
  const pos: number[] = []
  const col: number[] = []
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1
    const [cx, cz] = [Math.cos(a) * 0.035, Math.sin(a) * 0.035]
    const [wx, wz] = [-Math.sin(a) * 0.022, Math.cos(a) * 0.022]
    const h = 0.18 - k * 0.035
    pos.push(cx - wx, 0, cz - wz, cx + wx, 0, cz + wz, cx * 2.4, h, cz * 2.4)
    col.push(0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 1.25, 1.25, 1.1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
}
const tuftGeo = tuftGeometry()
const tuftMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
tuftMat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, wind)
  s.vertexShader = 'uniform float uTime;\nuniform float uWind;\n' + s.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    float sway = sin(uTime * 1.7 + instanceMatrix[3].x * 1.9 + instanceMatrix[3].z * 1.3);
    transformed.x += sway * uWind * position.y * 0.35;`,
  )
}
const GREENS = [0x718f50, 0x8aa960, 0xb3c97c, 0x5f7f46].map((h) => new THREE.Color(h))

export function Grass({ bed }: { bed: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current!
    const dm = new THREE.Object3D()
    grassSpots(bed, TUFTS).forEach((t, i) => {
      dm.position.set(t.x, 0.018, t.z)
      dm.rotation.set(0, t.a, 0)
      dm.scale.setScalar(t.s)
      dm.updateMatrix()
      m.setMatrixAt(i, dm.matrix)
      m.setColorAt(i, GREENS[Math.floor(t.c * GREENS.length)])
    })
    m.instanceMatrix.needsUpdate = true
    m.instanceColor!.needsUpdate = true
  }, [bed])
  return <instancedMesh ref={ref} args={[tuftGeo, tuftMat, TUFTS]} />
}

/** Un solo reloj de viento para todos los canteros. */
export function Wind({ reduced }: { reduced: boolean }) {
  useFrame((_, dt) => {
    wind.uWind.value = reduced ? 0 : 1
    if (!reduced) wind.uTime.value += Math.min(dt, 0.05)
  })
  return null
}
