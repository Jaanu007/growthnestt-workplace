import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { getUser } from '@netlify/identity'
import { eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { activity, documents, profiles } from '../../db/schema.js'

export default async (request: Request) => {
  const user = await getUser()
  if (!user?.email) return new Response('Unauthorized', { status: 401 })
  const [profile] = await db.select().from(profiles).where(eq(profiles.email, user.email.toLowerCase())).limit(1)
  if (!profile) return new Response('Profile not provisioned', { status: 403 })
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  const form = await request.formData()
  const file = form.get('file')
  if (!(file instanceof File)) return Response.json({ error: 'File required' }, { status: 400 })
  if (file.size > 20 * 1024 * 1024) return Response.json({ error: 'Maximum file size is 20 MB' }, { status: 413 })

  const key = `${profile.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`
  const store = getStore({ name: 'workspace-documents', consistency: 'strong' })
  await store.set(key, file, { metadata: { name: file.name, uploader: profile.id, mimeType: file.type } })
  const url = `/api/document/${encodeURIComponent(key)}`
  const [document] = await db.insert(documents).values({ name: file.name, blobKey: key, url, mimeType: file.type || 'application/octet-stream', size: file.size, projectId: form.get('projectId')?.toString() || null, uploadedBy: profile.id }).returning()
  await db.insert(activity).values({ actorId: profile.id, action: 'uploaded', entityType: 'document', entityId: document.id, detail: `${profile.fullName} uploaded ${file.name}` })
  return Response.json({ document })
}

export const config: Config = { path: '/api/documents' }
