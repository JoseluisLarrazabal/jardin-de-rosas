# Handoff: jardín de rosas

Documento vivo. Una sesión nueva arranca desde aquí.

## Qué es

PWA para un iPhone: un jardín de rosas en miniatura donde cada día florece una rosa que guarda
un poema, durante 15 días. Regalo personal del CTO. Repo privado.

## Plan activo

- **Plan:** [`docs/plan-jardin.md`](plan-jardin.md), aprobado por el CTO el 2026-11-13.
- **Hito activo:** 0 (arranque) y 2 (bake-off visual), en paralelo.
- **Estado:** repo creado con plan y handoff. Sin código todavía.

## Decisiones del CTO (2026-11-13)

- Jardín de rosas. No se reutiliza nada de `ramo-brigethe` (ni aspecto, ni contenido, ni código).
- Desbloqueo a su ritmo: máximo un poema nuevo por día, sin acumular ni perder.
- Sin notificaciones.
- Poemas: material del CTO, forma del chairman. Viven solo en el servidor.
- Nunca se muestra cuántos poemas hay ni cuántos quedan.

## Siguiente paso concreto

1. Esqueleto Vite + React + three (hito 0) en una rama, con PR.
2. Dos maquetas HTML del jardín (hito 2) para que el CTO elija dirección visual.
3. El CTO responde las preguntas de material para los poemas (hito 5).

## Pendiente del CTO

- Material para los poemas (escenas concretas, no adjetivos).
- Nombre e ícono que ella verá en su pantalla de inicio.
- Confirmar si tiene un iPhone para la prueba real.
- Posible clic en el panel de Vercel para crear la base Upstash Redis.

## No verificado

- Todo lo que depende de un iPhone real (lista al final del plan).
- Documentación actual de Upstash Redis y de funciones de Vercel: se consulta antes del hito 1.

## Cómo verificar

Todavía no hay código. Desde el hito 0: `pnpm test` y `pnpm build`.

## Planes cerrados

Ninguno.
