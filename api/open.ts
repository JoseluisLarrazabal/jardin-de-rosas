import { resolveToday, view } from './_advance'
import { notAllowed, respond } from './_http'
import { poems } from './_poems'
import { advanceState } from './_store'

export default {
  fetch(request: Request) {
    if (request.method !== 'POST') return notAllowed('POST')
    const today = resolveToday(process.env.VERCEL_ENV, new URL(request.url).searchParams.get('today'), new Date())
    return respond(async () => view(await advanceState(today, poems.length), today, poems.length, poems))
  },
}
