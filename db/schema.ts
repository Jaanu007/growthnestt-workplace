import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

export const roleEnum = pgEnum('workspace_role', ['super_admin', 'manager', 'employee'])
export const projectStatusEnum = pgEnum('project_status', ['planning', 'active', 'on_hold', 'completed'])
export const taskStatusEnum = pgEnum('task_status', ['backlog', 'todo', 'in_progress', 'review', 'done'])
export const priorityEnum = pgEnum('priority', ['low', 'medium', 'high', 'urgent'])
export const leaveStatusEnum = pgEnum('leave_status', ['pending', 'approved', 'declined'])

export const profiles = pgTable('profiles', {
  id: uuid().defaultRandom().primaryKey(),
  identityId: text('identity_id').unique(),
  email: text().notNull().unique(),
  fullName: text('full_name').notNull(),
  role: roleEnum().notNull().default('employee'),
  title: text().notNull().default('Team Member'),
  department: text().notNull().default('Growth'),
  avatarUrl: text('avatar_url'),
  phone: text(),
  location: text().default('Agra, India'),
  status: text().notNull().default('active'),
  joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex('profiles_email_idx').on(table.email), index('profiles_role_idx').on(table.role)])

export const projects = pgTable('projects', {
  id: uuid().defaultRandom().primaryKey(),
  name: text().notNull(),
  client: text().notNull(),
  description: text().notNull().default(''),
  status: projectStatusEnum().notNull().default('planning'),
  color: text().notNull().default('#6B0F1A'),
  progress: integer().notNull().default(0),
  budget: integer().notNull().default(0),
  dueDate: timestamp('due_date', { withTimezone: true }),
  ownerId: uuid('owner_id').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const projectMembers = pgTable('project_members', {
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex('project_members_unique').on(table.projectId, table.profileId)])

export const tasks = pgTable('tasks', {
  id: uuid().defaultRandom().primaryKey(),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
  title: text().notNull(),
  description: text().notNull().default(''),
  status: taskStatusEnum().notNull().default('todo'),
  priority: priorityEnum().notNull().default('medium'),
  assigneeId: uuid('assignee_id').references(() => profiles.id, { onDelete: 'set null' }),
  reporterId: uuid('reporter_id').references(() => profiles.id, { onDelete: 'set null' }),
  dueDate: timestamp('due_date', { withTimezone: true }),
  estimateMinutes: integer('estimate_minutes').notNull().default(60),
  position: integer().notNull().default(0),
  labels: jsonb().$type<string[]>().notNull().default([]),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('tasks_status_idx').on(table.status), index('tasks_assignee_idx').on(table.assigneeId)])

export const taskComments = pgTable('task_comments', {
  id: uuid().defaultRandom().primaryKey(),
  taskId: uuid('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }),
  authorId: uuid('author_id').references(() => profiles.id, { onDelete: 'set null' }),
  body: text().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const attendance = pgTable('attendance', {
  id: uuid().defaultRandom().primaryKey(),
  profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  workDate: text('work_date').notNull(),
  punchIn: timestamp('punch_in', { withTimezone: true }).notNull(),
  punchOut: timestamp('punch_out', { withTimezone: true }),
  workMinutes: integer('work_minutes').notNull().default(0),
  note: text().notNull().default(''),
}, (table) => [uniqueIndex('attendance_profile_date_idx').on(table.profileId, table.workDate)])

export const leaveRequests = pgTable('leave_requests', {
  id: uuid().defaultRandom().primaryKey(),
  profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  type: text().notNull().default('Annual leave'),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  reason: text().notNull(),
  status: leaveStatusEnum().notNull().default('pending'),
  reviewedBy: uuid('reviewed_by').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const channels = pgTable('channels', {
  id: uuid().defaultRandom().primaryKey(),
  name: text().notNull().unique(),
  description: text().notNull().default(''),
  isPrivate: boolean('is_private').notNull().default(false),
  createdBy: uuid('created_by').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const messages = pgTable('messages', {
  id: uuid().defaultRandom().primaryKey(),
  channelId: uuid('channel_id').notNull().references(() => channels.id, { onDelete: 'cascade' }),
  authorId: uuid('author_id').references(() => profiles.id, { onDelete: 'set null' }),
  body: text().notNull(),
  attachmentUrl: text('attachment_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const calendarEvents = pgTable('calendar_events', {
  id: uuid().defaultRandom().primaryKey(),
  title: text().notNull(),
  description: text().notNull().default(''),
  startAt: timestamp('start_at', { withTimezone: true }).notNull(),
  endAt: timestamp('end_at', { withTimezone: true }).notNull(),
  color: text().notNull().default('#C8A15A'),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
  createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const documents = pgTable('documents', {
  id: uuid().defaultRandom().primaryKey(),
  name: text().notNull(),
  blobKey: text('blob_key').notNull().unique(),
  url: text().notNull(),
  mimeType: text('mime_type').notNull(),
  size: integer().notNull(),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
  uploadedBy: uuid('uploaded_by').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const notifications = pgTable('notifications', {
  id: uuid().defaultRandom().primaryKey(),
  profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  title: text().notNull(),
  body: text().notNull(),
  kind: text().notNull().default('info'),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const activity = pgTable('activity', {
  id: uuid().defaultRandom().primaryKey(),
  actorId: uuid('actor_id').references(() => profiles.id, { onDelete: 'set null' }),
  action: text().notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  detail: text().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('activity_created_idx').on(table.createdAt)])
