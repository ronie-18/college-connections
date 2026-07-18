import { BriefcaseBusiness, Building2, ExternalLink, MapPin, Plus, Search, Send, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api'
import { useAuth } from '../context/AuthContext'
import { Empty, PageHeading, formatDate, statusClass } from './Dashboard'

export function JobsPage() {
  const { user } = useAuth()
  const [jobs, setJobs] = useState([])
  const [filters, setFilters] = useState({ company: '', role: '', location: '' })
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const alumni = user.role === 'ALUMNI'
  const student = user.role === 'STUDENT'

  const load = () => api.get(alumni ? '/jobs/mine' : '/jobs', { params: alumni ? undefined : filters })
    .then(({ data }) => setJobs(data.jobs)).catch((err) => setError(getErrorMessage(err)))

  useEffect(() => { load() }, [alumni]) // eslint-disable-line react-hooks/exhaustive-deps

  const submitJob = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      await api.post('/jobs', Object.fromEntries(form))
      setShowForm(false)
      load()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const apply = async (id) => {
    try {
      await api.post(`/jobs/${id}/apply`)
      setJobs((items) => items.map((item) => item.id === id ? { ...item, applied: true } : item))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-7">
      <PageHeading
        eyebrow={alumni ? 'Share opportunities' : 'Opportunity board'}
        title={alumni ? 'Your job posts' : 'Find your next role'}
        text={alumni ? 'Post openings and referrals for students. Every post is reviewed before publishing.' : 'Explore trusted, admin-approved roles shared by your alumni network.'}
        action={alumni && <button className="btn-primary" onClick={() => setShowForm(!showForm)}><Plus size={18} /> Post opportunity</button>}
      />
      {error && <p className="alert-error">{error}</p>}
      {showForm && <JobForm onSubmit={submitJob} onCancel={() => setShowForm(false)} />}
      {!alumni && (
        <form className="card grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]" onSubmit={(event) => { event.preventDefault(); load() }}>
          <Filter icon={Building2} placeholder="Company" value={filters.company} onChange={(value) => setFilters({ ...filters, company: value })} />
          <Filter icon={BriefcaseBusiness} placeholder="Role or title" value={filters.role} onChange={(value) => setFilters({ ...filters, role: value })} />
          <Filter icon={MapPin} placeholder="Location" value={filters.location} onChange={(value) => setFilters({ ...filters, location: value })} />
          <button className="btn-primary"><Search size={18} /> Search</button>
        </form>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {jobs.map((job) => (
          <article key={job.id} className="card group transition hover:-translate-y-0.5 hover:shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 font-display text-xl font-bold text-indigo-700">{job.company?.charAt(0)}</span>
              {alumni ? <span className={`badge ${statusClass(job.status)}`}>{job.status}</span> : <span className="text-xs text-slate-400">{formatDate(job.createdAt)}</span>}
            </div>
            <h2 className="mt-5 font-display text-xl font-bold text-slate-950">{job.title}</h2>
            <p className="mt-1 font-medium text-slate-600">{job.company}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-500">
              <span className="flex items-center gap-1.5"><MapPin size={15} />{job.location}</span>
              {job.deadline && <span>Apply by {formatDate(job.deadline)}</span>}
            </div>
            {job.description && <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-600">{job.description}</p>}
            {student && (
              <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                <button disabled={job.applied} className={job.applied ? 'btn-secondary flex-1' : 'btn-primary flex-1'} onClick={() => apply(job.id)}>
                  {job.applied ? 'Application recorded' : <><Send size={17} /> Apply now</>}
                </button>
                {job.applyUrl && <a className="icon-btn" href={job.applyUrl} target="_blank" rel="noreferrer" aria-label="Open external application"><ExternalLink size={18} /></a>}
              </div>
            )}
          </article>
        ))}
      </div>
      {!jobs.length && <div className="card"><Empty text={alumni ? 'Post your first opportunity for students.' : 'No roles match these filters.'} /></div>}
    </div>
  )
}

export function AlumniDirectory() {
  const [alumni, setAlumni] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { api.get('/users/alumni').then(({ data }) => setAlumni(data.alumni)).catch((err) => setError(getErrorMessage(err))) }, [])

  const connect = async (id) => {
    try {
      const { data } = await api.post(`/connections/${id}`)
      setAlumni((items) => items.map((item) => item.id === id ? { ...item, connectionStatus: data.connection.status } : item))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-7">
      <PageHeading eyebrow="Alumni network" title="Learn from those who have been there" text="Connect with verified alumni for practical guidance and meaningful career conversations." />
      {error && <p className="alert-error">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {alumni.map((person) => (
          <article key={person.id} className="card">
            <div className="flex items-center gap-4">
              <span className="grid size-14 place-items-center rounded-2xl bg-slate-950 font-display text-xl font-bold text-white">{person.name.charAt(0)}</span>
              <div><h2 className="font-display text-lg font-bold text-slate-950">{person.name}</h2><p className="text-sm text-slate-500">Batch of {person.batch || '—'}</p></div>
            </div>
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="font-semibold text-slate-800">{person.designation || 'Alumni member'}</p>
              <p className="text-sm text-slate-500">{person.company || 'Company not listed'}</p>
            </div>
            <div className="mt-4 flex gap-2">
              <button disabled={person.connectionStatus === 'PENDING' || person.connectionStatus === 'ACCEPTED'} className="btn-primary flex-1" onClick={() => connect(person.id)}>
                <UsersRound size={17} /> {person.connectionStatus === 'ACCEPTED' ? 'Connected' : person.connectionStatus === 'PENDING' ? 'Request sent' : 'Connect'}
              </button>
              {person.linkedinUrl && <a className="icon-btn" href={person.linkedinUrl} target="_blank" rel="noreferrer"><ExternalLink size={18} /></a>}
            </div>
          </article>
        ))}
      </div>
      {!alumni.length && <div className="card"><Empty text="No approved alumni profiles yet." /></div>}
    </div>
  )
}

function JobForm({ onSubmit, onCancel }) {
  return (
    <form className="card space-y-4 border-indigo-200" onSubmit={onSubmit}>
      <div className="flex items-center justify-between"><div><h2 className="section-title">New opportunity</h2><p className="section-subtitle">Provide enough detail for students and reviewers.</p></div><button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button></div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Role title" name="title" required />
        <Field label="Company" name="company" required />
        <Field label="Location" name="location" required />
        <Field label="Deadline" name="deadline" type="date" />
      </div>
      <Field label="Application URL" name="applyUrl" type="url" placeholder="https://..." />
      <label className="block"><span className="label">Description</span><textarea className="input min-h-32" name="description" minLength={20} required /></label>
      <button className="btn-primary">Submit for approval</button>
    </form>
  )
}

function Filter({ icon: Icon, placeholder, value, onChange }) {
  return <label className="relative"><Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input className="input pl-10" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></label>
}

function Field({ label, ...props }) {
  return <label className="block"><span className="label">{label}</span><input className="input" {...props} /></label>
}
