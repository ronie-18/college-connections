import { Flag, MessageCircle, Plus, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api'
import { useAuth } from '../context/AuthContext'
import { Empty, PageHeading, formatDate } from './Dashboard'

export default function ForumPage() {
  const { user } = useAuth()
  const [queries, setQueries] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [openAnswer, setOpenAnswer] = useState(null)

  const load = () => api.get('/forum').then(({ data }) => setQueries(data.queries)).catch((err) => setError(getErrorMessage(err)))
  useEffect(load, [])

  const postQuery = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      await api.post('/forum', Object.fromEntries(form))
      setShowForm(false)
      load()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const answer = async (event, id) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      await api.post(`/forum/${id}/answers`, { body: form.get('body') })
      setOpenAnswer(null)
      load()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const report = async (id) => {
    const reason = window.prompt('Briefly explain why this query should be reviewed:')
    if (!reason) return
    try {
      await api.post(`/forum/${id}/report`, { reason })
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-7">
      <PageHeading
        eyebrow="Career Q&A"
        title={user.role === 'ALUMNI' ? 'Share what you know' : 'Ask. Learn. Move forward.'}
        text="Practical answers from people who understand your campus and the path ahead."
        action={user.role === 'STUDENT' && <button className="btn-primary" onClick={() => setShowForm(!showForm)}><Plus size={18} /> Ask a question</button>}
      />
      {error && <p className="alert-error">{error}</p>}
      {showForm && (
        <form className="card space-y-4 border-indigo-200" onSubmit={postQuery}>
          <label className="block"><span className="label">Question title</span><input className="input" name="title" minLength={5} placeholder="What would you like help with?" required /></label>
          <label className="block"><span className="label">Context</span><textarea className="input min-h-32" name="body" minLength={15} placeholder="Add details so alumni can give you a useful answer…" required /></label>
          <div className="flex gap-2"><button className="btn-primary">Post question</button><button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button></div>
        </form>
      )}
      <div className="space-y-4">
        {queries.map((query) => (
          <article key={query.id} className="card">
            <div className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-indigo-100 font-semibold text-indigo-700">{query.author.name.charAt(0)}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-800">{query.author.name} <span className="ml-1 font-normal text-slate-400">· {formatDate(query.createdAt)}</span></p>
                  <button className="text-slate-400 hover:text-rose-600" onClick={() => report(query.id)} title="Report query"><Flag size={16} /></button>
                </div>
                <h2 className="mt-3 font-display text-xl font-bold text-slate-950">{query.title}</h2>
                <p className="mt-2 whitespace-pre-line leading-7 text-slate-600">{query.body}</p>
              </div>
            </div>
            <div className="ml-0 mt-5 space-y-3 border-t border-slate-100 pt-5 sm:ml-15">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-700"><MessageCircle size={17} /> {query.answers.length} {query.answers.length === 1 ? 'answer' : 'answers'}</p>
              {query.answers.map((item) => (
                <div key={item.id} className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm leading-6 text-slate-700">{item.body}</p>
                  <p className="mt-2 text-xs font-medium text-indigo-700">{item.author.name} · Alumni</p>
                </div>
              ))}
              {user.role === 'ALUMNI' && (
                openAnswer === query.id
                  ? <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(event) => answer(event, query.id)}><input className="input flex-1" name="body" placeholder="Share a useful answer…" required /><button className="btn-primary"><Send size={17} /> Answer</button></form>
                  : <button className="btn-secondary-sm" onClick={() => setOpenAnswer(query.id)}>Write an answer</button>
              )}
            </div>
          </article>
        ))}
      </div>
      {!queries.length && <div className="card"><Empty text="No questions have been posted yet." /></div>}
    </div>
  )
}
