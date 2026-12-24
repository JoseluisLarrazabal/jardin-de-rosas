import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { bedOrigin, FLIERS, flierPath, mulberry, underTitle } from '../logic'

/* Vida de ambiente alrededor del cantero que mira la cámara: pétalos que caen y mariposas de papel. */

const PETALS = 4
const petalGeo = (() => {
  const g = new THREE.CircleGeometry(0.5, 10).scale(0.8, 1, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 0.9) // curvado, como una cuchara
  g.computeVertexNormals()
  return g
})()
const petalMat = new THREE.MeshLambertMaterial({ color: 0xe0617c, side: THREE.DoubleSide, emissive: 0x4a0e1c })

/** Ala derecha (ala delantera grande y trasera chica) acostada en el plano XZ; el frente es -z. */
const wingGeo = (() => {
  const s = new THREE.Shape()
  s.moveTo(0, 0.07)
  s.bezierCurveTo(0.1, 0.27, 0.34, 0.25, 0.3, 0.09)
  s.bezierCurveTo(0.28, 0, 0.16, -0.01, 0.09, -0.02)
  s.bezierCurveTo(0.24, -0.07, 0.2, -0.21, 0.1, -0.19)
  s.bezierCurveTo(0.04, -0.17, 0.01, -0.1, 0, -0.07)
  const g = new THREE.ShapeGeometry(s, 6).rotateX(-Math.PI / 2)
  const p = g.attributes.position
  const col = new Float32Array(p.count * 3)
  // raíz clara y borde teñido: se recorta contra el fondo claro y el oscuro
  for (let i = 0; i < p.count; i++) col.fill(1.1 - Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / 0.26) * 0.38, i * 3, i * 3 + 3)
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
})()
const WING_COLORS = [0xc79ae0, 0xffd9a0, 0xf5a93c]
const wingMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
export default function Ambient({ bed }: { bed: number }) {
  const { petals, wings, state, dm, a, b } = useMemo(() => {
    const petals = new THREE.InstancedMesh(petalGeo, petalMat, PETALS)
    const wings = new THREE.InstancedMesh(wingGeo, wingMat, FLIERS.length * 2)
    const c = new THREE.Color()
    FLIERS.forEach((_, i) => {
      wings.setColorAt(i * 2, c.set(WING_COLORS[i]))
      wings.setColorAt(i * 2 + 1, c)
    })
    const dm = new THREE.Object3D()
    dm.rotation.order = 'YXZ'
    dm.scale.setScalar(0)
    dm.updateMatrix()
    for (let i = 0; i < PETALS; i++) petals.setMatrixAt(i, dm.matrix)
    petals.frustumCulled = wings.frustumCulled = false
    const state = {
      t: 0,
      next: 1.5,
      rng: mulberry(977),
      cx: bedOrigin(bed).x,
      cz: bedOrigin(bed).z,
      // t0 < 0: ranura libre
      fall: Array.from({ length: PETALS }, () => ({ t0: -1, x: 0, z: 0, y: 0, p: 0 })),
    }
    return { petals, wings, state, dm, a: new THREE.Vector3(), b: new THREE.Vector3() }
    // `bed` cambia en vuelo (se sigue en useFrame); aquí solo importa el inicial
  }, [])
  useEffect(
    () => () => {
      petals.dispose()
      wings.dispose()
    },
    [petals, wings],
  )

  useFrame(({ camera, size }, dtRaw) => {
    const q = state
    const dt = Math.min(dtRaw, 0.05) // reloj propio: al volver a la pestaña no hay saltos
    q.t += dt
    const o = bedOrigin(bed)
    const k = 1 - Math.exp(-dt * 1.6)
    q.cx += (o.x - q.cx) * k
    q.cz += (o.z - q.cz) * k

    const tanH = Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)
    FLIERS.forEach((f, i) => {
      a.copy(flierPath(f, q.t, size.width / size.height))
      b.copy(flierPath(f, q.t + 0.1, size.width / size.height))
      const heading = Math.atan2(a.x - b.x, a.z - b.z)
      const flap = 0.45 + Math.sin(q.t * 11 + f.p * 5) * 0.75
      a.x += q.cx
      a.z += q.cz
      const floor = Math.min(a.y, 1)
      // el techo se aplica en el espacio de la cámara, con el jardín ya girado
      wings.localToWorld(a).applyMatrix4(camera.matrixWorldInverse)
      a.y = underTitle(a.y, a.z, tanH, size.width, size.height)
      wings.worldToLocal(a.applyMatrix4(camera.matrixWorld))
      a.y = Math.max(a.y, floor) // con la cámara acercada a una rosa, el techo las metería bajo el musgo
      for (let side = 0; side < 2; side++) {
        dm.position.copy(a)
        dm.rotation.set(0.25, heading, side ? Math.PI - flap : flap)
        dm.scale.setScalar(f.s * 1.25)
        dm.updateMatrix()
        wings.setMatrixAt(i * 2 + side, dm.matrix)
      }
    })
    wings.instanceMatrix.needsUpdate = true

    q.next -= dt
    const free = q.next <= 0 ? q.fall.find((p) => p.t0 < 0) : undefined
    if (free) {
      free.t0 = q.t
      free.x = o.x + (q.rng() * 2 - 1) * 2.4
      free.z = o.z + (q.rng() * 2 - 1) * 2.8
      free.y = 2.6 + q.rng() * 1.4
      free.p = q.rng() * 6.28
      q.next = 2.5 + q.rng() * 4
    }
    for (let i = 0; i < PETALS; i++) {
      const p = q.fall[i]
      if (p.t0 < 0) continue
      const age = q.t - p.t0
      const landed = (p.y - 0.07) / 0.32
      const fall = Math.min(age, landed) // en el suelo queda quieto donde cayó
      const rest = (age - landed) / 2.5 // 0..1: se encoge y libera la ranura
      dm.position.set(p.x + Math.sin(fall * 1.3 + p.p) * 0.35, p.y - fall * 0.32, p.z + Math.cos(fall * 0.9 + p.p) * 0.2)
      if (rest > 0) dm.rotation.set(-Math.PI / 2, 0, p.p)
      else dm.rotation.set(-1 + Math.sin(age * 2.1 + p.p) * 0.8, p.p + age * 0.7, Math.sin(age * 1.7) * 0.6)
      dm.scale.setScalar(0.25 * Math.min(1, age * 2) * (1 - Math.max(0, rest)))
      if (rest >= 1) {
        p.t0 = -1
        dm.scale.setScalar(0)
      }
      dm.updateMatrix()
      petals.setMatrixAt(i, dm.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <primitive object={petals} />
      <primitive object={wings} />
    </>
  )
}
