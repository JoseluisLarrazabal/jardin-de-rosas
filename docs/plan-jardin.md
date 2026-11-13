# Plan: jardín de rosas con un poema por día (PWA para iPhone)

## Contexto

Ella dio otra oportunidad; el contacto es escaso pero amable y acepta salidas. El regalo: una
app instalable en su iPhone con un jardín de rosas donde cada día florece una rosa que guarda
un poema, durante 15 días. La app es el sobre; lo que pesa son los poemas.

Decisiones ya tomadas por el CTO:
- Jardín de rosas. **No se usa el ramo previo** (`ramo-brigethe`): ni su aspecto, ni su
  contenido, ni su código. Solo coincide el stack, porque ya está probado en esta máquina.
- Desbloqueo a su ritmo: cada visita abre el siguiente poema, máximo uno por día. No pierde
  ninguno ni se acumulan. Puede releer los abiertos.
- Sin notificaciones.
- Poemas: material del CTO, forma del chairman.
- Nunca se muestra cuántos poemas hay ni cuántos quedan.

## Concepto

Un **jardín de rosas en miniatura**, con aspecto de maqueta hecha a mano (a ella le gustan las
miniaturas, las manualidades y las cosas con significado). El jardín ya está lleno de capullos
cerrados, bastantes más que poemas, así que contar capullos no delata nada. Cada día ella toca
el capullo que brilla, la rosa se abre y aparece el poema. Las rosas abiertas se quedan
abiertas y se pueden volver a tocar para releer.

La dirección visual exacta sale del bake-off (hito 2). Guiños a Taylor Swift solo como alusión
de paleta o tono: no se citan letras (tienen derechos y no son la voz del CTO).

## Arquitectura

**Stack:** pnpm, Vite 8, React 19, TypeScript, three 0.186 con `@react-three/fiber` 9 y
`drei` 10, vitest. Sin post-procesado (Bloom y MSAA nunca se midieron en un iPhone).
Repo nuevo y privado: `~/Documents/jardin-de-rosas` (nombre de trabajo), GitHub + integración
Git de Vercel.

**Progreso en servidor, no en el teléfono.** En iPhone la app instalada no comparte
almacenamiento con Safari, y `start_url` con parámetros no es fiable. Como hay una sola
usuaria, basta un registro global en Upstash Redis (Marketplace de Vercel, plan gratuito):
`{ opened: número, lastDay: 'AAAA-MM-DD' }`.

**API (funciones de Vercel):**
- `GET /api/state` devuelve `{ poems, canOpen, more }`. `poems` son solo los ya abiertos.
- `POST /api/open` abre el siguiente si el día en `America/La_Paz` es posterior a `lastDay`.
  Dentro del mismo día es idempotente: un reintento o doble toque devuelve el mismo estado.
- La regla vive en una función pura `advance(state, today, total)` con tests.
- La escritura en Redis es un único script atómico (`eval`), sin lectura y escritura separadas.
- El total no sale del servidor. `more` solo pasa a `false` tras abrir el último poema.

**Poemas solo en servidor:** `api/_poems.ts`, fuera del bundle del cliente. Se editan con un
redeploy. Regla: un poema ya abierto no se edita, no se borra y no cambia de posición.
Consecuencia útil: se puede lanzar con 3 poemas terminados y escribir el resto por delante de
su ritmo.

**Protección mínima (sin cuentas):**
- Abrir exige un `POST` disparado por un toque. Un rastreador que solo carga la página no
  avanza nada.
- `noindex` en meta y cabecera, más `robots.txt`.
- Producción y preview usan claves de Redis distintas (variable de entorno `STATE_KEY`).
- Fuera de producción, `?today=AAAA-MM-DD` simula el día para recorrer los 15 sin esperar.
  En producción ese parámetro se ignora, y hay un test que lo comprueba.
- Script `pnpm reset-state` para dejar el estado en cero antes de la entrega.
- Límite conocido: quien tenga la URL y toque, avanza el progreso. Se acepta porque la URL
  solo la tiene ella. El CTO no toca producción después del reinicio.

**PWA:** `manifest.webmanifest`, meta `apple-*`, `apple-touch-icon` de 180 px,
`viewport-fit=cover` con `env(safe-area-inset-*)`. Sin service worker en la versión 1: iOS
instala sin él y un caché viejo complicaría corregir errores a mitad de los 15 días.

**Robustez en iPhone:**
- Tope de `devicePixelRatio` en 1.5 y pétalos opacos.
- Manejo de `webglcontextlost` / `webglcontextrestored` (se remonta el canvas).
- Render pausado cuando la app pasa a segundo plano.
- Si WebGL falla, una vista 2D deja leer los poemas igual.
- Se respeta `prefers-reduced-motion`.

## Hitos (cada uno un PR; código por subagentes Sonnet, revisión del chairman)

**0. Arranque.** Crear repo, volcar este plan a `docs/plan-jardin.md`, crear `docs/handoff.md`
con el plan activo (reglas 8 y 8.b), esqueleto Vite. Verificar: `pnpm build` y `pnpm test`
pasan; primer deploy de Vercel en verde.

**1. Lógica y API** (en paralelo con el hito 2).
- Archivos: `api/_advance.ts`, `api/_advance.test.ts`, `api/_store.ts`, `api/_poems.ts`
  (con 3 poemas de prueba), `api/state.ts`, `api/open.ts`, `scripts/reset-state.ts`.
- Antes de escribir: consultar la documentación actual de Upstash Redis y de funciones de
  Vercel con `context7`.
- Crear la base en el Marketplace puede pedir un clic del CTO en el panel de Vercel.
- Verificar: tests de `advance` (mismo día, día siguiente, salto de varios días, último
  poema, cambio de día a medianoche de La Paz); en preview, recorrer 15 días con `?today=`;
  dos `POST` simultáneos abren un solo poema; ninguna respuesta contiene el total.
- Revisión: `/code-review`, `/ponytail-review` y `/security-review` (hay endpoints).

**2. Bake-off visual (regla 7.b).**
- Brief compartido con lookup de `ui-ux-pro-max`: jardín de rosas miniatura, hecho a mano,
  dulce, sin contador.
- Dos maquetas HTML en marco de teléfono, por dos subagentes: A con `design-taste-frontend`,
  B con `impeccable` (`shape`). Cada una muestra el jardín, una rosa abriéndose y un poema de
  prueba en pantalla.
- El chairman publica ambas como Artifacts privados y presenta los tradeoffs. El CTO elige A,
  B o un híbrido.
- De aquí sale también si la rosa procedural se ve bien o conviene un modelo 3D con licencia
  libre.

**3. Jardín y lectura.**
- Archivos: `src/scene/` (jardín, rosa con parámetro de apertura 0 a 1 por rosa, capullos
  decorativos), `src/ui/Poem.tsx` (diálogo accesible, versos que aparecen uno a uno),
  `src/api.ts` (cliente de `/api`), `src/App.tsx`, `src/index.css` con los tokens ganadores.
- Estados que cubrir: hay rosa nueva; ya abrió la de hoy; ya abrió todas; sin conexión; error
  del servidor con reintento.
- Verificar: Playwright a 390 px contra un preview, recorriendo los 15 días; capturas para el
  CTO; árbol de accesibilidad con el poema legible por lector de pantalla.

**4. Instalación y robustez.**
- Archivos: `public/manifest.webmanifest`, iconos, metas en `index.html`, manejo de pérdida
  de contexto, pausa en segundo plano, vista 2D de respaldo, pantalla breve de "cómo
  instalar" que solo aparece en Safari de iPhone sin instalar.
- El CTO decide el nombre y el ícono que ella verá en su pantalla de inicio.
- Gate: `web-design-guidelines`, `impeccable audit`, `/code-review`, `/ponytail-review`.

**5. Poemas** (corre en paralelo desde el día uno; no es código).
- El chairman envía al CTO una lista de preguntas concretas. La descripción recibida da el
  tono (dulce, detallista, miniaturas, la paz que le da), pero los adjetivos no hacen poemas:
  hacen falta escenas. Un día concreto, una frase de ella, una manía, un momento malo en que
  estuvo, y qué falló la primera vez y qué hace distinto ahora.
- Arco de 15: empieza liviano (gratitud, fijarse en ella, humor) y crece despacio. Nada de
  culpa ni de exigir respuesta. Hablar de matrimonio en los primeros días sería presión; si
  aparece, va al final y como deseo, no como pedido.
- Poemas cortos, de 8 a 16 versos, para leer en una pantalla.
- Ciclo: material del CTO, borrador del chairman, corrección del CTO, y un subagente carga el
  texto aprobado en `api/_poems.ts`.

**6. Prueba real y entrega.**
- Probar en un iPhone de verdad (lista abajo).
- `pnpm reset-state` en producción y confirmar con `GET /api/state` que no hay poemas abiertos.
- Entrega recomendada: en persona, en una de las salidas, e instalarla juntos. En iPhone la
  instalación es manual (Compartir, Agregar a pantalla de inicio) y por mensaje es fácil que
  se quede a medias. Alternativa: tarjeta hecha a mano con un código QR.
- Actualizar handoff y documento de decisiones (reglas 5 y 14).

## Lo que se omite a propósito

Notificaciones, service worker y modo sin conexión, cuentas o contraseña, panel para ver si
ella abrió los poemas, música, dominio propio (tendría costo; se usa el subdominio de Vercel)
y `/council` (el bake-off cubre la decisión visual).

## Verificación de punta a punta

1. `pnpm test` y `pnpm build` en verde; check de Vercel en verde en cada PR.
2. En preview: recorrer los 15 días con `?today=`, saltarse días, tocar dos veces el mismo
   día, recargar a mitad de una apertura.
3. Revisar en el bundle del cliente y en las respuestas de la API que no aparezcan poemas sin
   abrir ni el total.
4. En producción: `?today=` no tiene efecto.
5. Playwright a 390 px con capturas.

**Solo verificable en un iPhone real** (hasta entonces queda como "no verificado"):
instalación desde Safari, ícono y nombre, márgenes con notch en modo instalado, fluidez del
jardín, recuperación al volver de segundo plano, y que una versión nueva llegue a la app ya
instalada.

**Riesgo abierto:** si el CTO no tiene un iPhone a mano, esa lista no se puede comprobar antes
de la entrega. Opciones: pedir uno prestado, o un dispositivo remoto por el MCP `mobile`
(tiene costo y requiere aprobación).
