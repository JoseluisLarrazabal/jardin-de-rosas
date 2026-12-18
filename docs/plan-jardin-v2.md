# Plan: jardín v2 (más rosas, más lindo, más interactivo)

Pedido del CTO el 2026-12-17. Decisiones del CTO en la misma fecha (preguntas en el chat):

- **Capacidad:** un cantero nuevo por cada 28 rosas. El segundo aparece junto al primero y se
  llega deslizando / con un control. Las rosas ya abiertas no se mueven.
- **Visual:** pulir el estilo actual (diorama rosado, maqueta hecha a mano). Sin mundo nuevo, así
  que no hay bake-off de dirección (ui-workflow §2 solo lo exige con dirección nueva).
- **Interacción:** libro de poemas, cosas vivas tocables, música suave opcional, zoom y giro libre.
- **Poema 28 "El jardín":** se queda como cierre de capítulo; el cantero nuevo es la respuesta a
  "mañana vuelvo a regar".

## Estado de partida (verificado 2026-12-17)

- Fuente: este repo, `main` en `fcaa9fc`. **`src/poems.ts` tiene 15 poemas; el sitio publicado
  tiene 28** (los 13 últimos se agregaron editando el build en `jencarlosmoral3-max/jardin`).
  Recompilar sin sincronizar borraría 13 poemas que ella ya leyó o va a leer.
- `docs/poemas.md` también tiene 15 y `src/poems.test.ts` exige que coincidan y que sean 15.
- Upstash `jardin:prod`: `opened=23`, `lastDay=20801` (2026-12-14). Hoy es el día 20804. Ella
  tiene 5 rosas pendientes (24 a 28): como muy pronto abre la 28 el 2026-12-21. El cantero
  nuevo solo hace falta cuando exista el poema 29. **No hay apuro de calendario.**
- `logic.ts`: `SLOT_COUNT = 28`; `slotOf` reutiliza puestos más allá de 28 (se superpondrían).
  Los puestos salen de `mulberry(11)` con muestreo de Mitchell; los capullos decorativos salen
  del mismo generador después de los puestos.
- Sin CI en el repo: los merges piden confirmación del CTO (regla 4). Se propone agregar un
  workflow con `tsc`, `vitest` y `build` en el hito 0.
- El handoff está desactualizado (habla de progreso en `localStorage` y 15 poemas).

## Hitos (un PR cada uno, en orden)

### H0. Sincronizar fuente con lo publicado (prerequisito, riesgo bajo)
- `src/poems.ts` y `docs/poemas.md` con los 28 poemas exactos del build publicado
  (`assets/poems-*.js` de `~/Documents/jardin`), en el mismo orden.
- `poems.test.ts`: deja de exigir 15; exige ≥ 28 y que los 28 primeros sean idénticos a una
  copia fija (regla: un poema abierto no se edita ni se reordena).
- Script `scripts/publish.sh`: `pnpm build`, copia `dist/` sobre `~/Documents/jardin` (sin tocar
  `.git`, borrando hashes viejos), commit con identidad `jardin`, push a `main` con la cuenta
  `jencarlosmoral3-max` y vuelta a `JoseluisLarrazabal`. Reemplaza el procedimiento manual con
  `--force` del handoff.
- CI: `.github/workflows/ci.yml` con `pnpm tsc -b`, `pnpm test`, `pnpm build`.
- Handoff al día.
- **Verificación:** tests y build verdes; el `poems-*.js` recompilado contiene los mismos 28
  poemas que el publicado (comparación con node, no a ojo). No se publica en este hito.

### H1. Canteros
- Puestos del cantero 1 congelados: un test fija las coordenadas de los 28 puestos actuales para
  que ningún cambio las mueva.
- Cantero `k` (k ≥ 1): mismo diorama, otra semilla, desplazado en el mundo; los puestos
  `28k … 28k+27` viven ahí. `slotOf` pasa a devolver cantero + puesto.
- Aparece el cantero `k` cuando ella abrió las `28k` rosas anteriores **y** existe el poema
  `28k + 1`. Así nunca muestra cuántos poemas hay (regla original) ni promete rosas que no existen.
  Decisión del chairman; el CTO puede cambiarla.
- Navegación: indicador discreto (puntitos) + deslizar; la cámara viaja de un cantero a otro.
  Al abrir, la cámara va al cantero de la rosa de hoy. Un camino de piedras une los canteros.
- **Verificación:** tests de `logic.ts` (prefijo estable, 28k+1 cae en el cantero k, enfoque),
  Playwright en dev con `?today` y `jardin:dev` simulando 28, 29 y 57 poemas.

### H2. Pulido visual (mismo estilo)
- Luz más suave y cálida; sombra de contacto bajo cada rosa; pasto con briznas instanciadas que
  se mecen; rosa con más pétalos y borde curvado; pétalos que caen de vez en cuando; mariposas.
- Presupuesto: iPhone a 60 fps con `powerPreference: 'low-power'` y `dpr ≤ 1.5`. Todo lo que se
  multiplica va instanciado. `prefers-reduced-motion` apaga viento, pétalos y mariposas.
- **Verificación:** capturas antes/después a 390 × 844 para el CTO; FPS medido en Chromium con
  CPU throttling 4×; `web-design-guidelines` + `impeccable audit` (gate de UI).

### H3. Interacción
- **Libro de poemas:** botón discreto que abre la lista de poemas abiertos, en orden; tocar uno
  lo abre en la hoja de lectura actual. Nunca muestra los que faltan.
- **Cosas vivas:** mariposas (día) que vuelan al tocarlas; rosas que se mecen al rozarlas.
- **Música:** caja de música generada con WebAudio (sin archivos ni derechos de autor), apagada
  por defecto, con interruptor visible; un sonido leve al abrir una rosa (solo si la música está
  activada). iOS exige gesto del usuario para arrancar audio.
- **Zoom y giro libre:** pellizco y rueda para acercar (con límites), giro completo de 360°;
  tocar una rosa sigue funcionando (umbral de arrastre actual).
- **Verificación:** Playwright (interacción + árbol a11y), VoiceOver no verificable aquí.

### H4. Publicar
- Con el visto bueno del CTO sobre capturas: `scripts/publish.sh`. Comprobar en la URL en vivo
  que el `poems-*.js` servido tiene los 28 y que no hay errores de consola.
- Ventana segura: cualquier momento; el progreso vive en Upstash y no depende del build.

## Trampas

- Nunca recompilar desde `main` sin H0: borra 13 poemas.
- Cambiar `SLOT_COUNT`, `RX`, `RZ` o el orden de llamadas a `rng` en `build()` mueve rosas ya
  abiertas. El cantero 2 usa su propio generador.
- `jardin_open` recibe `poems.length` como tope: sin cambios en el servidor.
- Las rutas con hash cambian en cada build: publicar borra los assets viejos del repo de
  despliegue (el script lo hace).
- Audio en iOS: solo tras un toque; respetar el modo silencio no es controlable desde la web.

## Gates por PR

`/code-review` + `/ponytail-review` (lógica de feature) + gate de UI en H2 y H3. Codex por hook.
Merge con confirmación del CTO mientras no haya CI; después, regla 4 normal.
