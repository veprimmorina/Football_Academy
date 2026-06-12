import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../../auth/AuthContext'
import { notificationsApi } from '../../api/endpoints'
import { initials } from '../../lib/format'
import Logo from '../brand/Logo'

const NAV = [
  { to: '/app', icon: 'fa-gauge-high', label: 'Paneli', end: true, roles: ['Admin', 'Trainer'] },
  { to: '/app/parent', icon: 'fa-house-user', label: 'Paneli im', end: true, roles: ['Parent', 'Player'] },
  { to: '/app/applications', icon: 'fa-file-signature', label: 'Aplikimet', roles: ['Admin', 'Trainer'] },
  { to: '/app/players', icon: 'fa-users', label: 'Lojtarët', roles: ['Admin', 'Trainer'] },
  { to: '/app/age-groups', icon: 'fa-layer-group', label: 'Grupmoshat', roles: ['Admin'] },
  { to: '/app/seasons', icon: 'fa-calendar-check', label: 'Sezoni', roles: ['Admin'] },
  { to: '/app/trainings', icon: 'fa-person-running', label: 'Stërvitjet', roles: ['Admin', 'Trainer', 'Parent', 'Player'] },
  { to: '/app/matches', icon: 'fa-futbol', label: 'Ndeshjet', roles: ['Admin', 'Trainer', 'Parent', 'Player'] },
  { to: '/app/calendar', icon: 'fa-calendar-days', label: 'Kalendari', roles: ['Admin', 'Trainer', 'Parent', 'Player'] },
  { to: '/app/chat', icon: 'fa-comments', label: 'Mesazhet', roles: ['Admin', 'Trainer', 'Parent', 'Player'] },
  { to: '/app/media', icon: 'fa-photo-film', label: 'Galeria', roles: ['Admin', 'Trainer', 'Parent', 'Player'] },
  { to: '/app/video', icon: 'fa-video', label: 'Video', roles: ['Admin', 'Trainer', 'Parent', 'Player'] },
  { to: '/app/payments', icon: 'fa-credit-card', label: 'Pagesat', roles: ['Admin'] },
  { to: '/app/users', icon: 'fa-user-gear', label: 'Përdoruesit', roles: ['Admin'] },
]

export default function AppLayout() {
  const { user, logout, hasRole } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)

  const items = NAV.filter((n) => !n.roles || hasRole(...n.roles))

  useEffect(() => {
    let active = true
    const load = () => notificationsApi.unreadCount().then((r) => active && setUnread(r.count)).catch(() => {})
    load()
    const t = setInterval(load, 30000)
    return () => { active = false; clearInterval(t) }
  }, [])

  const roleLabel = hasRole('Admin') ? 'Administrator' : hasRole('Trainer') ? 'Trajner' : hasRole('Player') ? 'Lojtar' : 'Prind'

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg)' }}>
      {/* Sidebar */}
      <aside style={{
        width: 'var(--sidebar-w)', background: 'linear-gradient(180deg,var(--primary-dark),var(--primary))',
        position: 'fixed', top: 0, bottom: 0, left: 0, zIndex: 50, display: 'flex', flexDirection: 'column',
        transform: open ? 'none' : undefined, transition: 'transform 0.3s',
      }} className={`sidebar ${open ? 'open' : ''}`}>
        <div style={{ padding: '22px 20px' }}>
          <Logo light />
        </div>
        <nav style={{ flex: 1, overflowY: 'auto', padding: '6px 12px' }}>
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
              className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}>
              <i className={`fa-solid ${n.icon}`} style={{ width: 20 }} />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div style={{ padding: 16, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <button className="side-link" style={{ width: '100%', border: 'none', cursor: 'pointer', background: 'transparent' }} onClick={() => { logout(); navigate('/login') }}>
            <i className="fa-solid fa-right-from-bracket" style={{ width: 20 }} />
            <span>Dilni</span>
          </button>
        </div>
      </aside>

      {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 40 }} className="sidebar-overlay" />}

      {/* Main */}
      <div style={{ flex: 1, marginLeft: 'var(--sidebar-w)', display: 'flex', flexDirection: 'column', minWidth: 0 }} className="main-area">
        <header style={{
          height: 66, background: 'var(--surface)', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px',
          position: 'sticky', top: 0, zIndex: 30,
        }}>
          <button className="btn btn-ghost btn-sm menu-btn" onClick={() => setOpen(true)} style={{ display: 'none' }}>
            <i className="fa-solid fa-bars" />
          </button>
          <div className="flex items-center gap-2" style={{ marginLeft: 'auto' }}>
            <NavLink to="/app/notifications" className="btn btn-ghost" style={{ position: 'relative' }}>
              <i className="fa-solid fa-bell" />
              {unread > 0 && <span style={{ position: 'absolute', top: 4, right: 4, background: 'var(--gold)', color: 'var(--primary-dark)', borderRadius: 999, fontSize: '0.62rem', fontWeight: 800, minWidth: 16, height: 16, display: 'grid', placeItems: 'center', padding: '0 4px' }}>{unread}</span>}
            </NavLink>
            {/* Avatar — vetëm pamje, foto ngarkohet nga admini te Përdoruesit */}
            <div className="flex items-center gap-2">
              {user?.photoUrl
                ? <img src={user.photoUrl} className="avatar avatar-sm" alt={user.fullName} style={{ border: '2px solid var(--border)' }} />
                : <div className="avatar avatar-sm">{initials(user?.fullName || '?')}</div>}
              <div style={{ lineHeight: 1.1 }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-h)' }}>{user?.fullName}</div>
                <div className="text-xs text-muted">{roleLabel}</div>
              </div>
            </div>
          </div>
        </header>

        <motion.main key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
          style={{ padding: 28, flex: 1 }}>
          <Outlet />
        </motion.main>
      </div>
    </div>
  )
}
