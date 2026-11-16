import { ConfigError } from './_store.js'

const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' }

export async function respond(run: () => Promise<unknown>): Promise<Response> {
  try {
    return new Response(JSON.stringify(await run()), { headers })
  } catch (e) {
    console.error(e)
    // Mensaje fijo: nunca se filtran valores de entorno ni detalles internos.
    const error = e instanceof ConfigError ? 'Servidor sin configurar' : 'Error del servidor'
    return new Response(JSON.stringify({ error }), { status: 500, headers })
  }
}

export const notAllowed = (allow: string) =>
  new Response(null, { status: 405, headers: { Allow: allow, 'Cache-Control': 'no-store' } })
