import { useEffect, useMemo } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { bedOrigin, FLIERS, flierPath, mulberry, startleOut, titlePush, underTitle } from '../logic'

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

/* zona táctil de cada mariposa: invisible y siempre la primera del rayo, sin cortar el toque a lo que haya detrás */
const hitGeo = new THREE.SphereGeometry(1, 8, 6)
const hitMat = new THREE.MeshBasicMaterial()
function hitArea() {
  const m = new THREE.Mesh(hitGeo, hitMat)
  m.visible = false
  m.raycast = (ray, hits) => {
    const n = hits.length
    THREE.Mesh.prototype.raycast.call(m, ray, hits)
    for (let i = n; i < hits.length; i++) hits[i].distance = 0
  }
  return m
}
const SCARE = 3.6 // segundos que dura el susto

export default function Ambient({ bed }: { bed: number }) {
  const { petals, wings, hits, state, dm, a, b, c } = useMemo(() => {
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
      // u: avance del susto (1 = tranquila); dx, dz: hacia dónde huye; flap: fase del aleteo
      scare: FLIERS.map((f) => ({ u: 1, dx: 0, dz: 0, side: 1, flap: f.p * 5 })),
    }
    const hits = FLIERS.map(hitArea)
    return { petals, wings, hits, state, dm, a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() }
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
    const aspect = size.width / size.height
    FLIERS.forEach((f, i) => {
      const sc = q.scare[i]
      sc.u = Math.min(1, sc.u + dt / SCARE)
      // ruta de siempre más el susto: huida en curva y hacia arriba
      const place = (v: THREE.Vector3, t: number, u: number) => {
        const out = startleOut(u)
        const curl = sc.side * Math.sin(u * Math.PI * 2) * 1.2
        v.copy(flierPath(f, t, aspect))
        v.x += out * (sc.dx * 2.2 - sc.dz * curl)
        v.y += out * 1.3
        v.z += out * (sc.dz * 2.2 + sc.dx * curl)
        return v
      }
      place(a, q.t, sc.u)
      place(b, q.t + 0.1, sc.u + 0.1 / SCARE)
      const heading = Math.atan2(a.x - b.x, a.z - b.z)
      sc.flap += dt * (11 + 22 * startleOut(sc.u))
      const flap = 0.45 + Math.sin(sc.flap) * 0.75
      a.x += q.cx
      a.z += q.cz
      const floor = Math.min(a.y, 1)
      // el techo se aplica en el espacio de la cámara, con el jardín ya girado
      wings.localToWorld(a).applyMatrix4(camera.matrixWorldInverse)
      a.y = underTitle(a.y, a.z, tanH, size.width, size.height)
      a.applyMatrix4(camera.matrixWorld)
      a.y = Math.max(a.y, floor) // con la cámara cerca, el techo las metería bajo el musgo
      c.copy(a).applyMatrix4(camera.matrixWorldInverse)
      const e = camera.matrixWorldInverse.elements
      a.z += titlePush(c.y, c.z, e[9], e[10], tanH, size.width, size.height)
      // radio de la zona táctil: 22 px a esa distancia
      c.copy(a).applyMatrix4(camera.matrixWorldInverse)
      const near = Math.min(1, Math.max(0, (-c.z - 2.5) / 1.5)) // pegada a la cámara taparía el jardín: se achica
      const radius = near && (44 * -c.z * tanH) / size.height
      wings.worldToLocal(a)
      hits[i].position.copy(a)
      hits[i].scale.setScalar(radius)
      for (let side = 0; side < 2; side++) {
        dm.position.copy(a)
        dm.rotation.set(0.25, heading, side ? Math.PI - flap : flap)
        dm.scale.setScalar(f.s * 1.25 * near)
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
  // huye hacia el centro de la pantalla (que no se salga), sin importar cómo esté girado el jardín
  const startle = (i: number, e: ThreeEvent<MouseEvent>) => {
    const sc = state.scare[i]
    if (e.delta > 6 || sc.u < 1) return
    const garden = wings.parent!
    const x = garden.localToWorld(c.copy(hits[i].position)).applyMatrix4(e.camera.matrixWorldInverse).x
    c.set(x > 0 ? -1 : 1, 0, state.rng() * 0.9 - 0.3).normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, -garden.rotation.y)
    Object.assign(sc, { u: 0, dx: c.x, dz: c.z, side: state.rng() < 0.5 ? -1 : 1 })
  }

  return (
    <>
      <primitive object={petals} />
      <primitive object={wings} />
      {hits.map((m, i) => (
        <primitive key={i} object={m} onClick={(e: ThreeEvent<MouseEvent>) => startle(i, e)} />
      ))}
    </>
  )
}
