# Handoff: jardín de rosas

Documento vivo. Una sesión nueva arranca desde aquí.

## Qué es

PWA para un iPhone: un jardín de rosas en miniatura donde cada día florece una rosa que guarda
un poema, durante 15 días. Regalo personal del CTO. Repo privado.

## Plan cerrado: jardín v2 (2026-12-17, publicado el 2026-12-24)

- **Plan:** [`docs/plan-jardin-v2.md`](plan-jardin-v2.md): canteros para más de 28 rosas, pulido
  visual, libro de poemas, cosas vivas, música, zoom y giro. Decisiones del CTO en el plan.
- **H0 hecho** (PR #13, mergeado 2026-12-17): 28 poemas sincronizados, `scripts/publish.sh`,
  CI (tsc, tests, build).
- **H1 canteros hecho** (PR #14, aprobado por el CTO y mergeado el 2026-12-24). Se dibujan solo el
  cantero actual, sus vecinos, los que cruza la cámara y el de la próxima rosa (`bedsDrawn`).
  - Decidido en H3: no hay deslizar entre canteros, porque arrastrar gira el jardín; quedan flechas
    y puntitos.
  - Registrado, sin arreglar: en ventanas 21:9 con el jardín girado y 3 o más canteros, el segundo
    vecino no se dibuja (`shortcut:` en `logic.ts`); los puntitos no caben con 7 o más canteros en
    vertical (169 poemas) y pisan la etiqueta con 4 o más en apaisado (85 poemas).
- **H2 pulido visual hecho** (PR #15, aprobado por el CTO y mergeado el 2026-12-24): luz, pasto con
  viento, rosa nueva, pétalos que caen, mariposas, islitas entre canteros. Con 28 de 28 a 390 x 844,
  de 853 a 185 draw calls.
- **H3 interacción hecho** (PR #16, aprobado por el CTO el 2026-12-24, junto con la publicación).
  - Libro "Mis poemas" (`ui/Book.tsx`, comparte `ui/Sheet.tsx` con el poema): solo los abiertos, sin
    números. Reemplaza a la lista oculta para lectores de pantalla; sin WebGL sigue la lista.
  - Mariposas que se espantan al tocarlas y rosas que se mecen al rozarlas.
  - Música: vals original generado con WebAudio (`music.ts`), apagada siempre al abrir; campanilla al
    florecer una rosa si está encendida.
  - Pellizco o rueda hasta 2x y giro de 360°. El cantero vecino que queda delante se hunde.
  - `/code-review medium` aplicado: el poema se borraba al cerrarlo, el libro podía quedar debajo del
    poema de hoy, la música no se podía apagar si fallaba la escena, los botones se animaban con
    movimiento reducido, y las mariposas tapaban el jardín con zoom en apaisado.
  - Verificado: tsc, build, 72 tests, Playwright (libro, releer, giro y abrir la de hoy, música,
    pellizco con toques simulados). **No verificado:** iPhone y Safari (gestos, audio, áreas
    seguras), VoiceOver. Con el interruptor de silencio del iPhone es probable que no suene.
  - Registrado: en escritorio con zoom 2x un pétalo que cae puede verse muy grande un instante; a
    180° la flecha "siguiente" se desplaza hacia la izquierda.
  - Captura: `docs/capturas/h3-interaccion.png`. Gate de UI y `/ponytail-review` sin fallos de código.
- **H4 publicado** (aprobado por el CTO el 2026-12-24) con `scripts/publish.sh` desde `bcdaa3e`; commit
  `f6ee721` en `jencarlosmoral3-max/jardin`. El archivo de poemas es idéntico al anterior, byte a byte.
  - Verificado en vivo (Chromium, 390 x 844, sin llamar a `jardin_open`): 28 poemas, jardín, libro,
    relectura, botón de música, cero errores de consola. **No verificado:** iPhone real.
  - Revertir: en `~/Documents/jardin`, `git revert f6ee721` y push a `main` con la cuenta
    `jencarlosmoral3-max` (volver después a `JoseluisLarrazabal`).
  - Trampa: el script borra `~/Documents/jardin/.playwright-mcp/` (registros ignorados por git).
- **Poemas 29 a 36** (pedidos y aprobados por el CTO el 2026-12-24, escritos por el chairman, PR #18) en `docs/poemas.md` y
  `src/poems.ts`. Al 2026-12-24 ella ya abrió los 28; con el 29 aparece el segundo cantero.
- **Música muda en iPhone** (reportado por el CTO el 2026-12-24): causa probable, el modo silencio, que
  calla WebAudio en Safari. `music.ts` pide la sesión `playback` (`navigator.audioSession`, iOS 17 o
  posterior; las fuentes no coinciden, quizá 16.4). A cambio, encenderla pausa otro audio del teléfono,
  como Spotify: aceptado. **No verificado en iPhone.** Si sigue muda: iOS anterior, o hace falta un `<audio>` en bucle.
- **Siguiente paso concreto:** el CTO prueba la música en su iPhone. Un poema que ella abre ya no se edita.
- Estado real: progreso en Upstash (no en `localStorage`), 28 poemas publicados y los 28 abiertos. Las secciones de abajo son historia y en parte están desactualizadas.

## Plan anterior (cerrado: jardín publicado el 2026-11-16)

- **Plan:** [`docs/plan-jardin.md`](plan-jardin.md), aprobado el 2026-11-13. **Cambio de
  arquitectura el 2026-11-16** (ver "Decisión: sin servidor"); la sección Arquitectura del
  plan quedó obsoleta en lo que toca a Vercel, API y Redis.
- **Hito activo:** 5 (poemas) y 6 (despliegue en GitHub Pages, prueba real y entrega).
- **Estado (2026-11-16):**
  - Hitos 0 a 4 hechos (PR #1, #4, #5, #7, #9): esqueleto, jardín 3D híbrido, lectura del
    poema, instalación en iPhone, auditoría de accesibilidad aplicada.
  - Rama `feat/sin-servidor`: sitio 100 % estático. Regla de un poema por día en
    `src/progress.ts` (con tests), progreso en `localStorage` (`jardin-progreso`), poemas en
    `src/poems.ts`, `base: './'` para servir desde una subruta. Borrados `api/`, `scripts/`,
    `vercel.json` y las dependencias de Upstash. 40 tests en verde.
  - Puerta de instalación: en iPhone Safari sin instalar y sin poemas abiertos, la etiqueta
    pide instalar primero (o abrir en Safari si es un navegador interno) y ofrece "Abrir
    aquí de todos modos".
  - Herramientas solo en desarrollo: `pnpm dev` con `?today=AAAA-MM-DD` y `?reset`.
  - Revisiones: `/code-review` en cada PR de código. Codex: no verificado.
  - **No verificado:** iPhone real, Safari, VoiceOver, que iOS conserve el almacenamiento.

## Progreso en Upstash (CTO, 2026-11-16)

- **Qué:** el progreso vive en Upstash Redis y el navegador lo llama directo por REST. Lo
  pidió el CTO tras conectar el MCP de Upstash. Sustituye al progreso en `localStorage`
  (que queda solo como caché para releer sin conexión).
- **Base:** `jardin`, plan gratuito, región sa-east-1, id
  `8359a91f-bc94-4f52-9219-435935982ef7`, en la cuenta de Upstash del CTO. Costo: 0.
- **Regla en el servidor:** biblioteca de funciones Redis `jardin` (`jardin_state`,
  `jardin_open`), cargada con `FUNCTION LOAD`. El día lo calcula el servidor (UTC-4).
  Claves: `jardin:prod` y `jardin:dev` (hash con `opened` y `lastDay` como número de día).
- **Llave pública:** usuario ACL `jardin_app`, limitado a esas dos claves y a
  `fcall`, `hget`, `hset`, `time`. Va en `src/api.ts` a propósito. **Riesgo aceptado por el
  CTO:** quien la encuentre puede adelantar o reiniciar el progreso de esas claves; no puede
  borrar, leer otras claves ni ejecutar código propio (verificado con curl).
- **Verificado contra la base real:** mismo día no abre dos; dos llamadas simultáneas abren
  uno; CORS permite el origen de Pages; flujo completo en la app con `jardin:dev`.
- **Reiniciar el progreso:** `DEL jardin:prod` desde el MCP de Upstash o su consola (la
  llave pública no puede borrar).
- **Revertir a solo-teléfono:** `git show 4f4e161:src/api.ts` y `src/progress.ts`.
- Deuda: cualquier fallo de lectura se muestra como "Sin conexión" (también un error de
  configuración); los poemas abiertos se pueden releer igual.

## Título y poemas (CTO, 2026-11-16)

- Título visible y nombre de la app: "Daniela's Garden of Flowers". Bajo el ícono: "Daniela".
- Los 15 poemas de `docs/poemas.md` (tercera versión) fueron **aprobados por el CTO** y están
  en `src/poems.ts`; un test comprueba que coinciden. A pedido del CTO son todos románticos:
  el poema de responsabilidad se retiró (objeción del chairman registrada: conviene decirlo
  en persona).
- El CTO decidió no probar en un iPhone antes de enviarlo: ella será la primera en abrirlo.

## Despliegue (2026-11-16)

- **URL en vivo:** https://jencarlosmoral3-max.github.io/jardin/ (poemas definitivos desde el 2026-11-16).
- Repo público de despliegue: `jencarlosmoral3-max/jardin`, rama `main`, solo el contenido
  de `dist/`. Commits con identidad neutra (sin nombre ni correo del CTO). Aprobado por el CTO.
- **Por qué otra cuenta:** `JoseluisLarrazabal` está oculta al público (perfil y API pública
  dan 404; crear un repo público devolvió 404). Es la causa de fondo del fallo con Vercel. El
  CTO abrió un ticket con GitHub. El código fuente sigue privado en `JoseluisLarrazabal`.
- **Cómo publicar una versión nueva:** `scripts/publish.sh "mensaje"`. A mano, solo si falla:
  1. `pnpm build` en este repo.
  2. `gh auth switch --user jencarlosmoral3-max`.
  3. Copiar `dist/.` a una carpeta vacía, `git init -b main`, commit con
     `-c user.name=jardin -c user.email=jardin@users.noreply.github.com`, y
     `git push --force https://github.com/jencarlosmoral3-max/jardin.git main`.
  4. `gh auth switch --user JoseluisLarrazabal`.
- **Cómo despublicar:** borrar el repo `jencarlosmoral3-max/jardin` o desactivar Pages en él.
- Verificado: el sitio responde 200, manifest e iconos cargan, y en Chromium a 390 x 844 el
  jardín se dibuja sin errores de consola. **No verificado:** iPhone real.
- Regla para publicar con ella ya usando la app: nunca quitar ni reordenar poemas abiertos.

## Decisión: sin servidor (CTO, 2026-11-16)

- **Qué:** desplegar en GitHub Pages con el progreso guardado en el teléfono, en lugar de
  Vercel + API + Upstash Redis.
- **Por qué:** la conexión Vercel-GitHub falla (403 al crear el proyecto por MCP, 401 al
  listar repos, y error al importar desde el panel). El CTO abrió un ticket y eligió Pages.
- **Objeción del chairman, registrada:** sin servidor, iOS puede borrar el progreso y
  devolverla al primer poema; Safari y la app instalada no comparten datos; los poemas quedan
  legibles en el código publicado; "hoy" depende del reloj del teléfono. Alternativas
  ofrecidas y no elegidas: Vercel con otra cuenta de GitHub, Vercel por CLI, y Pages + Upstash
  REST directo desde el cliente (esta última sigue abierta si el CTO la pide).
- **Privacidad:** en cuentas gratuitas Pages exige repo público. Aprobado por el CTO: un repo
  público aparte en la cuenta actual (`jardin`, nombre propuesto) que solo recibe `dist/`. Este
  repo, con docs e historial, sigue privado.
- **Cómo revertir:** el código de la API vive en el historial hasta el PR #9
  (`git show 2278c78:api/open.ts`).

## Poemas (hito 5)

- Borrador completo de 15 en [`docs/poemas.md`](poemas.md), segunda versión del 2026-11-16.
  Aprobados por el CTO y cargados en `src/poems.ts`.
- Pedidos del CTO: de tú; más lindos que literales; ella es bailarina; la perrita se llama
  Clarita.
- Acuerdo de contenido: los temas más duros de la ruptura se hablan en persona y no van en los
  poemas; un solo poema de responsabilidad (el 13), sin detalles; "quedarme" solo al final.
- Regla: un poema ya abierto por ella no se edita, no se borra ni se reordena.

## Decisiones del CTO (2026-11-13)

- Jardín de rosas. No se reutiliza nada de `ramo-brigethe` (ni aspecto, ni contenido, ni código).
- Desbloqueo a su ritmo: máximo un poema nuevo por día, sin acumular ni perder.
- Sin notificaciones.
- Poemas: material del CTO, forma del chairman. Viven solo en el servidor.
- Nunca se muestra cuántos poemas hay ni cuántos quedan.

## Siguiente paso concreto

1. Fusionar `feat/sin-servidor`.
2. El CTO aprueba o corrige `docs/poemas.md`; un subagente los carga en `src/poems.ts`.
3. Republicar en Pages con los poemas definitivos.
4. Probar en un iPhone real (instalar, abrir, releer, cerrar y volver) antes de entregar.

## Pendiente del CTO

- Nombre bajo el ícono (hoy "Jardín") y nombre del repo público (propuesto `jardin`).
- Un iPhone para la prueba real.

## No verificado

- Todo lo que depende de un iPhone real (lista al final del plan).

## Cómo verificar

`pnpm install && pnpm build && pnpm test` (26 tests). Recorrer días en desarrollo:
`pnpm dev` y abrir `/?reset`, luego `/?today=2026-11-20`, `/?today=2026-11-21`, etc.

## Planes cerrados

- [`plan-jardin-v2.md`](plan-jardin-v2.md): H0 a H4 hechos, publicado el 2026-12-24 (PR #13 a #16).
