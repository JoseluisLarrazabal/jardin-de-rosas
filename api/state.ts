import { resolveToday, view } from './_advance.js'
import { notAllowed, respond } from './_http.js'
import { poems } from './_poems.js'
import { readState } from './_store.js'

export default {
  fetch(request: Request) {
    if (request.method !== 'GET') return notAllowed('GET')
    const today = resolveToday(process.env.VERCEL_ENV, new URL(request.url).searchParams.get('today'), new Date())
    return respond(async () => view(await readState(), today, poems.length, poems))
  },
}
