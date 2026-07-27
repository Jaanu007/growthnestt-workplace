import type { Config } from '@netlify/functions'
import { getUser } from '@netlify/identity'
import { desc, eq } from 'drizzle-orm'
import OpenAI from 'openai'
import { db } from '../../db/index.js'
import { activity, profiles, projects, tasks } from '../../db/schema.js'

export default async (request: Request) => {
  const user = await getUser()
  if (!user?.email) return new Response('Unauthorized', { status: 401 })
  const [profile] = await db.select().from(profiles).where(eq(profiles.email, user.email.toLowerCase())).limit(1)
  if (!profile) return new Response('Profile not provisioned', { status: 403 })
  const { prompt } = await request.json() as { prompt?: string }
  if (!prompt?.trim()) return Response.json({ error: 'Prompt required' }, { status: 400 })

  const [projectRows, taskRows, recentActivity] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.updatedAt)).limit(20),
    db.select().from(tasks).orderBy(desc(tasks.updatedAt)).limit(80),
    db.select().from(activity).orderBy(desc(activity.createdAt)).limit(30),
  ])
  const openai = new OpenAI()
  const completion = await openai.responses.create({
    model: 'gpt-5.2',
    input: [
      { role: 'system', content: `You are Nestt AI, GrowthNestt's concise operations copilot. Help ${profile.fullName} (${profile.role}) prioritize work, summarize delivery, identify blockers, and write clear action plans. Never invent records. Workspace snapshot: ${JSON.stringify({ projects: projectRows, tasks: taskRows, recentActivity })}` },
      { role: 'user', content: prompt },
    ],
  })
  return Response.json({ response: completion.output_text })
}

export const config: Config = { path: '/api/assistant' }
