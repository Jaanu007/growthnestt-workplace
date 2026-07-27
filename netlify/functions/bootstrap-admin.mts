import type { Config } from '@netlify/functions'
import { admin, login, verifyRequestOrigin } from '@netlify/identity'

const ADMIN_EMAIL = 'admin@growthnestt.com'

export default async (request: Request) => {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  verifyRequestOrigin(request)

  const { email, password } = await request.json() as { email?: string; password?: string }
  if (email?.toLowerCase() !== ADMIN_EMAIL || !password || password.length < 10) {
    return Response.json({ error: 'Invalid administrator credentials.' }, { status: 400 })
  }

  const users = await admin.listUsers({ page: 1, perPage: 2 })
  if (users.length === 0) {
    await admin.createUser({
      email: ADMIN_EMAIL,
      password,
      data: {
        app_metadata: { roles: ['super_admin'] },
        user_metadata: { full_name: 'GrowthNestt Admin' },
      },
    })
  } else if (!users.some((user) => user.email?.toLowerCase() === ADMIN_EMAIL)) {
    return Response.json({ error: 'Workspace is already initialized.' }, { status: 409 })
  }

  await login(ADMIN_EMAIL, password)
  return Response.json({ ok: true })
}

export const config: Config = { path: '/api/bootstrap-admin' }
