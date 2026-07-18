import { Bell, Check, FileText, MessageSquare, Send, Upload, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api'
import { useAuth } from '../context/AuthContext'
import { Empty, PageHeading, formatDate, statusClass } from './Dashboard'

export function ConnectionsPage() {
  const { user } = useAuth()
  const [connections, setConnections] = useState([])
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [error, setError] = useState('')

  const load = () => api.get('/connections').then(({ data }) => setConnections(data.connections)).catch((err) => setError(getErrorMessage(err)))
  useEffect(load, [])

  const decide = async (id, status) => {
    try {
      await api.patch(`/connections/${id}`, { status })
      load()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const openChat = async (connection) => {
    setActive(connection)
    try {
      const { data } = await api.get(`/connections/${connection.id}/messages`)
      setMessages(data.messages)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const send = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      const { data } = await api.post(`/connections/${active.id}/messages`, { body: form.get('body') })
      setMessages((items) => [...items, data.message])
      event.currentTarget.reset()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-7">
      <PageHeading eyebrow="Private network" title="Your connections" text="Connection requests and private conversations in one place." />
      {error && <p className="alert-error">{error}</p>}
      <div className="grid min-h-[560px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[360px_1fr]">
        <div className="border-b border-slate-200 lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-100 p-4"><p className="font-semibold text-slate-900">{connections.length} connections and requests</p></div>
          <div className="divide-y divide-slate-100">
            {connections.map((item) => (
              <button key={item.id} onClick={() => item.status === 'ACCEPTED' && openChat(item)}
                className={`w-full p-4 text-left transition hover:bg-slate-50 ${active?.id === item.id ? 'bg-indigo-50' : ''}`}>
                <div className="flex items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-slate-900 font-semibold text-white">{item.peer.name.charAt(0)}</span>
                  <div className="min-w-0 flex-1"><p className="truncate font-semibold text-slate-900">{item.peer.name}</p><p className="truncate text-xs text-slate-500">{item.peer.designation || item.peer.branch || item.peer.email}</p></div>
                  <span className={`size-2 rounded-full ${item.status === 'ACCEPTED' ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                </div>
                {user.role === 'ALUMNI' && item.status === 'PENDING' && (
                  <div className="mt-3 flex gap-2 pl-14">
                    <span className="btn-success-sm" onClick={(event) => { event.stopPropagation(); decide(item.id, 'ACCEPTED') }}><Check size={15} /> Accept</span>
                    <span className="btn-danger-sm" onClick={(event) => { event.stopPropagation(); decide(item.id, 'REJECTED') }}><X size={15} /> Reject</span>
                  </div>
                )}
                {item.status !== 'ACCEPTED' && !(user.role === 'ALUMNI' && item.status === 'PENDING') && <span className={`badge ml-14 mt-2 ${statusClass(item.status)}`}>{item.status}</span>}
              </button>
            ))}
            {!connections.length && <Empty text="No connections yet." />}
          </div>
        </div>
        <div className="flex min-h-[420px] flex-col">
          {active ? (
            <>
              <div className="flex items-center gap-3 border-b border-slate-100 p-4"><span className="grid size-10 place-items-center rounded-full bg-indigo-100 font-semibold text-indigo-700">{active.peer.name.charAt(0)}</span><div><p className="font-semibold text-slate-900">{active.peer.name}</p><p className="text-xs text-emerald-600">Connected</p></div></div>
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4">
                {messages.map((message) => <div key={message.id} className={`flex ${message.senderId === user.id ? 'justify-end' : ''}`}><div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${message.senderId === user.id ? 'rounded-br-md bg-indigo-600 text-white' : 'rounded-bl-md bg-white text-slate-700 shadow-sm'}`}>{message.body}</div></div>)}
                {!messages.length && <Empty text="Start the conversation with a friendly hello." />}
              </div>
              <form className="flex gap-2 border-t border-slate-100 p-4" onSubmit={send}><input className="input flex-1" name="body" placeholder="Write a message…" required /><button className="btn-primary" aria-label="Send"><Send size={18} /></button></form>
            </>
          ) : <div className="grid flex-1 place-items-center p-8 text-center"><div><span className="mx-auto grid size-16 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><MessageSquare size={28} /></span><p className="mt-4 font-display text-xl font-bold text-slate-900">Select a connection</p><p className="mt-1 text-sm text-slate-500">Accepted connections can message privately.</p></div></div>}
        </div>
      </div>
    </div>
  )
}

export function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({
    name: user.name || '', branch: user.branch || '', graduationYear: user.graduationYear || '',
    skills: (user.skills || []).join(', '), batch: user.batch || '', company: user.company || '',
    designation: user.designation || '', linkedinUrl: user.linkedinUrl || '',
  })
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const save = async (event) => {
    event.preventDefault()
    try {
      const payload = {
        ...form,
        graduationYear: form.graduationYear || null,
        batch: form.batch || null,
        skills: form.skills.split(',').map((item) => item.trim()).filter(Boolean),
      }
      const { data } = await api.patch('/users/me', payload)
      updateUser(data.user)
      setNotice('Profile updated successfully.')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const uploadResume = async (event) => {
    const file = event.target.files[0]
    if (!file) return
    const body = new FormData()
    body.append('resume', file)
    try {
      const { data } = await api.post('/users/me/resume', body)
      updateUser({ ...user, resumeUrl: data.resumeUrl })
      setNotice('Resume uploaded successfully.')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-7">
      <PageHeading eyebrow="Your profile" title="Make a strong introduction" text="Keep your information current so the right people and opportunities can find you." />
      <form className="card max-w-3xl space-y-5" onSubmit={save}>
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5"><span className="grid size-16 place-items-center rounded-2xl bg-slate-950 font-display text-2xl font-bold text-white">{user.name.charAt(0)}</span><div><h2 className="font-display text-xl font-bold text-slate-950">{user.name}</h2><p className="text-sm text-slate-500">{user.email}</p><span className="badge mt-2 border-indigo-200 bg-indigo-50 text-indigo-700">{user.role}</span></div></div>
        <Field label="Full name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
        {user.role === 'STUDENT' ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Branch" value={form.branch} onChange={(value) => setForm({ ...form, branch: value })} /><Field label="Graduation year" type="number" value={form.graduationYear} onChange={(value) => setForm({ ...form, graduationYear: value })} /></div>
            <Field label="Skills" hint="Comma-separated" value={form.skills} onChange={(value) => setForm({ ...form, skills: value })} placeholder="React, Node.js, SQL" />
            <label className="block"><span className="label">Resume</span><span className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600 hover:border-indigo-400 hover:bg-indigo-50"><Upload className="text-indigo-600" size={20} />{user.resumeUrl ? 'Replace your resume' : 'Upload PDF, DOC, or DOCX (max 5 MB)'}<input className="hidden" type="file" accept=".pdf,.doc,.docx" onChange={uploadResume} /></span>{user.resumeUrl && <span className="mt-2 flex items-center gap-1 text-xs text-emerald-700"><FileText size={14} /> Resume on file</span>}</label>
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Batch" type="number" value={form.batch} onChange={(value) => setForm({ ...form, batch: value })} /><Field label="Company" value={form.company} onChange={(value) => setForm({ ...form, company: value })} /></div>
            <Field label="Designation" value={form.designation} onChange={(value) => setForm({ ...form, designation: value })} />
            <Field label="LinkedIn URL" type="url" value={form.linkedinUrl} onChange={(value) => setForm({ ...form, linkedinUrl: value })} />
          </>
        )}
        {error && <p className="alert-error">{error}</p>}{notice && <p className="alert-success">{notice}</p>}
        <button className="btn-primary">Save profile</button>
      </form>
    </div>
  )
}

export function NotificationsPage() {
  const [data, setData] = useState({ notifications: [], announcements: [] })
  const [error, setError] = useState('')
  useEffect(() => { api.get('/notifications').then(({ data: next }) => setData(next)).catch((err) => setError(getErrorMessage(err))) }, [])

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`)
    setData((current) => ({ ...current, notifications: current.notifications.map((item) => item.id === id ? { ...item, isRead: true } : item) }))
  }

  return (
    <div className="space-y-7">
      <PageHeading eyebrow="Activity center" title="Notifications" text="Important updates from your network and placement team." />
      {error && <p className="alert-error">{error}</p>}
      {!!data.announcements.length && <section className="space-y-3"><h2 className="section-title">Placement announcements</h2>{data.announcements.map((item) => <article key={item.id} className="card border-indigo-200 bg-indigo-50/40"><div className="flex gap-3"><Bell className="shrink-0 text-indigo-600" /><div><h3 className="font-semibold text-slate-900">{item.title}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{item.body}</p><p className="mt-2 text-xs text-slate-400">{formatDate(item.createdAt)}</p></div></div></article>)}</section>}
      <section className="card divide-y divide-slate-100 p-0!">
        {data.notifications.map((item) => <button key={item.id} onClick={() => !item.isRead && markRead(item.id)} className={`flex w-full gap-4 p-5 text-left transition hover:bg-slate-50 ${item.isRead ? '' : 'bg-indigo-50/40'}`}><span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${item.isRead ? 'bg-slate-300' : 'bg-indigo-600'}`} /><div><p className="font-medium text-slate-800">{item.message}</p><p className="mt-1 text-xs text-slate-500">{formatDate(item.createdAt)}</p></div></button>)}
        {!data.notifications.length && <Empty text="No notifications yet." />}
      </section>
    </div>
  )
}

function Field({ label, hint, value, onChange, ...props }) {
  return <label className="block"><span className="label">{label}{hint && <small className="ml-2 font-normal text-slate-400">{hint}</small>}</span><input className="input" value={value} onChange={(event) => onChange(event.target.value)} {...props} /></label>
}
