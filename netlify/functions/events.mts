import type { Config } from '@netlify/functions'
import { getUser } from '@netlify/identity'
import { desc, gt } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { activity } from '../../db/schema.js'

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

export default async (request: Request) => {
  const user = await getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })
  const sinceValue = new URL(request.url).searchParams.get('since')
  const since = sinceValue ? new Date(sinceValue) : new Date(Date.now() - 5000)

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const rows = await db.select().from(activity).where(gt(activity.createdAt, since)).orderBy(desc(activity.createdAt)).limit(50)
    if (rows.length) return Response.json({ events: rows, serverTime: new Date().toISOString() })
    await wait(750)
  }
  return Response.json({ events: [], serverTime: new Date().toISOString() })
}

export const config: Config = { path: '/api/events' }
