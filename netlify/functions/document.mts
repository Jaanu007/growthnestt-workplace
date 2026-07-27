import type { Config, Context } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { getUser } from '@netlify/identity'

export default async (_request: Request, context: Context) => {
  const user = await getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })
  const key = decodeURIComponent(context.params.key || '')
  if (!key) return new Response('Not found', { status: 404 })
  const store = getStore({ name: 'workspace-documents', consistency: 'strong' })
  const result = await store.getWithMetadata(key, { type: 'blob' })
  if (!result) return new Response('Not found', { status: 404 })
  const metadata = result.metadata as { name?: string; mimeType?: string }
  return new Response(result.data, { headers: { 'content-type': metadata.mimeType || 'application/octet-stream', 'content-disposition': `inline; filename="${metadata.name || 'document'}"`, 'cache-control': 'private, max-age=300' } })
}

export const config: Config = { path: '/api/document/:key' }
