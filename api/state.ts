import { resolveToday, view } from './_advance'
import { notAllowed, respond } from './_http'
import { poems } from './_poems'
import { readState } from './_store'

export default {
  fetch(request: Request) {
    if (request.method !== 'GET') return notAllowed('GET')
    const today = resolveToday(process.env.VERCEL_ENV, new URL(request.url).searchParams.get('today'), new Date())
    return respond(async () => view(await readState(), today, poems.length, poems))
  },
}
