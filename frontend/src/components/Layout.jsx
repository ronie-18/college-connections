import {
  Bell, BriefcaseBusiness, CircleHelp, GraduationCap, LayoutDashboard,
  LogOut, Megaphone, Menu, Network, UserRound, UsersRound, X,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const linksByRole = {
  STUDENT: [
    ['Dashboard', '/dashboard', LayoutDashboard],
    ['Opportunities', '/jobs', BriefcaseBusiness],
    ['Alumni network', '/alumni', UsersRound],
    ['Q&A forum', '/forum', CircleHelp],
    ['Connections', '/connections', Network],
    ['Profile', '/profile', UserRound],
    ['Notifications', '/notifications', Bell],
  ],
  ALUMNI: [
    ['Dashboard', '/dashboard', LayoutDashboard],
    ['Job posts', '/jobs', BriefcaseBusiness],
    ['Student queries', '/forum', CircleHelp],
    ['Connections', '/connections', Network],
    ['Profile', '/profile', UserRound],
    ['Notifications', '/notifications', Bell],
  ],
  ADMIN: [
    ['Admin dashboard', '/dashboard', LayoutDashboard],
    ['Job listings', '/jobs', BriefcaseBusiness],
    ['Forum', '/forum', CircleHelp],
    ['Announcements', '/dashboard#announcements', Megaphone],
  ],
}

function SidebarContent({ close }) {
  const { user, logout } = useAuth()
  if (!user) return null
  return (
    <>
      <div className="flex h-20 items-center gap-3 border-b border-slate-200 px-6">
        <span className="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white">
          <GraduationCap size={23} />
        </span>
        <div>
          <p className="font-display text-lg font-bold tracking-tight text-slate-950">CampusBridge</p>
          <p className="text-xs text-slate-500">Alumni & Placement</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {(linksByRole[user.role] || []).map(([label, to, Icon]) => (
          <NavLink
            key={label}
            to={to}
            onClick={close}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <Icon size={19} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-4">
        <div className="mb-3 flex items-center gap-3 px-2">
          <span className="grid size-9 place-items-center rounded-full bg-slate-900 text-sm font-semibold text-white">
            {user.name?.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="text-xs capitalize text-slate-500">{(user.role || '').toLowerCase().replace('_', ' ')}</p>
          </div>
        </div>
        <button onClick={logout} className="btn-ghost w-full justify-start text-slate-600">
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <SidebarContent />
      </aside>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2 font-display font-bold text-slate-950">
          <GraduationCap className="text-indigo-600" /> CampusBridge
        </div>
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-slate-950/40" onClick={() => setOpen(false)} aria-label="Close menu" />
          <aside className="relative flex h-full w-72 flex-col bg-white shadow-2xl">
            <button className="icon-btn absolute right-3 top-4 z-10" onClick={() => setOpen(false)}><X /></button>
            <SidebarContent close={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"><Outlet /></div>
      </main>
    </div>
  )
}
