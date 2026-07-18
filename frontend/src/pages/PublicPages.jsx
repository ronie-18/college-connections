import { ArrowRight, BriefcaseBusiness, CheckCircle2, GraduationCap, Network, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { getErrorMessage } from '../api'
import { useAuth } from '../context/AuthContext'

export function LandingPage() {
  const { user } = useAuth()
  if (user) return <Navigate to="/dashboard" replace />
  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2 font-display text-xl font-bold text-slate-950">
          <span className="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white"><GraduationCap /></span>
          CampusBridge
        </div>
        <div className="flex items-center gap-2">
          <Link className="btn-ghost" to="/login">Sign in</Link>
          <Link className="btn-primary" to="/signup">Join the network</Link>
        </div>
      </nav>
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-14 lg:grid-cols-[1.05fr_.95fr] lg:pt-24">
          <div>
            <span className="badge border-indigo-200 bg-indigo-50 text-indigo-700">Your campus. Your network. Your future.</span>
            <h1 className="mt-6 max-w-3xl font-display text-5xl font-bold leading-[1.06] tracking-[-0.04em] text-slate-950 sm:text-6xl">
              Turn alumni connections into career momentum.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Discover verified opportunities, learn from graduates, and bring students, alumni, and placement teams together in one trusted space.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="btn-primary px-5 py-3" to="/signup">Create your account <ArrowRight size={18} /></Link>
              <Link className="btn-secondary px-5 py-3" to="/login?admin=true">Placement Officer login</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {['Verified alumni', 'Approved job posts', 'Private messaging'].map((item) => (
                <span key={item} className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-600" />{item}</span>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-8 rounded-full bg-indigo-200/40 blur-3xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-950 p-7 text-white shadow-2xl">
              <div className="mb-12 flex items-center justify-between">
                <span className="text-sm text-slate-400">Campus opportunity pulse</span>
                <span className="badge border-emerald-400/20 bg-emerald-400/10 text-emerald-300">Live network</span>
              </div>
              <p className="font-display text-3xl font-semibold">Everything you need to take the next step.</p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {[
                  [BriefcaseBusiness, 'Curated roles', 'Admin-approved openings'],
                  [Network, 'Real connections', 'Direct alumni guidance'],
                  [ShieldCheck, 'Trusted space', 'Moderated community'],
                  [GraduationCap, 'Career support', 'Answers from experience'],
                ].map(([Icon, title, text]) => (
                  <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <Icon className="mb-5 text-indigo-300" />
                    <p className="font-semibold">{title}</p>
                    <p className="mt-1 text-sm text-slate-400">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export function AuthPage({ mode }) {
  const { user, login, signup } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const adminLogin = mode === 'login' && searchParams.get('admin') === 'true'
  const [role, setRole] = useState('STUDENT')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    try {
      if (mode === 'login') {
        await login({ email: form.get('email'), password: form.get('password') })
        navigate('/dashboard')
      } else {
        const data = await signup({
          name: form.get('name'),
          email: form.get('email'),
          password: form.get('password'),
          role,
          branch: role === 'STUDENT' ? form.get('branch') : undefined,
          graduationYear: role === 'STUDENT' ? form.get('graduationYear') : undefined,
          batch: role === 'ALUMNI' ? form.get('batch') : undefined,
          company: role === 'ALUMNI' ? form.get('company') : undefined,
          designation: role === 'ALUMNI' ? form.get('designation') : undefined,
          linkedinUrl: role === 'ALUMNI' ? form.get('linkedinUrl') : undefined,
        })
        if (data.token) navigate('/dashboard')
        else setMessage(data.message)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-[.8fr_1.2fr]">
      <aside className="hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="flex items-center gap-3 font-display text-xl font-bold">
          <span className="grid size-10 place-items-center rounded-xl bg-indigo-500"><GraduationCap /></span> CampusBridge
        </Link>
        <div>
          <p className="max-w-md font-display text-4xl font-semibold leading-tight">A stronger campus community starts with one connection.</p>
          <p className="mt-4 max-w-sm text-slate-400">Your verified gateway to mentorship, referrals, opportunities, and career guidance.</p>
        </div>
        <p className="text-sm text-slate-500">Built for students, alumni, and placement teams.</p>
      </aside>
      <main className="flex items-center justify-center p-5 py-12">
        <div className="w-full max-w-lg">
          <Link to="/" className="mb-10 flex items-center gap-2 font-display text-xl font-bold text-slate-950 lg:hidden"><GraduationCap className="text-indigo-600" /> CampusBridge</Link>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950">
            {mode === 'login' ? (adminLogin ? 'Placement Officer login' : 'Welcome back') : 'Join CampusBridge'}
          </h1>
          <p className="mt-2 text-slate-600">
            {mode === 'login' ? 'Enter your credentials to access your workspace.' : 'Create your profile and start building your campus network.'}
          </p>
          {mode === 'signup' && (
            <div className="mt-7 grid grid-cols-2 rounded-xl bg-slate-200/70 p-1">
              {['STUDENT', 'ALUMNI'].map((item) => (
                <button key={item} type="button" onClick={() => setRole(item)}
                  className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${role === item ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}`}>
                  {item === 'STUDENT' ? 'Student' : 'Alumni'}
                </button>
              ))}
            </div>
          )}
          <form className="mt-7 space-y-4" onSubmit={submit}>
            {mode === 'signup' && <Field label="Full name" name="name" placeholder="Your full name" required />}
            <Field label={adminLogin ? 'Official email' : 'Email address'} name="email" type="email" placeholder="you@example.com" required />
            <Field label="Password" name="password" type="password" placeholder="Minimum 8 characters" minLength={mode === 'signup' ? 8 : 1} required />
            {mode === 'signup' && role === 'STUDENT' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Branch" name="branch" placeholder="Computer Science" />
                <Field label="Graduation year" name="graduationYear" type="number" placeholder="2027" />
              </div>
            )}
            {mode === 'signup' && role === 'ALUMNI' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Batch" name="batch" type="number" placeholder="2020" />
                  <Field label="Company" name="company" placeholder="Company name" />
                </div>
                <Field label="Designation" name="designation" placeholder="Software Engineer" />
                <Field label="LinkedIn URL" name="linkedinUrl" type="url" placeholder="https://linkedin.com/in/..." />
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Alumni profiles are activated after Placement Officer verification.</p>
              </>
            )}
            {error && <p className="alert-error">{error}</p>}
            {message && <p className="alert-success">{message}</p>}
            <button disabled={busy} className="btn-primary w-full py-3">{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-600">
            {mode === 'login' ? "Don't have an account? " : 'Already a member? '}
            <Link className="font-semibold text-indigo-700 hover:underline" to={mode === 'login' ? '/signup' : '/login'}>
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}

function Field({ label, ...props }) {
  return <label className="block"><span className="label">{label}</span><input className="input" {...props} /></label>
}
