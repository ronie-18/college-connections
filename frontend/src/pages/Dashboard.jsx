/* oxlint-disable react/only-export-components -- shared dashboard presentation helpers */
import {
  ArrowUpRight, BriefcaseBusiness, Check, CircleHelp, Clock3,
  Megaphone, Network, ShieldCheck, UserCheck, UsersRound, X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getErrorMessage } from '../api'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user } = useAuth()
  if (!user?.role) return null
  if (user.role === 'ADMIN') return <AdminDashboard />
  if (user.role === 'ALUMNI') return <MemberDashboard alumni />
  return <MemberDashboard />
}

function MemberDashboard({ alumni = false }) {
  const { user } = useAuth()
  const [data, setData] = useState({ jobs: [], queries: [], connections: [], notifications: [] })

  useEffect(() => {
    Promise.all([
      api.get(alumni ? '/jobs/mine' : '/jobs'),
      api.get('/forum'),
      api.get('/connections'),
      api.get('/notifications'),
    ]).then(([jobs, queries, connections, notifications]) => setData({
      jobs: jobs.data.jobs,
      queries: queries.data.queries,
      connections: connections.data.connections,
      notifications: notifications.data.notifications,
    })).catch(() => {})
  }, [alumni])

  const firstName = user.name?.split(' ')[0]
  const accepted = data.connections.filter((item) => item.status === 'ACCEPTED').length
  const pending = alumni
    ? data.connections.filter((item) => item.status === 'PENDING').length
    : data.jobs.filter((item) => item.applied).length

  return (
    <div className="space-y-7">
      <PageHeading
        eyebrow={alumni ? 'Alumni workspace' : 'Student workspace'}
        title={`Good to see you, ${firstName}.`}
        text={alumni ? 'Share opportunities and guide the next generation.' : 'Keep moving toward your next career milestone.'}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={BriefcaseBusiness} label={alumni ? 'Your job posts' : 'Open opportunities'} value={data.jobs.length} tone="indigo" />
        <Stat icon={alumni ? Clock3 : Check} label={alumni ? 'Pending requests' : 'Applications'} value={pending} tone="amber" />
        <Stat icon={Network} label="Connections" value={accepted} tone="emerald" />
        <Stat icon={CircleHelp} label={alumni ? 'Queries to explore' : 'Forum discussions'} value={data.queries.length} tone="violet" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_.8fr]">
        <section className="card">
          <div className="card-header">
            <div><h2 className="section-title">{alumni ? 'Your recent job posts' : 'Latest opportunities'}</h2><p className="section-subtitle">Fresh activity from your network</p></div>
            <Link className="text-link" to="/jobs">View all <ArrowUpRight size={16} /></Link>
          </div>
          <div className="divide-y divide-slate-100">
            {data.jobs.slice(0, 4).map((job) => (
              <div key={job.id} className="flex items-center gap-4 py-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-50 font-display font-bold text-indigo-700">{job.company?.charAt(0)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{job.title}</p>
                  <p className="truncate text-sm text-slate-500">{job.company} · {job.location}</p>
                </div>
                {alumni && <span className={`badge ${statusClass(job.status)}`}>{job.status}</span>}
              </div>
            ))}
            {!data.jobs.length && <Empty text={alumni ? 'You have not posted an opportunity yet.' : 'No approved opportunities yet.'} />}
          </div>
        </section>
        <section className="card">
          <div className="card-header"><div><h2 className="section-title">Recent notifications</h2><p className="section-subtitle">Updates that need your attention</p></div></div>
          <div className="space-y-3">
            {data.notifications.slice(0, 5).map((item) => (
              <div key={item.id} className="flex gap-3 rounded-xl bg-slate-50 p-3">
                <span className={`mt-1 size-2 shrink-0 rounded-full ${item.isRead ? 'bg-slate-300' : 'bg-indigo-500'}`} />
                <div><p className="text-sm font-medium text-slate-800">{item.message}</p><p className="mt-1 text-xs text-slate-500">{formatDate(item.createdAt)}</p></div>
              </div>
            ))}
            {!data.notifications.length && <Empty text="You're all caught up." />}
          </div>
        </section>
      </div>
    </div>
  )
}

function AdminDashboard() {
  const [data, setData] = useState({ stats: {}, pendingAlumni: [], pendingJobs: [], reports: [] })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [announcement, setAnnouncement] = useState({ title: '', body: '' })
  const [notice, setNotice] = useState('')

  const load = () => {
    setLoading(true)
    api.get('/admin/dashboard')
      .then(({ data: next }) => setData({
        stats: next.stats || {},
        pendingAlumni: next.pendingAlumni || [],
        pendingJobs: next.pendingJobs || [],
        reports: next.reports || [],
      }))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const decide = async (kind, id, status) => {
    try {
      await api.patch(`/admin/${kind}/${id}`, { status })
      load()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const moderate = async (id, action) => {
    try {
      await api.patch(`/admin/reports/${id}`, { action })
      load()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const broadcast = async (event) => {
    event.preventDefault()
    setError('')
    try {
      await api.post('/admin/announcements', announcement)
      setAnnouncement({ title: '', body: '' })
      setNotice('Announcement sent to all students.')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-7">
      <PageHeading eyebrow="Placement control center" title="Campus overview" text="Review community activity and keep every opportunity trusted." />
      {error && <p className="alert-error">{error}</p>}
      {loading && <div className="flex justify-center py-6"><span className="loader" /></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={UsersRound} label="Total students" value={data.stats.totalStudents || 0} tone="indigo" />
        <Stat icon={UserCheck} label="Verified alumni" value={data.stats.totalAlumni || 0} tone="emerald" />
        <Stat icon={BriefcaseBusiness} label="Active jobs" value={data.stats.activeJobs || 0} tone="violet" />
        <Stat icon={ShieldCheck} label="Placement activity" value={`${data.stats.placementRate || 0}%`} tone="amber" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <ReviewCard title="Alumni approvals" subtitle={`${data.pendingAlumni.length} awaiting review`}>
          {data.pendingAlumni.map((person) => (
            <ReviewRow key={person.id} title={person.name} detail={`${person.email} · ${person.company || 'Company not provided'}`}>
              <DecisionButtons onApprove={() => decide('alumni', person.id, 'APPROVED')} onReject={() => decide('alumni', person.id, 'REJECTED')} />
            </ReviewRow>
          ))}
          {!data.pendingAlumni.length && <Empty text="No alumni approvals pending." />}
        </ReviewCard>
        <ReviewCard title="Job approvals" subtitle={`${data.pendingJobs.length} awaiting review`}>
          {data.pendingJobs.map((job) => (
            <ReviewRow key={job.id} title={job.title} detail={`${job.company} · posted by ${job.postedBy}`}>
              <DecisionButtons onApprove={() => decide('jobs', job.id, 'APPROVED')} onReject={() => decide('jobs', job.id, 'REJECTED')} />
            </ReviewRow>
          ))}
          {!data.pendingJobs.length && <Empty text="No job approvals pending." />}
        </ReviewCard>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_.8fr]">
        <ReviewCard title="Moderation reports" subtitle={`${data.reports.length} open reports`}>
          {data.reports.map((report) => (
            <ReviewRow key={report.id} title={report.queryTitle || 'Removed query'} detail={`${report.reason} · by ${report.reportedBy}`}>
              <div className="flex gap-2">
                <button className="btn-danger-sm" onClick={() => moderate(report.id, 'HIDE_QUERY')}>Hide query</button>
                <button className="btn-secondary-sm" onClick={() => moderate(report.id, 'DISMISS')}>Dismiss</button>
              </div>
            </ReviewRow>
          ))}
          {!data.reports.length && <Empty text="No reports need review." />}
        </ReviewCard>
        <section id="announcements" className="card scroll-mt-8">
          <div className="mb-5 flex items-center gap-3"><span className="icon-tile bg-indigo-50 text-indigo-700"><Megaphone /></span><div><h2 className="section-title">Broadcast announcement</h2><p className="section-subtitle">Notify every active student</p></div></div>
          <form className="space-y-4" onSubmit={broadcast}>
            <label className="block"><span className="label">Title</span><input className="input" value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} required /></label>
            <label className="block"><span className="label">Message</span><textarea className="input min-h-28 resize-y" value={announcement.body} onChange={(e) => setAnnouncement({ ...announcement, body: e.target.value })} required /></label>
            {notice && <p className="alert-success">{notice}</p>}
            <button className="btn-primary w-full">Send to students</button>
          </form>
        </section>
      </div>
    </div>
  )
}

export function PageHeading({ eyebrow, title, text, action }) {
  return <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="eyebrow">{eyebrow}</p><h1 className="page-title">{title}</h1><p className="mt-2 max-w-2xl text-slate-600">{text}</p></div>{action}</header>
}

function Stat({ icon: Icon, label, value, tone }) {
  return <div className="card flex items-center gap-4"><span className={`icon-tile tone-${tone}`}><Icon /></span><div><p className="text-sm text-slate-500">{label}</p><p className="font-display text-2xl font-bold text-slate-950">{value}</p></div></div>
}

function ReviewCard({ title, subtitle, children }) {
  return <section className="card"><div className="card-header"><div><h2 className="section-title">{title}</h2><p className="section-subtitle">{subtitle}</p></div></div><div className="divide-y divide-slate-100">{children}</div></section>
}

function ReviewRow({ title, detail, children }) {
  return <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{title}</p><p className="truncate text-sm text-slate-500">{detail}</p></div>{children}</div>
}

function DecisionButtons({ onApprove, onReject }) {
  return <div className="flex gap-2"><button className="btn-success-sm" onClick={onApprove}><Check size={16} /> Approve</button><button className="btn-danger-sm" onClick={onReject}><X size={16} /> Reject</button></div>
}

export function Empty({ text }) {
  return <div className="py-8 text-center text-sm text-slate-500">{text}</div>
}

export const formatDate = (date) => {
  if (!date) return '—'
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return '—'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(parsed)
}
export const statusClass = (status) => status === 'APPROVED' || status === 'ACCEPTED' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : status === 'REJECTED' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-amber-200 bg-amber-50 text-amber-700'
