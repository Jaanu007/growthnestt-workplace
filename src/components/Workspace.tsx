import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity as ActivityIcon, BarChart3, Bell, CalendarDays, Check, ChevronDown, ChevronRight, CircleGauge,
  Clock3, Download, FileText, FolderKanban, LayoutDashboard, LogOut, Menu, MessageCircle, MoreHorizontal,
  Paperclip, Plus, Search, Send, Sparkles, Timer, Upload, UserPlus, Users, X, Zap,
} from 'lucide-react'
import { useIdentity } from '../lib/identity-context'
import type { DocumentRecord, Profile, Task, ViewKey, WorkspaceData } from '../lib/types'

const nav: { key: ViewKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { key: 'tasks', label: 'Tasks', icon: FolderKanban },
  { key: 'projects', label: 'Projects', icon: CircleGauge },
  { key: 'employees', label: 'People', icon: Users },
  { key: 'attendance', label: 'Attendance', icon: Clock3 },
  { key: 'chat', label: 'Team chat', icon: MessageCircle },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays },
  { key: 'documents', label: 'Documents', icon: FileText },
  { key: 'reports', label: 'Reports', icon: BarChart3 },
  { key: 'assistant', label: 'Nestt AI', icon: Sparkles },
]

const statuses = [
  { key: 'backlog', label: 'Backlog', color: '#77716d' },
  { key: 'todo', label: 'To do', color: '#C8A15A' },
  { key: 'in_progress', label: 'In progress', color: '#D06A3B' },
  { key: 'review', label: 'Review', color: '#8B1E2D' },
  { key: 'done', label: 'Complete', color: '#4C7B61' },
] as const

function initials(name = '') { return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() }
function formatDate(value?: string) { return value ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : 'No date' }
function formatTime(value?: string) { return value ? new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(value)) : '—' }
function relative(value: string) {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (minutes < 1) return 'now'
  if (minutes < 60) return `${minutes}m`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`
  return `${Math.floor(minutes / 1440)}d`
}
function displayStatus(value: string) { return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) }

function Avatar({ person, small = false }: { person?: Profile; small?: boolean }) {
  return <span className={`avatar ${small ? 'avatar-small' : ''}`}>{initials(person?.fullName || 'GN')}</span>
}

function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  return <div className="modal-backdrop" onMouseDown={onClose}>
    <div className={`modal ${wide ? 'modal-wide' : ''}`} onMouseDown={(event) => event.stopPropagation()}>
      <div className="modal-head"><div><span className="eyebrow">GrowthNestt Workspace</span><h2>{title}</h2></div><button className="icon-button" onClick={onClose}><X size={18} /></button></div>
      {children}
    </div>
  </div>
}

function LoginScreen() {
  const { login, error } = useIdentity()
  const [submitting, setSubmitting] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSubmitting(true)
    await login(String(form.get('email')), String(form.get('password'))).catch(() => undefined)
    setSubmitting(false)
  }
  return <main className="login-page">
    <div className="login-brand-panel">
      <div className="login-brand-top"><img src="/growthnestt-logo.png" alt="GrowthNestt" /><span>GROWTHNESTT</span></div>
      <div className="login-brand-copy"><span className="eyebrow light">Your company command center</span><h1>Build momentum.<br />Keep it visible.</h1><p>Projects, people, conversations and performance — connected in one focused workspace.</p></div>
      <div className="login-proof"><div><strong>01</strong><span>One source of truth</span></div><div><strong>02</strong><span>Real-time accountability</span></div><div><strong>03</strong><span>Decisions with context</span></div></div>
    </div>
    <div className="login-form-panel">
      <form className="login-card" onSubmit={submit}>
        <div className="login-mark"><img src="/growthnestt-logo.png" alt="" /><div><strong>GrowthNestt</strong><span>Workspace</span></div></div>
        <div><span className="eyebrow">Private company workspace</span><h2>Welcome back</h2><p>Sign in with the credentials assigned by your Super Admin.</p></div>
        <label>Email address<input type="email" name="email" autoComplete="email" placeholder="name@growthnestt.com" required /></label>
        <label>Password<input type="password" name="password" autoComplete="current-password" placeholder="Enter your password" required /></label>
        {error && <div className="form-error">{error}</div>}
        <button className="primary-button login-button" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in to Workspace'}<ChevronRight size={18} /></button>
        <p className="login-note">Account access is managed exclusively by the GrowthNestt Super Admin.</p>
      </form>
    </div>
  </main>
}

function LoadingScreen() {
  return <div className="loading-page"><img src="/growthnestt-logo.png" alt="GrowthNestt" /><div className="loading-line"><span /></div><p>Opening your workspace</p></div>
}

function WorkspaceErrorScreen({ message, onRetry, onLogout }: { message: string; onRetry: () => void; onLogout: () => void }) {
  return <div className="loading-page"><img src="/growthnestt-logo.png" alt="GrowthNestt" /><h2>Workspace could not open</h2><p>{message}</p><div className="button-row"><button className="primary-button" onClick={onRetry}>Try again</button><button className="secondary-button" onClick={onLogout}>Sign out</button></div></div>
}

export function Workspace() {
  const { user, ready, logout } = useIdentity()
  const [currentUser, setCurrentUser] = useState<Profile | null>(null)
  const [data, setData] = useState<WorkspaceData | null>(null)
  const [view, setView] = useState<ViewKey>('dashboard')
  const [loading, setLoading] = useState(true)
  const [workspaceError, setWorkspaceError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchResults, setSearchResults] = useState<any>(null)
  const [modal, setModal] = useState<string | null>(null)
  const lastSync = useRef(new Date().toISOString())

  async function loadWorkspace(quiet = false) {
    if (!quiet) setLoading(true)
    setWorkspaceError('')
    try {
      const response = await fetch('/api/workspace')
      if (response.status === 401) {
        await logout()
        return
      }
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Unable to load your workspace. Please try again.')
      setCurrentUser(result.currentUser)
      setData(result.data)
      lastSync.current = result.serverTime
    } catch (loadError) {
      setWorkspaceError(loadError instanceof Error ? loadError.message : 'Unable to load your workspace. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function action(payload: Record<string, unknown>, refresh = true) {
    const response = await fetch('/api/workspace', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(result.error || 'Something went wrong')
    if (refresh) await loadWorkspace(true)
    return result
  }

  useEffect(() => { if (user) loadWorkspace(); else setLoading(false) }, [user])
  useEffect(() => {
    if (!user) return
    let active = true
    async function listen() {
      while (active) {
        try {
          const response = await fetch(`/api/events?since=${encodeURIComponent(lastSync.current)}`)
          const result = await response.json()
          lastSync.current = result.serverTime || new Date().toISOString()
          if (active && result.events?.length) await loadWorkspace(true)
        } catch { await new Promise((resolve) => setTimeout(resolve, 2500)) }
      }
    }
    listen()
    return () => { active = false }
  }, [user])

  async function search(term: string) {
    if (term.trim().length < 2) return setSearchResults(null)
    const response = await fetch(`/api/workspace?search=${encodeURIComponent(term)}`)
    setSearchResults(await response.json())
  }

  if (!ready) return <LoadingScreen />
  if (!user) return <LoginScreen />
  if (workspaceError) return <WorkspaceErrorScreen message={workspaceError} onRetry={() => loadWorkspace()} onLogout={() => logout()} />
  if (loading || !data || !currentUser) return <LoadingScreen />

  const unread = data.notifications.filter((notice) => !notice.readAt).length
  const title = nav.find((item) => item.key === view)?.label || 'Overview'
  const canManage = currentUser.role !== 'employee'

  return <div className="workspace-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand-lockup"><img src="/growthnestt-logo.png" alt="GrowthNestt" /><div><strong>GrowthNestt</strong><span>Workspace</span></div></div>
      <div className="workspace-switch"><span className="workspace-icon">GN</span><div><strong>GrowthNestt</strong><span>Company workspace</span></div><ChevronDown size={15} /></div>
      <nav className="main-nav">
        <span className="nav-label">Workspace</span>
        {nav.slice(0, 7).map((item) => <button key={item.key} className={view === item.key ? 'active' : ''} onClick={() => { setView(item.key); setMenuOpen(false) }}><item.icon size={18} /><span>{item.label}</span>{item.key === 'chat' && <i>{data.messages.length}</i>}</button>)}
        <span className="nav-label nav-label-second">Intelligence</span>
        {nav.slice(7).map((item) => <button key={item.key} className={view === item.key ? 'active' : ''} onClick={() => { setView(item.key); setMenuOpen(false) }}><item.icon size={18} /><span>{item.label}</span>{item.key === 'assistant' && <em>AI</em>}</button>)}
      </nav>
      <div className="sidebar-pulse"><div><Zap size={16} /><span>Live sync</span></div><strong>All systems connected</strong></div>
      <button className="user-chip" onClick={logout}><Avatar person={currentUser} /><div><strong>{currentUser.fullName}</strong><span>{displayStatus(currentUser.role)}</span></div><LogOut size={16} /></button>
    </aside>
    <main className="app-main">
      <header className="topbar">
        <div className="topbar-title"><button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)}><Menu size={20} /></button><div><span className="breadcrumb">Workspace / {title}</span><h1>{title}</h1></div></div>
        <div className="topbar-actions">
          <button className="search-trigger" onClick={() => setSearchOpen(true)}><Search size={17} /><span>Search everything</span><kbd>⌘ K</kbd></button>
          <button className="icon-button notification-button" onClick={async () => { setNotificationOpen(!notificationOpen); if (unread) await action({ action: 'readNotifications' }, false) }}><Bell size={19} />{unread > 0 && <i>{unread}</i>}</button>
          {canManage && <button className="primary-button" onClick={() => setModal('task')}><Plus size={17} />New task</button>}
        </div>
        {notificationOpen && <NotificationPanel notifications={data.notifications} onClose={() => setNotificationOpen(false)} />}
      </header>
      <section className="view-stage">
        {view === 'dashboard' && <Dashboard data={data} user={currentUser} setView={setView} action={action} />}
        {view === 'tasks' && <TasksView data={data} user={currentUser} action={action} onCreate={() => setModal('task')} />}
        {view === 'projects' && <ProjectsView data={data} canManage={canManage} onCreate={() => setModal('project')} />}
        {view === 'employees' && <EmployeesView data={data} user={currentUser} onCreate={() => setModal('employee')} />}
        {view === 'attendance' && <AttendanceView data={data} user={currentUser} action={action} onLeave={() => setModal('leave')} />}
        {view === 'chat' && <ChatView data={data} user={currentUser} action={action} />}
        {view === 'calendar' && <CalendarView data={data} onCreate={() => setModal('event')} />}
        {view === 'documents' && <DocumentsView data={data} onUploaded={() => loadWorkspace(true)} />}
        {view === 'reports' && <ReportsView data={data} />}
        {view === 'assistant' && <AssistantView />}
      </section>
    </main>
    {searchOpen && <SearchOverlay onClose={() => { setSearchOpen(false); setSearchResults(null) }} onSearch={search} results={searchResults} setView={setView} />}
    {modal === 'task' && <TaskModal data={data} action={action} onClose={() => setModal(null)} />}
    {modal === 'project' && <ProjectModal action={action} onClose={() => setModal(null)} />}
    {modal === 'employee' && <EmployeeModal action={action} onClose={() => setModal(null)} />}
    {modal === 'leave' && <LeaveModal action={action} onClose={() => setModal(null)} />}
    {modal === 'event' && <EventModal data={data} action={action} onClose={() => setModal(null)} />}
  </div>
}

function NotificationPanel({ notifications, onClose }: { notifications: WorkspaceData['notifications']; onClose: () => void }) {
  return <div className="notification-panel"><div className="popover-head"><div><span className="eyebrow">Inbox</span><h3>Notifications</h3></div><button className="icon-button" onClick={onClose}><X size={16} /></button></div>{notifications.length ? notifications.slice(0, 8).map((item) => <div className="notification-item" key={item.id}><span className={`notice-dot ${item.kind}`} /><div><strong>{item.title}</strong><p>{item.body}</p><small>{relative(item.createdAt)}</small></div></div>) : <Empty compact title="You’re all caught up" text="New assignments and approvals appear here." />}</div>
}

function Dashboard({ data, user, setView, action }: { data: WorkspaceData; user: Profile; setView: (view: ViewKey) => void; action: (payload: Record<string, unknown>) => Promise<any> }) {
  const today = new Date().toISOString().slice(0, 10)
  const myTasks = data.tasks.filter((task) => task.assigneeId === user.id)
  const dueSoon = myTasks.filter((task) => task.status !== 'done' && task.dueDate).slice(0, 4)
  const completed = data.tasks.filter((task) => task.status === 'done').length
  const openAttendance = data.attendance.find((row) => row.profileId === user.id && row.workDate === today && !row.punchOut)
  const total = data.tasks.length || 1
  return <div className="dashboard-view">
    <div className="hero-strip"><div><span className="eyebrow light">Monday, 27 July</span><h2>Good morning, {user.fullName.split(' ')[0]}.</h2><p>{myTasks.filter((task) => task.status !== 'done').length} tasks need your attention. Keep the important work moving.</p></div><button className={`attendance-quick ${openAttendance ? 'active' : ''}`} onClick={() => action({ action: 'attendance' })}><span><Timer size={20} /></span><div><small>{openAttendance ? 'Workday in progress' : 'Ready when you are'}</small><strong>{openAttendance ? `Punched in at ${formatTime(openAttendance.punchIn)}` : 'Punch in for today'}</strong></div><ChevronRight size={18} /></button></div>
    <div className="metric-grid">
      <Metric label="Active projects" value={String(data.projects.filter((project) => project.status === 'active').length)} delta="Across the studio" icon={CircleGauge} />
      <Metric label="Tasks completed" value={`${Math.round((completed / total) * 100)}%`} delta={`${completed} of ${data.tasks.length} complete`} icon={Check} />
      <Metric label="Team online" value={String(data.team.filter((person) => Date.now() - new Date(person.lastSeenAt).getTime() < 86400000).length)} delta={`${data.team.length} total members`} icon={Users} />
      <Metric label="Delivery health" value="On track" delta="3 milestones this week" icon={ActivityIcon} accent />
    </div>
    <div className="dashboard-grid">
      <section className="panel focus-panel"><PanelHead eyebrow="My work" title="Priority queue" action="View board" onAction={() => setView('tasks')} />
        <div className="focus-list">{dueSoon.length ? dueSoon.map((task) => <TaskRow key={task.id} task={task} data={data} action={action} />) : <Empty compact title="Your queue is clear" text="Assigned work appears here." />}</div>
      </section>
      <section className="panel momentum-panel"><PanelHead eyebrow="Portfolio" title="Project momentum" action="All projects" onAction={() => setView('projects')} />
        <div className="project-bars">{data.projects.slice(0, 4).map((project) => <div key={project.id}><div><span className="project-dot" style={{ background: project.color }} /><strong>{project.name}</strong><small>{project.progress}%</small></div><p>{project.client}</p><div className="progress-track"><span style={{ width: `${project.progress}%`, background: project.color }} /></div></div>)}</div>
      </section>
      <section className="panel activity-panel"><PanelHead eyebrow="Live" title="Workspace activity" />
        <div className="timeline">{data.activity.slice(0, 7).map((item) => <div key={item.id}><Avatar small person={data.team.find((person) => person.id === item.actorId)} /><p>{item.detail}<small>{relative(item.createdAt)} ago</small></p></div>)}</div>
      </section>
      <section className="panel schedule-panel"><PanelHead eyebrow="Up next" title="Today & upcoming" action="Calendar" onAction={() => setView('calendar')} />
        <div className="schedule-list">{data.events.slice(0, 4).map((event) => <div key={event.id}><div className="date-tile"><strong>{new Date(event.startAt).getDate()}</strong><span>{new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(event.startAt))}</span></div><div><strong>{event.title}</strong><p>{formatTime(event.startAt)} · {event.description}</p></div></div>)}</div>
      </section>
    </div>
  </div>
}

function Metric({ label, value, delta, icon: Icon, accent = false }: { label: string; value: string; delta: string; icon: typeof Users; accent?: boolean }) {
  return <div className={`metric-card ${accent ? 'metric-accent' : ''}`}><div className="metric-icon"><Icon size={19} /></div><span>{label}</span><strong>{value}</strong><small>{delta}</small></div>
}
function PanelHead({ eyebrow, title, action, onAction }: { eyebrow: string; title: string; action?: string; onAction?: () => void }) {
  return <div className="panel-head"><div><span className="eyebrow">{eyebrow}</span><h3>{title}</h3></div>{action && <button onClick={onAction}>{action}<ChevronRight size={15} /></button>}</div>
}
function TaskRow({ task, data, action }: { task: Task; data: WorkspaceData; action: (payload: Record<string, unknown>) => Promise<any> }) {
  const project = data.projects.find((item) => item.id === task.projectId)
  return <div className="task-row"><button className={`task-check ${task.status === 'done' ? 'checked' : ''}`} onClick={() => action({ action: 'updateTask', id: task.id, status: task.status === 'done' ? 'todo' : 'done' })}>{task.status === 'done' && <Check size={13} />}</button><div><strong>{task.title}</strong><span><i className={`priority-dot ${task.priority}`} />{project?.name || 'Internal'} · Due {formatDate(task.dueDate)}</span></div><Avatar small person={data.team.find((person) => person.id === task.assigneeId)} /></div>
}

function TasksView({ data, user, action, onCreate }: { data: WorkspaceData; user: Profile; action: (payload: Record<string, unknown>) => Promise<any>; onCreate: () => void }) {
  const [selected, setSelected] = useState<Task | null>(null)
  const [filter, setFilter] = useState('all')
  const tasks = filter === 'mine' ? data.tasks.filter((task) => task.assigneeId === user.id) : data.tasks
  return <>
    <div className="view-toolbar"><div className="segmented"><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All tasks</button><button className={filter === 'mine' ? 'active' : ''} onClick={() => setFilter('mine')}>My tasks</button></div>{user.role !== 'employee' && <button className="secondary-button" onClick={onCreate}><Plus size={16} />Create task</button>}</div>
    <div className="kanban-board">{statuses.map((column) => <section className="kanban-column" key={column.key}><div className="kanban-head"><div><span style={{ background: column.color }} /><strong>{column.label}</strong><i>{tasks.filter((task) => task.status === column.key).length}</i></div><MoreHorizontal size={17} /></div><div className="kanban-stack">{tasks.filter((task) => task.status === column.key).map((task) => <button className="task-card" key={task.id} onClick={() => setSelected(task)}><div className="task-card-top"><span className={`priority-label ${task.priority}`}>{task.priority}</span><MoreHorizontal size={15} /></div><strong>{task.title}</strong><p>{task.description || 'No description added.'}</p><div className="label-row">{task.labels?.slice(0, 2).map((label) => <span key={label}>{label}</span>)}</div><div className="task-card-bottom"><span><Clock3 size={13} />{formatDate(task.dueDate)}</span><Avatar small person={data.team.find((person) => person.id === task.assigneeId)} /></div></button>)}</div></section>)}</div>
    {selected && <TaskDetail task={data.tasks.find((task) => task.id === selected.id) || selected} data={data} action={action} onClose={() => setSelected(null)} canManage={user.role !== 'employee'} />}
  </>
}

function TaskDetail({ task, data, action, onClose, canManage }: { task: Task; data: WorkspaceData; action: (payload: Record<string, unknown>) => Promise<any>; onClose: () => void; canManage: boolean }) {
  const project = data.projects.find((item) => item.id === task.projectId)
  async function comment(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); await action({ action: 'comment', taskId: task.id, body: form.get('body') }); event.currentTarget.reset() }
  return <Modal title={task.title} onClose={onClose} wide><div className="task-detail-grid"><div className="task-detail-main"><div className="detail-meta"><span className={`priority-label ${task.priority}`}>{task.priority} priority</span><span>{project?.name || 'Internal'}</span></div><h4>Description</h4><p className="detail-description">{task.description || 'No description has been added yet.'}</p><h4>Comments <small>{data.comments.filter((item) => item.taskId === task.id).length}</small></h4><div className="comment-list">{data.comments.filter((item) => item.taskId === task.id).map((item) => <div key={item.id}><Avatar small person={data.team.find((person) => person.id === item.authorId)} /><p><strong>{data.team.find((person) => person.id === item.authorId)?.fullName || 'Team member'}<small>{relative(item.createdAt)}</small></strong>{item.body}</p></div>)}</div><form className="comment-form" onSubmit={comment}><input name="body" placeholder="Write a comment…" required /><button><Send size={16} /></button></form></div><aside className="task-detail-side"><label>Status<select value={task.status} onChange={(event) => action({ action: 'updateTask', id: task.id, status: event.target.value })}>{statuses.map((status) => <option key={status.key} value={status.key}>{status.label}</option>)}</select></label>{canManage ? <label>Assignee<select value={task.assigneeId || ''} onChange={(event) => action({ action: 'updateTask', id: task.id, assigneeId: event.target.value || null })}><option value="">Unassigned</option>{data.team.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}</select></label> : <div><span>Assignee</span><strong>{data.team.find((person) => person.id === task.assigneeId)?.fullName || 'Unassigned'}</strong></div>}<div><span>Due date</span><strong>{formatDate(task.dueDate)}</strong></div><div><span>Created by</span><strong>{data.team.find((person) => person.id === task.reporterId)?.fullName || 'GrowthNestt'}</strong></div></aside></div></Modal>
}

function ProjectsView({ data, canManage, onCreate }: { data: WorkspaceData; canManage: boolean; onCreate: () => void }) {
  return <div><div className="view-toolbar"><div><span className="eyebrow">Client delivery</span><p className="toolbar-copy">Track every account from planning through completion.</p></div>{canManage && <button className="secondary-button" onClick={onCreate}><Plus size={16} />New project</button>}</div><div className="project-grid">{data.projects.map((project) => { const projectTasks = data.tasks.filter((task) => task.projectId === project.id); return <article className="project-card" key={project.id}><div className="project-card-accent" style={{ background: project.color }} /><div className="project-card-head"><div><span>{project.client}</span><h3>{project.name}</h3></div><span className={`status-pill ${project.status}`}>{displayStatus(project.status)}</span></div><p>{project.description}</p><div className="project-stat-row"><div><strong>{projectTasks.length}</strong><span>Tasks</span></div><div><strong>{projectTasks.filter((task) => task.status === 'done').length}</strong><span>Done</span></div><div><strong>{formatDate(project.dueDate).split(',')[0]}</strong><span>Deadline</span></div></div><div className="project-progress"><div><span>Overall progress</span><strong>{project.progress}%</strong></div><div className="progress-track"><span style={{ width: `${project.progress}%`, background: project.color }} /></div></div><div className="project-footer"><div className="avatar-stack">{data.team.slice(0, 3).map((person) => <Avatar key={person.id} small person={person} />)}</div><button>Open project <ChevronRight size={15} /></button></div></article> })}</div></div>
}

function EmployeesView({ data, user, onCreate }: { data: WorkspaceData; user: Profile; onCreate: () => void }) {
  const performance = (person: Profile) => { const owned = data.tasks.filter((task) => task.assigneeId === person.id); return owned.length ? Math.round((owned.filter((task) => task.status === 'done').length / owned.length) * 100) : 0 }
  return <div><div className="people-hero"><div><span className="eyebrow light">People operations</span><h2>{data.team.length} people building GrowthNestt.</h2><p>Clear ownership, visible contribution, stronger teams.</p></div>{user.role === 'super_admin' && <button className="gold-button" onClick={onCreate}><UserPlus size={17} />Create employee account</button>}</div><div className="people-table panel"><div className="table-head"><span>Team member</span><span>Department</span><span>Role</span><span>Performance</span><span>Status</span></div>{data.team.map((person) => <div className="people-row" key={person.id}><div className="person-cell"><Avatar person={person} /><div><strong>{person.fullName}</strong><span>{person.email}</span></div></div><div><strong>{person.department}</strong><span>{person.title}</span></div><div><span className="role-pill">{displayStatus(person.role)}</span></div><div className="performance-cell"><div className="progress-track"><span style={{ width: `${performance(person)}%` }} /></div><strong>{performance(person)}%</strong></div><div><span className="online-dot" />Active</div></div>)}</div></div>
}

function AttendanceView({ data, user, action, onLeave }: { data: WorkspaceData; user: Profile; action: (payload: Record<string, unknown>) => Promise<any>; onLeave: () => void }) {
  const today = new Date().toISOString().slice(0, 10)
  const open = data.attendance.find((row) => row.profileId === user.id && row.workDate === today && !row.punchOut)
  return <div className="attendance-layout"><section className="attendance-clock-card"><span className="eyebrow light">Today’s attendance</span><div className="live-clock"><Clock /></div><p>{open ? `Working since ${formatTime(open.punchIn)}` : 'You have not punched in yet.'}</p><button className="gold-button large" onClick={() => action({ action: 'attendance' })}>{open ? <><Timer size={18} />Punch out</> : <><Zap size={18} />Punch in</>}</button><small>Your time updates instantly across the workspace.</small></section><section className="panel attendance-history"><PanelHead eyebrow="Time log" title="Recent attendance" /><div className="attendance-table"><div className="table-head"><span>Date</span><span>Punch in</span><span>Punch out</span><span>Hours</span><span>Status</span></div>{data.attendance.slice(0, 10).map((row) => <div key={row.id}><span>{formatDate(row.punchIn)}</span><strong>{formatTime(row.punchIn)}</strong><strong>{formatTime(row.punchOut)}</strong><span>{Math.floor(row.workMinutes / 60)}h {row.workMinutes % 60}m</span><span className={`status-pill ${row.punchOut ? 'completed' : 'active'}`}>{row.punchOut ? 'Complete' : 'Working'}</span></div>)}</div></section><section className="panel leave-panel"><PanelHead eyebrow="Time away" title="Leave requests" action="Request leave" onAction={onLeave} /><div className="leave-list">{data.leaves.length ? data.leaves.slice(0, 6).map((leave) => <div key={leave.id}><span className="leave-icon"><CalendarDays size={17} /></span><div><strong>{leave.type}</strong><p>{leave.startDate} — {leave.endDate}</p></div><span className={`status-pill ${leave.status}`}>{displayStatus(leave.status)}</span>{user.role !== 'employee' && leave.status === 'pending' && <div className="leave-actions"><button onClick={() => action({ action: 'reviewLeave', id: leave.id, status: 'approved' })}><Check size={14} /></button><button onClick={() => action({ action: 'reviewLeave', id: leave.id, status: 'declined' })}><X size={14} /></button></div>}</div>) : <Empty compact title="No leave requests" text="Planned time away appears here." />}</div></section></div>
}
function Clock() { const [now, setNow] = useState(new Date()); useEffect(() => { const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer) }, []); return <>{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}<span>{now.toLocaleTimeString('en-IN', { second: '2-digit' })}</span></> }

function ChatView({ data, user, action }: { data: WorkspaceData; user: Profile; action: (payload: Record<string, unknown>) => Promise<any> }) {
  const [channelId, setChannelId] = useState(data.channels[0]?.id || '')
  const messages = data.messages.filter((message) => message.channelId === channelId)
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); await action({ action: 'sendMessage', channelId, body: form.get('body') }); event.currentTarget.reset() }
  return <div className="chat-shell"><aside className="channel-sidebar"><div><span className="eyebrow">Conversations</span><h3>Team chat</h3></div><span className="channel-label">Channels</span>{data.channels.map((channel) => <button className={channel.id === channelId ? 'active' : ''} key={channel.id} onClick={() => setChannelId(channel.id)}><span>#</span><div><strong>{channel.name}</strong><small>{channel.description}</small></div></button>)}<div className="online-team"><span className="channel-label">Online now</span>{data.team.slice(0, 5).map((person) => <div key={person.id}><Avatar small person={person} /><strong>{person.fullName}</strong><span /></div>)}</div></aside><section className="chat-main"><header><div><h3># {data.channels.find((channel) => channel.id === channelId)?.name}</h3><p>{data.channels.find((channel) => channel.id === channelId)?.description}</p></div><div className="avatar-stack">{data.team.slice(0, 4).map((person) => <Avatar small person={person} />)}</div></header><div className="message-list">{messages.map((message, index) => { const author = data.team.find((person) => person.id === message.authorId); const grouped = index > 0 && messages[index - 1].authorId === message.authorId; return <div className={`message ${grouped ? 'grouped' : ''} ${message.authorId === user.id ? 'mine' : ''}`} key={message.id}>{!grouped && <Avatar person={author} />}<div>{!grouped && <strong>{author?.fullName || 'Team member'}<span>{formatTime(message.createdAt)}</span></strong>}<p>{message.body}</p></div></div> })}</div><form className="chat-composer" onSubmit={submit}><button type="button"><Paperclip size={18} /></button><input name="body" placeholder={`Message #${data.channels.find((channel) => channel.id === channelId)?.name || 'channel'}`} required /><button className="send-button"><Send size={17} /></button></form></section></div>
}

function CalendarView({ data, onCreate }: { data: WorkspaceData; onCreate: () => void }) {
  const days = Array.from({ length: 35 }, (_, index) => index - 2)
  return <div><div className="view-toolbar"><div><span className="eyebrow">July 2026</span><p className="toolbar-copy">Campaign milestones, meetings and deadlines.</p></div><button className="secondary-button" onClick={onCreate}><Plus size={16} />New event</button></div><div className="calendar-shell"><div className="calendar-weekdays">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-grid">{days.map((day, index) => <div className={`${day < 1 || day > 31 ? 'outside' : ''} ${day === 27 ? 'today' : ''}`} key={index}><span>{day < 1 ? 30 + day : day > 31 ? day - 31 : day}</span>{day >= 1 && day <= 31 && data.events.filter((event) => new Date(event.startAt).getDate() === day).map((event) => <button key={event.id} style={{ borderLeftColor: event.color }}><strong>{formatTime(event.startAt)}</strong>{event.title}</button>)}</div>)}</div></div></div>
}

function DocumentsView({ data, onUploaded }: { data: WorkspaceData; onUploaded: () => Promise<void> }) {
  const [uploading, setUploading] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  async function upload(file?: File) { if (!file) return; setUploading(true); const form = new FormData(); form.set('file', file); const response = await fetch('/api/documents', { method: 'POST', body: form }); if (response.ok) await onUploaded(); setUploading(false) }
  return <div><div className="document-drop" onClick={() => input.current?.click()}><input ref={input} type="file" hidden onChange={(event) => upload(event.target.files?.[0])} /><span><Upload size={23} /></span><div><h3>{uploading ? 'Uploading securely…' : 'Upload a document'}</h3><p>Campaign files, briefs, reports and shared resources · 20 MB max</p></div><button className="secondary-button">Choose file</button></div><div className="panel document-panel"><PanelHead eyebrow="Shared library" title="Company documents" /><div className="document-table"><div className="table-head"><span>Name</span><span>Project</span><span>Owner</span><span>Uploaded</span><span>Size</span><span /></div>{data.documents.map((document) => <DocumentRow key={document.id} document={document} data={data} />)}{!data.documents.length && <Empty title="Your shared library is ready" text="Upload the first brief, report or creative asset." />}</div></div></div>
}
function DocumentRow({ document, data }: { document: DocumentRecord; data: WorkspaceData }) { return <div><div className="document-name"><span><FileText size={18} /></span><strong>{document.name}</strong></div><span>{data.projects.find((project) => project.id === document.projectId)?.name || 'Company'}</span><span>{data.team.find((person) => person.id === document.uploadedBy)?.fullName || 'GrowthNestt'}</span><span>{formatDate(document.createdAt)}</span><span>{document.size > 1048576 ? `${(document.size / 1048576).toFixed(1)} MB` : `${Math.ceil(document.size / 1024)} KB`}</span><a href={document.url} target="_blank" rel="noreferrer"><Download size={16} /></a></div> }

function ReportsView({ data }: { data: WorkspaceData }) {
  const completion = Math.round((data.tasks.filter((task) => task.status === 'done').length / Math.max(1, data.tasks.length)) * 100)
  async function exportExcel() { const XLSX = await import('xlsx'); const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.tasks.map((task) => ({ Task: task.title, Status: displayStatus(task.status), Priority: task.priority, Project: data.projects.find((project) => project.id === task.projectId)?.name || 'Internal', Assignee: data.team.find((person) => person.id === task.assigneeId)?.fullName || 'Unassigned', Due: formatDate(task.dueDate) }))), 'Tasks'); XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.projects), 'Projects'); XLSX.writeFile(workbook, 'growthnestt-workspace-report.xlsx') }
  async function exportPdf() { const { jsPDF } = await import('jspdf'); const pdf = new jsPDF(); pdf.setTextColor(107, 15, 26); pdf.setFontSize(22); pdf.text('GrowthNestt Workspace', 18, 22); pdf.setTextColor(43, 43, 43); pdf.setFontSize(12); pdf.text('Company performance summary', 18, 31); pdf.setFontSize(11); pdf.text(`Projects: ${data.projects.length}`, 18, 48); pdf.text(`Tasks: ${data.tasks.length}`, 18, 57); pdf.text(`Completion rate: ${completion}%`, 18, 66); pdf.text(`Team members: ${data.team.length}`, 18, 75); let y = 94; data.projects.slice(0, 8).forEach((project) => { pdf.setFontSize(12); pdf.text(project.name, 18, y); pdf.setFontSize(9); pdf.text(`${project.client} · ${project.progress}% complete · ${displayStatus(project.status)}`, 18, y + 6); y += 17 }); pdf.save('growthnestt-workspace-report.pdf') }
  return <div><div className="report-hero"><div><span className="eyebrow light">Reports & analytics</span><h2>See the work behind the growth.</h2><p>Delivery, capacity and performance signals across the company.</p></div><div><button className="gold-button" onClick={exportPdf}><Download size={16} />Export PDF</button><button className="outline-light" onClick={exportExcel}><Download size={16} />Export Excel</button></div></div><div className="report-grid"><section className="panel report-chart"><PanelHead eyebrow="Delivery" title="Task completion" /><div className="donut-wrap"><div className="donut" style={{ '--value': `${completion * 3.6}deg` } as any}><div><strong>{completion}%</strong><span>Complete</span></div></div><div className="chart-legend">{statuses.map((status) => <div key={status.key}><span style={{ background: status.color }} /><strong>{status.label}</strong><i>{data.tasks.filter((task) => task.status === status.key).length}</i></div>)}</div></div></section><section className="panel report-chart"><PanelHead eyebrow="Portfolio" title="Project progress" /><div className="bar-chart">{data.projects.map((project) => <div key={project.id}><span>{project.name}</span><div><i style={{ height: `${Math.max(12, project.progress * 1.7)}px`, background: project.color }} /></div><strong>{project.progress}%</strong></div>)}</div></section><section className="panel performance-board"><PanelHead eyebrow="Team" title="Performance snapshot" /><div className="performance-list">{data.team.map((person) => { const owned = data.tasks.filter((task) => task.assigneeId === person.id); const score = owned.length ? Math.round((owned.filter((task) => task.status === 'done').length / owned.length) * 100) : 0; return <div key={person.id}><Avatar person={person} /><div><strong>{person.fullName}</strong><span>{person.department}</span></div><div className="progress-track"><span style={{ width: `${score}%` }} /></div><strong>{score}%</strong></div> })}</div></section><section className="panel insights-panel"><PanelHead eyebrow="Signals" title="Operational insights" /><div className="insight-list"><div><span className="insight-icon"><Zap size={18} /></span><p><strong>{data.tasks.filter((task) => task.priority === 'urgent' && task.status !== 'done').length} urgent tasks need attention</strong><span>Review owners and blockers before the next client check-in.</span></p></div><div><span className="insight-icon gold"><Clock3 size={18} /></span><p><strong>{data.leaves.filter((leave) => leave.status === 'pending').length} leave requests pending</strong><span>Resolve capacity changes early to protect delivery dates.</span></p></div><div><span className="insight-icon green"><Check size={18} /></span><p><strong>{data.projects.filter((project) => project.progress >= 70).length} projects nearing completion</strong><span>Prepare reporting and renewal conversations.</span></p></div></div></section></div></div>
}

function AssistantView() {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([{ role: 'assistant', text: 'I’m Nestt AI. Ask me to prioritize today, summarize delivery, surface blockers, or turn workspace activity into an action plan.' }])
  const [loading, setLoading] = useState(false)
  async function send(prompt: string) { if (!prompt.trim() || loading) return; setMessages((current) => [...current, { role: 'user', text: prompt }]); setLoading(true); const response = await fetch('/api/assistant', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt }) }); const result = await response.json(); setMessages((current) => [...current, { role: 'assistant', text: result.response || result.error || 'I could not complete that request.' }]); setLoading(false) }
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); const prompt = String(form.get('prompt')); event.currentTarget.reset(); await send(prompt) }
  return <div className="assistant-shell"><aside className="assistant-context"><div className="ai-orb"><Sparkles size={28} /></div><span className="eyebrow light">GrowthNestt intelligence</span><h2>Nestt AI</h2><p>Your operations copilot understands current projects, tasks and workspace activity.</p><div className="prompt-list"><span>Try asking</span>{['What should I prioritize today?', 'Summarize project delivery risks', 'Draft a weekly leadership update', 'Which tasks are blocked or overdue?'].map((prompt) => <button key={prompt} onClick={() => send(prompt)}>{prompt}<ChevronRight size={14} /></button>)}</div></aside><section className="assistant-chat"><div className="assistant-messages">{messages.map((message, index) => <div className={`ai-message ${message.role}`} key={index}>{message.role === 'assistant' && <span><Sparkles size={17} /></span>}<p>{message.text}</p></div>)}{loading && <div className="ai-message assistant"><span><Sparkles size={17} /></span><p className="typing"><i /><i /><i /></p></div>}</div><form className="assistant-composer" onSubmit={submit}><div><Sparkles size={17} /><input name="prompt" placeholder="Ask Nestt AI about your workspace…" autoComplete="off" required /></div><button><Send size={17} />Ask Nestt AI</button></form><small className="ai-disclaimer">Nestt AI uses live workspace context. Review important decisions before acting.</small></section></div>
}

function SearchOverlay({ onClose, onSearch, results, setView }: { onClose: () => void; onSearch: (term: string) => void; results: any; setView: (view: ViewKey) => void }) {
  return <div className="search-backdrop" onMouseDown={onClose}><div className="global-search" onMouseDown={(event) => event.stopPropagation()}><div className="global-search-input"><Search size={20} /><input autoFocus placeholder="Search people, projects and tasks…" onChange={(event) => onSearch(event.target.value)} /><kbd>ESC</kbd></div>{results ? <div className="search-results">{results.tasks?.length > 0 && <SearchGroup title="Tasks" items={results.tasks} onChoose={() => { setView('tasks'); onClose() }} />}{results.projects?.length > 0 && <SearchGroup title="Projects" items={results.projects} onChoose={() => { setView('projects'); onClose() }} />}{results.people?.length > 0 && <SearchGroup title="People" items={results.people.map((person: Profile) => ({ ...person, title: person.fullName, description: person.title }))} onChoose={() => { setView('employees'); onClose() }} />}{!results.tasks?.length && !results.projects?.length && !results.people?.length && <Empty title="No matching work found" text="Try a project, client, task or teammate name." />}</div> : <div className="search-hint"><span><Zap size={18} /></span><p><strong>Find anything instantly</strong>Search across every authorized workspace record.</p></div>}</div></div>
}
function SearchGroup({ title, items, onChoose }: { title: string; items: any[]; onChoose: () => void }) { return <div className="search-group"><span>{title}</span>{items.slice(0, 5).map((item) => <button key={item.id} onClick={onChoose}><div><strong>{item.title || item.name}</strong><p>{item.description || item.client || displayStatus(item.status || '')}</p></div><ChevronRight size={15} /></button>)}</div> }

function FormModal({ title, children, onSubmit, onClose, submitLabel }: { title: string; children: ReactNode; onSubmit: (form: FormData) => Promise<void>; onClose: () => void; submitLabel: string }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setBusy(true); setError(''); try { await onSubmit(new FormData(event.currentTarget)); onClose() } catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to save') } setBusy(false) }
  return <Modal title={title} onClose={onClose}><form className="modal-form" onSubmit={submit}>{children}{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button></div></form></Modal>
}
function TaskModal({ data, action, onClose }: { data: WorkspaceData; action: (payload: Record<string, unknown>) => Promise<any>; onClose: () => void }) { return <FormModal title="Create a new task" submitLabel="Create task" onClose={onClose} onSubmit={async (form) => { await action({ action: 'createTask', title: form.get('title'), description: form.get('description'), projectId: form.get('projectId') || null, assigneeId: form.get('assigneeId') || null, priority: form.get('priority'), status: form.get('status'), dueDate: form.get('dueDate') || null, labels: String(form.get('labels') || '').split(',').map((item) => item.trim()).filter(Boolean) }) }}><label>Task title<input name="title" placeholder="What needs to get done?" required /></label><label>Description<textarea name="description" placeholder="Add the context your teammate needs." rows={3} /></label><div className="form-grid"><label>Project<select name="projectId"><option value="">Internal</option>{data.projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label><label>Assignee<select name="assigneeId"><option value="">Unassigned</option>{data.team.map((person) => <option value={person.id} key={person.id}>{person.fullName}</option>)}</select></label><label>Priority<select name="priority" defaultValue="medium"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label><label>Status<select name="status" defaultValue="todo">{statuses.map((status) => <option value={status.key} key={status.key}>{status.label}</option>)}</select></label><label>Due date<input type="date" name="dueDate" /></label><label>Labels<input name="labels" placeholder="Content, Client" /></label></div></FormModal> }
function ProjectModal({ action, onClose }: { action: (payload: Record<string, unknown>) => Promise<any>; onClose: () => void }) { return <FormModal title="Create a project" submitLabel="Create project" onClose={onClose} onSubmit={async (form) => { await action({ action: 'createProject', name: form.get('name'), client: form.get('client'), description: form.get('description'), status: form.get('status'), dueDate: form.get('dueDate'), budget: form.get('budget'), color: form.get('color') }) }}><div className="form-grid"><label>Project name<input name="name" required /></label><label>Client<input name="client" required /></label></div><label>Description<textarea name="description" rows={3} /></label><div className="form-grid"><label>Status<select name="status"><option value="planning">Planning</option><option value="active">Active</option><option value="on_hold">On hold</option></select></label><label>Deadline<input type="date" name="dueDate" /></label><label>Budget (INR)<input type="number" name="budget" min="0" /></label><label>Project color<input type="color" name="color" defaultValue="#6B0F1A" /></label></div></FormModal> }
function EmployeeModal({ action, onClose }: { action: (payload: Record<string, unknown>) => Promise<any>; onClose: () => void }) { return <FormModal title="Create employee account" submitLabel="Create account" onClose={onClose} onSubmit={async (form) => { await action({ action: 'createEmployee', fullName: form.get('fullName'), email: form.get('email'), password: form.get('password'), role: form.get('role'), title: form.get('title'), department: form.get('department'), phone: form.get('phone') }) }}><div className="form-grid"><label>Full name<input name="fullName" required /></label><label>Work email<input type="email" name="email" required /></label><label>Job title<input name="title" required /></label><label>Department<input name="department" required /></label><label>Role<select name="role"><option value="employee">Employee</option><option value="manager">Manager</option></select></label><label>Phone<input name="phone" /></label></div><label>Temporary password<input type="password" name="password" minLength={10} required /><small>Share this securely. The employee can sign in immediately.</small></label></FormModal> }
function LeaveModal({ action, onClose }: { action: (payload: Record<string, unknown>) => Promise<any>; onClose: () => void }) { return <FormModal title="Request time away" submitLabel="Submit request" onClose={onClose} onSubmit={async (form) => { await action({ action: 'requestLeave', type: form.get('type'), startDate: form.get('startDate'), endDate: form.get('endDate'), reason: form.get('reason') }) }}><label>Leave type<select name="type"><option>Annual leave</option><option>Sick leave</option><option>Personal leave</option><option>Work from home</option></select></label><div className="form-grid"><label>Start date<input type="date" name="startDate" required /></label><label>End date<input type="date" name="endDate" required /></label></div><label>Reason<textarea name="reason" rows={4} required /></label></FormModal> }
function EventModal({ data, action, onClose }: { data: WorkspaceData; action: (payload: Record<string, unknown>) => Promise<any>; onClose: () => void }) { return <FormModal title="Schedule an event" submitLabel="Add to calendar" onClose={onClose} onSubmit={async (form) => { await action({ action: 'createEvent', title: form.get('title'), description: form.get('description'), startAt: form.get('startAt'), endAt: form.get('endAt'), projectId: form.get('projectId') || null, color: form.get('color') }) }}><label>Event title<input name="title" required /></label><label>Description<textarea name="description" rows={3} /></label><div className="form-grid"><label>Starts<input type="datetime-local" name="startAt" required /></label><label>Ends<input type="datetime-local" name="endAt" required /></label><label>Project<select name="projectId"><option value="">Company</option>{data.projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label><label>Color<input type="color" name="color" defaultValue="#C8A15A" /></label></div></FormModal> }

function Empty({ title, text, compact = false }: { title: string; text: string; compact?: boolean }) { return <div className={`empty-state ${compact ? 'compact' : ''}`}><span><FolderKanban size={compact ? 18 : 24} /></span><strong>{title}</strong><p>{text}</p></div> }
