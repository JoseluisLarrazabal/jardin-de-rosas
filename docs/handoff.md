# Handoff: jardín de rosas

Documento vivo. Una sesión nueva arranca desde aquí.

## Qué es

PWA para un iPhone: un jardín de rosas en miniatura donde cada día florece una rosa que guarda
un poema, durante 15 días. Regalo personal del CTO. Repo privado.

## Plan activo

- **Plan:** [`docs/plan-jardin.md`](plan-jardin.md), aprobado por el CTO el 2026-11-13.
- **Hito activo:** 2 (bake-off visual) y 5 (poemas). Hito 0 cerrado salvo el deploy.
- **Estado (2026-11-15):**
  - Hito 0: esqueleto Vite + React fusionado en `main` (PR #1). `pnpm build` y `pnpm test`
    en verde, sin tests todavía. `/code-review` y `/ponytail-review` sin hallazgos.
  - **Bloqueado:** crear el proyecto en Vercel por MCP devolvió 403 (sin permiso para crear
    proyectos en el equipo). El CLI de Vercel no está instalado. Lo crea el CTO desde el
    panel (importar el repo `jardin-de-rosas`). Sin eso no hay deploy ni previews.
  - Hito 2: maquetas A y B listas en `docs/maquetas/` y publicadas como Artifacts privados
    (A: https://claude.ai/artifact/P4yBmgScL9evu8AVdBzeQd, B:
    https://claude.ai/artifact/5b5oiA4wXU4vJRoRndYWTU). Falta que el CTO elija A, B o híbrido.
    No verificado en ninguna: iPhone real, modo oscuro, reduced-motion, respaldo sin WebGL.
  - Hito 5: el CTO entregó material el 2026-11-15 (ver abajo).
  - Codex: no verificado (no corrió sobre el esqueleto).

## Poemas: acuerdos de contenido (2026-11-15)

- Material concreto disponible: piedra pintada con las iniciales, libreta forrada en jean,
  sus gestos con las manos, cómo baila, el cumpleaños de la perrita, su frase de orgullo,
  los días sin dinero para ir a verla.
- Recomendación del chairman, pendiente de respuesta del CTO: los temas más duros de la
  ruptura se hablan en persona y no van en los poemas; un solo poema corto de
  responsabilidad, sin detalles; "para toda la vida" solo en el último, como deseo.
- Pendiente del CTO: nombre exacto de la perrita, registro (usted o vos) y quién pintó la
  piedra.
- Los borradores no se guardan en el repo hasta que el CTO los apruebe.

## Decisiones del CTO (2026-11-13)

- Jardín de rosas. No se reutiliza nada de `ramo-brigethe` (ni aspecto, ni contenido, ni código).
- Desbloqueo a su ritmo: máximo un poema nuevo por día, sin acumular ni perder.
- Sin notificaciones.
- Poemas: material del CTO, forma del chairman. Viven solo en el servidor.
- Nunca se muestra cuántos poemas hay ni cuántos quedan.

## Siguiente paso concreto

1. El CTO importa el repo en Vercel (desbloquea deploy y previews).
2. El CTO elige dirección visual entre las maquetas A y B (hito 2).
3. Hito 1 (lógica y API) en una rama, tras consultar la documentación actual de Upstash.
4. El CTO responde las tres preguntas de los poemas y corrige el primer borrador.

## Pendiente del CTO

- Material para los poemas (escenas concretas, no adjetivos).
- Nombre e ícono que ella verá en su pantalla de inicio.
- Confirmar si tiene un iPhone para la prueba real.
- Posible clic en el panel de Vercel para crear la base Upstash Redis.

## No verificado

- Todo lo que depende de un iPhone real (lista al final del plan).
- Documentación actual de Upstash Redis y de funciones de Vercel: se consulta antes del hito 1.

## Cómo verificar

`pnpm install && pnpm build && pnpm test`.

## Planes cerrados

Ninguno.
