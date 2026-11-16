# Handoff: jardín de rosas

Documento vivo. Una sesión nueva arranca desde aquí.

## Qué es

PWA para un iPhone: un jardín de rosas en miniatura donde cada día florece una rosa que guarda
un poema, durante 15 días. Regalo personal del CTO. Repo privado.

## Plan activo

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
  **No aprobado todavía por el CTO**; `src/poems.ts` sigue con 3 poemas de prueba.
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
3. Crear el repo público de despliegue, publicar `dist/` y activar Pages.
4. Probar en un iPhone real (instalar, abrir, releer, cerrar y volver) antes de entregar.

## Pendiente del CTO

- Leer y aprobar los 15 poemas.
- Nombre bajo el ícono (hoy "Jardín") y nombre del repo público (propuesto `jardin`).
- Un iPhone para la prueba real.

## No verificado

- Todo lo que depende de un iPhone real (lista al final del plan).

## Cómo verificar

`pnpm install && pnpm build && pnpm test` (26 tests). Recorrer días en desarrollo:
`pnpm dev` y abrir `/?reset`, luego `/?today=2026-11-20`, `/?today=2026-11-21`, etc.

## Planes cerrados

Ninguno.
