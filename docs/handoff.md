# Handoff: jardín de rosas

Documento vivo. Una sesión nueva arranca desde aquí.

## Qué es

PWA para un iPhone: un jardín de rosas en miniatura donde cada día florece una rosa que guarda
un poema, durante 15 días. Regalo personal del CTO. Repo privado.

## Plan activo

- **Plan:** [`docs/plan-jardin.md`](plan-jardin.md), aprobado por el CTO el 2026-11-13.
- **Hito activo:** 5 (poemas) y 6 (prueba real y entrega). Bloqueado el deploy.
- **Estado (2026-11-15):**
  - Hito 0 (PR #1): esqueleto. Hecho.
  - Hito 1 (PR #4): `advance()` con tests, script Lua atómico, `GET /api/state`,
    `POST /api/open`, `?today=` solo fuera de producción, `pnpm reset-state -- --yes`.
    Producción exige `STATE_KEY`. Hecho; **no verificado contra Redis ni en Vercel**.
  - Hito 2 (PR #3): el CTO eligió **híbrido** (base B + hoja cosida y cámara lejana de A).
  - Hito 3 (PR #5): jardín con three + fiber, hoja del poema, etiqueta de estado, vista 2D
    de respaldo, simulador de desarrollo (`pnpm dev` y `?mock` o `?mock=N`). Capturas en
    `docs/capturas/`. Hecho; **no verificado en iPhone ni contra la API real**.
  - Hito 4 (PR #7): manifest, icono de rosa, metas `apple-*`, nota de instalación (pasos en
    Safari; "Ábrelo en Safari" en navegadores internos como Instagram). Nombre provisional
    bajo el icono: "Jardín" (`public/manifest.webmanifest` e `index.html`). Hecho; **no
    verificado en iPhone**.
  - Auditoría de diseño (`web-design-guidelines` + `impeccable audit`, 2026-11-16): seis
    hallazgos de accesibilidad aplicados en `fix/auditoria` (foco visible, vista 2D, texto
    de la etiqueta sin capullo, `role="status"` fijo). Contraste AA y tamaños táctiles sin
    hallazgos. Nada en la interfaz revela el número de poemas. Solo probado en Chromium;
    `:has()` exige iOS 15.4+.
  - Revisiones: `/code-review` en los cuatro PR de código y `/security-review` en la API, con
    hallazgos aplicados. Codex: no verificado. `web-design-guidelines` e `impeccable audit`
    pendientes (gate del hito 4).
  - **Bloqueado:** crear el proyecto en Vercel por MCP devolvió 403 (reintentado el
    2026-11-16; listar repos de GitHub desde Vercel da 401: la conexión Vercel-GitHub
    necesita reautenticarse o acceso al repo privado). Lo hace el CTO desde el
    panel: importar `jardin-de-rosas`, añadir Upstash Redis del Marketplace y definir
    `STATE_KEY` distinto en producción (`jardin:prod`) y preview (`jardin:preview`).
  - Deuda anotada: chunk de la escena 246 kB gzip; fuera de producción una fecha simulada
    muy lejana bloquea la clave hasta `reset-state`.

## Poemas: acuerdos de contenido (2026-11-15)

- Material concreto disponible: piedra pintada con las iniciales, libreta forrada en jean,
  sus gestos con las manos, cómo baila, el cumpleaños de la perrita, su frase de orgullo,
  los días sin dinero para ir a verla.
- Recomendación del chairman, pendiente de respuesta del CTO: los temas más duros de la
  ruptura se hablan en persona y no van en los poemas; un solo poema corto de
  responsabilidad, sin detalles; "para toda la vida" solo en el último, como deseo.
- La perrita se llama Clarita. Se tratan de tú. Pendiente: quién pintó la piedra.
- Los borradores no se guardan en el repo hasta que el CTO los apruebe.

## Decisiones del CTO (2026-11-13)

- Jardín de rosas. No se reutiliza nada de `ramo-brigethe` (ni aspecto, ni contenido, ni código).
- Desbloqueo a su ritmo: máximo un poema nuevo por día, sin acumular ni perder.
- Sin notificaciones.
- Poemas: material del CTO, forma del chairman. Viven solo en el servidor.
- Nunca se muestra cuántos poemas hay ni cuántos quedan.

## Siguiente paso concreto

1. El CTO conecta Vercel + Upstash + `STATE_KEY` (arriba).
2. Con preview disponible: recorrer 15 días con `?today=`, dos `POST` simultáneos, y
   comprobar que ninguna respuesta revela el total.
3. Probar en un iPhone real (lista al final del plan).
4. Poemas: el CTO corrige el primer borrador y responde quién pintó la piedra.

## Pendiente del CTO

- Material para los poemas (escenas concretas, no adjetivos).
- Nombre e ícono que ella verá en su pantalla de inicio.
- Confirmar si tiene un iPhone para la prueba real.
- Posible clic en el panel de Vercel para crear la base Upstash Redis.

## No verificado

- Todo lo que depende de un iPhone real (lista al final del plan).
- Documentación actual de Upstash Redis y de funciones de Vercel: se consulta antes del hito 1.

## Cómo verificar

`pnpm install && pnpm build && pnpm test` (26 tests). Ver el jardín sin servidor:
`pnpm dev` y abrir `/?mock` o `/?mock=15`.

## Planes cerrados

Ninguno.
