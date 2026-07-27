import type { Config } from '@netlify/functions'
import { admin, getUser } from '@netlify/identity'
import { and, asc, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm'
import { db } from '../../db/index.js'
import {
  activity,
  attendance,
  calendarEvents,
  channels,
  documents,
  leaveRequests,
  messages,
  notifications,
  profiles,
  projects,
  taskComments,
  tasks,
} from '../../db/schema.js'

const ADMIN_EMAIL = 'admin@growthnestt.com'

type WorkspaceRole = 'super_admin' | 'manager' | 'employee'

async function getProfile() {
  const user = await getUser()
  if (!user?.email) throw new Response('Unauthorized', { status: 401 })
  const email = user.email.toLowerCase()
  const [existing] = await db.select().from(profiles).where(eq(profiles.email, email)).limit(1)
  if (existing) {
    await db.update(profiles).set({ lastSeenAt: new Date(), identityId: user.id, updatedAt: new Date() }).where(eq(profiles.id, existing.id))
    return { user, profile: existing }
  }
  if (email !== ADMIN_EMAIL) throw new Response('Profile not provisioned', { status: 403 })
  const [profile] = await db.insert(profiles).values({
    identityId: user.id,
    email,
    fullName: 'GrowthNestt Admin',
    role: 'super_admin',
    title: 'Workspace Administrator',
    department: 'Leadership',
  }).returning()
  await seedWorkspace(profile.id)
  return { user, profile }
}

async function seedWorkspace(ownerId: string) {
  const existing = await db.select({ count: sql<number>`count(*)` }).from(projects)
  if (Number(existing[0]?.count ?? 0) > 0) return
  const [brand, commerce, launch] = await db.insert(projects).values([
    { name: 'Brand Momentum', client: 'Aurum Living', description: 'Always-on social, content and community growth.', status: 'active', progress: 72, budget: 180000, color: '#6B0F1A', ownerId, dueDate: new Date('2026-08-28') },
    { name: 'Performance Sprint', client: 'Northstar Commerce', description: 'Paid acquisition and conversion rate optimization.', status: 'active', progress: 46, budget: 240000, color: '#C8A15A', ownerId, dueDate: new Date('2026-09-15') },
    { name: 'Product Launch', client: 'Nexa Wellness', description: 'Launch narrative, creator rollout and media plan.', status: 'planning', progress: 18, budget: 125000, color: '#8B1E2D', ownerId, dueDate: new Date('2026-10-02') },
  ]).returning()
  await db.insert(tasks).values([
    { title: 'Approve August content calendar', projectId: brand.id, assigneeId: ownerId, reporterId: ownerId, status: 'review', priority: 'high', dueDate: new Date('2026-07-29'), labels: ['Content', 'Client'] },
    { title: 'Build acquisition dashboard', projectId: commerce.id, assigneeId: ownerId, reporterId: ownerId, status: 'in_progress', priority: 'urgent', dueDate: new Date('2026-07-30'), labels: ['Analytics'] },
    { title: 'Finalize launch messaging', projectId: launch.id, assigneeId: ownerId, reporterId: ownerId, status: 'todo', priority: 'high', dueDate: new Date('2026-08-03'), labels: ['Strategy'] },
    { title: 'Weekly client performance recap', projectId: brand.id, assigneeId: ownerId, reporterId: ownerId, status: 'done', priority: 'medium', completedAt: new Date(), labels: ['Reporting'] },
  ])
  const [general] = await db.insert(channels).values({ name: 'general', description: 'Company-wide updates and wins', createdBy: ownerId }).returning()
  await db.insert(messages).values({ channelId: general.id, authorId: ownerId, body: 'Welcome to GrowthNestt Workspace — one place for focused, accountable growth.' })
  await db.insert(calendarEvents).values([
    { title: 'Weekly growth review', description: 'Review active accounts and blockers.', startAt: new Date('2026-07-28T10:30:00+05:30'), endAt: new Date('2026-07-28T11:15:00+05:30'), createdBy: ownerId },
    { title: 'Aurum client sync', description: 'Content approvals and August priorities.', startAt: new Date('2026-07-30T15:00:00+05:30'), endAt: new Date('2026-07-30T15:45:00+05:30'), color: '#6B0F1A', projectId: brand.id, createdBy: ownerId },
  ])
}

async function snapshot(profileId: string, role: WorkspaceRole) {
  const [team, allProjects, allTasks, allComments, attendanceRows, leaves, channelRows, messageRows, events, docs, notices, timeline] = await Promise.all([
    db.select().from(profiles).orderBy(asc(profiles.fullName)),
    db.select().from(projects).orderBy(desc(projects.updatedAt)),
    db.select().from(tasks).orderBy(asc(tasks.position), desc(tasks.updatedAt)),
    db.select().from(taskComments).orderBy(asc(taskComments.createdAt)),
    role === 'employee' ? db.select().from(attendance).where(eq(attendance.profileId, profileId)).orderBy(desc(attendance.punchIn)) : db.select().from(attendance).orderBy(desc(attendance.punchIn)),
    role === 'employee' ? db.select().from(leaveRequests).where(eq(leaveRequests.profileId, profileId)).orderBy(desc(leaveRequests.createdAt)) : db.select().from(leaveRequests).orderBy(desc(leaveRequests.createdAt)),
    db.select().from(channels).orderBy(asc(channels.name)),
    db.select().from(messages).orderBy(asc(messages.createdAt)).limit(250),
    db.select().from(calendarEvents).orderBy(asc(calendarEvents.startAt)),
    db.select().from(documents).orderBy(desc(documents.createdAt)),
    db.select().from(notifications).where(eq(notifications.profileId, profileId)).orderBy(desc(notifications.createdAt)).limit(50),
    db.select().from(activity).orderBy(desc(activity.createdAt)).limit(80),
  ])
  return { team, projects: allProjects, tasks: allTasks, comments: allComments, attendance: attendanceRows, leaves, channels: channelRows, messages: messageRows, events, documents: docs, notifications: notices, activity: timeline }
}

async function logActivity(actorId: string, action: string, entityType: string, entityId: string | null, detail: string) {
  await db.insert(activity).values({ actorId, action, entityType, entityId, detail })
}

function requireManager(role: WorkspaceRole) {
  if (role === 'employee') throw new Response('Manager access required', { status: 403 })
}

export default async (request: Request) => {
  try {
    const { profile } = await getProfile()
    const role = profile.role as WorkspaceRole
    const url = new URL(request.url)

    if (request.method === 'GET') {
      const search = url.searchParams.get('search')?.trim()
      if (search) {
        const term = `%${search}%`
        const [people, foundProjects, foundTasks] = await Promise.all([
          db.select().from(profiles).where(or(ilike(profiles.fullName, term), ilike(profiles.email, term), ilike(profiles.department, term))).limit(8),
          db.select().from(projects).where(or(ilike(projects.name, term), ilike(projects.client, term))).limit(8),
          db.select().from(tasks).where(or(ilike(tasks.title, term), ilike(tasks.description, term))).limit(12),
        ])
        return Response.json({ people, projects: foundProjects, tasks: foundTasks })
      }
      await seedWorkspace(profile.id)
      return Response.json({ currentUser: profile, data: await snapshot(profile.id, role), serverTime: new Date().toISOString() })
    }

    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })
    const body = await request.json() as Record<string, any>

    switch (body.action) {
      case 'createEmployee': {
        if (role !== 'super_admin') throw new Response('Super Admin access required', { status: 403 })
        const employeeRole = body.role === 'manager' ? 'manager' : 'employee'
        const identityUser = await admin.createUser({
          email: String(body.email).toLowerCase(),
          password: String(body.password),
          data: { app_metadata: { roles: [employeeRole] }, user_metadata: { full_name: body.fullName } },
        })
        const [employee] = await db.insert(profiles).values({
          identityId: identityUser.id,
          email: String(body.email).toLowerCase(),
          fullName: body.fullName,
          role: employeeRole,
          title: body.title || 'Team Member',
          department: body.department || 'Growth',
          phone: body.phone || null,
        }).returning()
        await logActivity(profile.id, 'created', 'employee', employee.id, `${profile.fullName} created ${employee.fullName}'s account`)
        return Response.json({ employee })
      }
      case 'createTask': {
        requireManager(role)
        const [task] = await db.insert(tasks).values({
          title: body.title,
          description: body.description || '',
          projectId: body.projectId || null,
          assigneeId: body.assigneeId || null,
          reporterId: profile.id,
          status: body.status || 'todo',
          priority: body.priority || 'medium',
          dueDate: body.dueDate ? new Date(body.dueDate) : null,
          labels: body.labels || [],
        }).returning()
        await logActivity(profile.id, 'created', 'task', task.id, `${profile.fullName} created “${task.title}”`)
        if (task.assigneeId && task.assigneeId !== profile.id) await db.insert(notifications).values({ profileId: task.assigneeId, title: 'New task assigned', body: task.title, kind: 'task' })
        return Response.json({ task })
      }
      case 'updateTask': {
        const [current] = await db.select().from(tasks).where(eq(tasks.id, body.id)).limit(1)
        if (!current) throw new Response('Task not found', { status: 404 })
        if (role === 'employee' && current.assigneeId !== profile.id) throw new Response('Not authorized', { status: 403 })
        const values: Record<string, any> = { updatedAt: new Date() }
        const editableFields = role === 'employee' ? ['status'] : ['title', 'description', 'status', 'priority', 'assigneeId', 'projectId', 'position']
        for (const key of editableFields) if (body[key] !== undefined) values[key] = body[key]
        if (body.status === 'done') values.completedAt = new Date()
        const [task] = await db.update(tasks).set(values).where(eq(tasks.id, body.id)).returning()
        await logActivity(profile.id, 'updated', 'task', task.id, `${profile.fullName} moved “${task.title}” to ${String(task.status).replace('_', ' ')}`)
        return Response.json({ task })
      }
      case 'comment': {
        const [comment] = await db.insert(taskComments).values({ taskId: body.taskId, authorId: profile.id, body: body.body }).returning()
        await logActivity(profile.id, 'commented', 'task', body.taskId, `${profile.fullName} added a task comment`)
        return Response.json({ comment })
      }
      case 'createProject': {
        requireManager(role)
        const [project] = await db.insert(projects).values({ name: body.name, client: body.client, description: body.description || '', status: body.status || 'planning', ownerId: profile.id, dueDate: body.dueDate ? new Date(body.dueDate) : null, budget: Number(body.budget || 0), color: body.color || '#6B0F1A' }).returning()
        await logActivity(profile.id, 'created', 'project', project.id, `${profile.fullName} created ${project.name}`)
        return Response.json({ project })
      }
      case 'attendance': {
        const workDate = new Date().toISOString().slice(0, 10)
        const [open] = await db.select().from(attendance).where(and(eq(attendance.profileId, profile.id), eq(attendance.workDate, workDate), isNull(attendance.punchOut))).limit(1)
        if (open) {
          const now = new Date()
          const workMinutes = Math.max(1, Math.round((now.getTime() - open.punchIn.getTime()) / 60000))
          const [row] = await db.update(attendance).set({ punchOut: now, workMinutes, note: body.note || open.note }).where(eq(attendance.id, open.id)).returning()
          await logActivity(profile.id, 'punched out', 'attendance', row.id, `${profile.fullName} completed ${Math.floor(workMinutes / 60)}h ${workMinutes % 60}m`)
          return Response.json({ attendance: row, mode: 'out' })
        }
        const [row] = await db.insert(attendance).values({ profileId: profile.id, workDate, punchIn: new Date(), note: body.note || '' }).returning()
        await logActivity(profile.id, 'punched in', 'attendance', row.id, `${profile.fullName} started the workday`)
        return Response.json({ attendance: row, mode: 'in' })
      }
      case 'requestLeave': {
        const [leave] = await db.insert(leaveRequests).values({ profileId: profile.id, type: body.type, startDate: body.startDate, endDate: body.endDate, reason: body.reason }).returning()
        await logActivity(profile.id, 'requested', 'leave', leave.id, `${profile.fullName} requested ${body.type}`)
        return Response.json({ leave })
      }
      case 'reviewLeave': {
        requireManager(role)
        const [leave] = await db.update(leaveRequests).set({ status: body.status, reviewedBy: profile.id, updatedAt: new Date() }).where(eq(leaveRequests.id, body.id)).returning()
        await db.insert(notifications).values({ profileId: leave.profileId, title: `Leave ${body.status}`, body: `${leave.startDate} — ${leave.endDate}`, kind: 'leave' })
        await logActivity(profile.id, body.status, 'leave', leave.id, `${profile.fullName} ${body.status} a leave request`)
        return Response.json({ leave })
      }
      case 'sendMessage': {
        const [message] = await db.insert(messages).values({ channelId: body.channelId, authorId: profile.id, body: body.body }).returning()
        await logActivity(profile.id, 'messaged', 'channel', body.channelId, `${profile.fullName} posted in team chat`)
        return Response.json({ message })
      }
      case 'createEvent': {
        const [event] = await db.insert(calendarEvents).values({ title: body.title, description: body.description || '', startAt: new Date(body.startAt), endAt: new Date(body.endAt), color: body.color || '#C8A15A', projectId: body.projectId || null, createdBy: profile.id }).returning()
        await logActivity(profile.id, 'created', 'event', event.id, `${profile.fullName} scheduled ${event.title}`)
        return Response.json({ event })
      }
      case 'readNotifications': {
        await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.profileId, profile.id), isNull(notifications.readAt)))
        return Response.json({ ok: true })
      }
      default:
        return Response.json({ error: 'Unknown action' }, { status: 400 })
    }
  } catch (error) {
    if (error instanceof Response) return error
    console.error('Workspace API error', error)
    return Response.json({ error: error instanceof Error ? error.message : 'Unexpected error' }, { status: 500 })
  }
}

export const config: Config = { path: '/api/workspace' }
