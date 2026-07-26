import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts'
import { dashboardApi } from '../../api/endpoints'
import { Spinner } from '../../components/ui/Common'
import { useAuth } from '../../auth/AuthContext'
import { initials, positionLabels } from '../../lib/format'

const COLORS = ['#003087', '#f5b301', '#1faa59', '#2f6bd8', '#e03d3d', '#8e44ad', '#16a085', '#d35400']

const resultStyle = {
  Win:      { bg: '#dcfce7', text: '#166534', label: 'Fitoi' },
  Draw:     { bg: '#fef9c3', text: '#854d0e', label: 'Barazoi' },
  Loss:     { bg: '#fee2e2', text: '#991b1b', label: 'Humbi' },
  NotPlayed:{ bg: '#f1f5f9', text: '#64748b', label: '—' },
}

function StatCard({ icon, value, label, color, to, delay, sub }) {
  const inner = (
    <motion.div className="card stat card-hover"
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      style={{ gap: 16 }}>
      <div className="stat-icon" style={{ background: color, flexShrink: 0 }}>
        <i className={`fa-solid ${icon}`} />
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {sub && <div className="text-xs text-muted mt-1">{sub}</div>}
      </div>
    </motion.div>
  )
  return to ? <Link to={to} style={{ color: 'inherit', display: 'block' }}>{inner}</Link> : inner
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats]               = useState(null)
  const [groups, setGroups]             = useState([])
  const [scorers, setScorers]           = useState([])
  const [recentMatches, setRecent]      = useState([])
  const [recentPlayers, setNewPlayers]  = useState([])
  const [positions, setPositions]       = useState([])
  const [loading, setLoading]           = useState(true)

  useEffect(() => {
    Promise.all([
      dashboardApi.stats(),
      dashboardApi.ageGroups(),
      dashboardApi.topScorers(8),
      dashboardApi.recentMatches(6),
      dashboardApi.recentPlayers(6),
      dashboardApi.positionDistribution(),
    ])
      .then(([s, g, sc, rm, rp, pos]) => {
        setStats(s); setGroups(g); setScorers(sc)
        setRecent(rm); setNewPlayers(rp); setPositions(pos)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  const winPct = (() => {
    const played = recentMatches.filter((m) => m.result !== 'NotPlayed')
    if (!played.length) return null
    const wins = played.filter((m) => m.result === 'Win').length
    return Math.round(wins * 100 / played.length)
  })()

  return (
    <div>
      {/* ── Greeting ──────────────────────────────────────────────── */}
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-h)', margin: 0 }}>
          Mirëdita, {user?.fullName?.split(' ')[0]}! 👋
        </h1>
        <p className="text-muted" style={{ marginTop: 4 }}>Pasqyra e FC Malisheva Academy</p>
      </div>

      {/* ── Row 1: headline numbers ──────────────────────────────── */}
      <div className="grid grid-4 mb-3">
        <StatCard icon="fa-users" value={stats.activePlayers} label="Lojtarë aktivë"
          sub={`${stats.inactivePlayers} joaktiv`} color="#003087" to="/app/players" delay={0} />
        <StatCard icon="fa-file-signature" value={stats.pendingApplications} label="Aplikime në pritje"
          color="#f5b301" to="/app/applications" delay={0.05} />
        <StatCard icon="fa-person-running" value={stats.upcomingTrainings} label="Stërvitje të ardhshme"
          color="#1faa59" to="/app/trainings" delay={0.1} />
        <StatCard icon="fa-futbol" value={stats.upcomingMatches} label="Ndeshje të ardhshme"
          color="#2f6bd8" to="/app/matches" delay={0.15} />
      </div>

      {/* ── Row 2: secondary metrics ─────────────────────────────── */}
      <div className="grid grid-4 mb-4 pb-5" style={{ paddingBottom: '20px' }}>
        <StatCard icon="fa-layer-group" value={stats.totalAgeGroups} label="Grupmosha aktive"
          color="#8e44ad" delay={0.2} />
        <StatCard icon="fa-percent" value={`${stats.averageAttendance}%`} label="Pjesëmarrje mesatare"
          color="#16a085" delay={0.25} />
        {winPct !== null
          ? <StatCard icon="fa-trophy" value={`${winPct}%`} label="Norma fitoresh" color="#d35400" delay={0.3} />
          : <StatCard icon="fa-trophy" value="—" label="Norma fitoresh" color="#d35400" delay={0.3} />}
        <StatCard icon="fa-euro-sign" value={`${stats.outstandingPayments}€`} label="Pagesa të papaguara"
          color="#e03d3d" delay={0.35} />
      </div>

      {/* ── Recent match results strip ───────────────────────────── */}
      {recentMatches.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
        <motion.div className="card mb-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ marginBotom: '20px' }}>
          <h3 className="card-title mb-3">
            <i className="fa-solid fa-clock-rotate-left" style={{ color: 'var(--primary)' }} /> Rezultatet e fundit
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
            {recentMatches.map((m) => {
              const rs = resultStyle[m.result] || resultStyle.NotPlayed
              const home = m.isHome ? 'FC Malisheva' : m.opponent
              const away = m.isHome ? m.opponent : 'FC Malisheva'
              return (
                <Link key={m.id} to={`/app/matches/${m.id}`} style={{ textDecoration: 'none' }}>
                  <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '10px 14px', transition: 'box-shadow 0.15s' }}
                    onMouseOver={(e) => (e.currentTarget.style.boxShadow = 'var(--shadow)')}
                    onMouseOut={(e) => (e.currentTarget.style.boxShadow = 'none')}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted">{m.ageGroupName}</span>
                      <span style={{ background: rs.bg, color: rs.text, borderRadius: 999, fontSize: '0.65rem', fontWeight: 700, padding: '1px 7px' }}>{rs.label}</span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-h)' }}>
                      {home} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>vs</span> {away}
                    </div>
                    {m.result !== 'NotPlayed' && (
                      <div style={{ fontFamily: 'var(--font-head)', fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary)', marginTop: 2 }}>
                        {m.goalsFor} – {m.goalsAgainst}
                      </div>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        </motion.div>
        </div>
      )}

      {/* ── Charts row ───────────────────────────────────────────── */}
      <div className="grid" style={{ gridTemplateColumns: '1.5fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Attendance per age group bar chart */}
        <div className="card">
          <h3 className="card-title mb-2">
            <i className="fa-solid fa-chart-column" style={{ color: 'var(--primary)' }} /> Pjesëmarrja &amp; Lojtarët sipas grupmoshës
          </h3>
          {groups.length === 0 ? <p className="text-muted text-sm">Nuk ka të dhëna.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={groups.map((g) => ({ name: g.ageGroupName.replace('Grupmosh', 'U'), Pjes: g.averageAttendance, Lojt: g.playerCount, Gola: g.totalGoals }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Pjes" name="Pjesëmarrja %" fill="#003087" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Lojt" name="Lojtarë" fill="#f5b301" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Gola" name="Gola" fill="#1faa59" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Position distribution pie */}
        <div className="card">
          <h3 className="card-title mb-2">
            <i className="fa-solid fa-circle-half-stroke" style={{ color: 'var(--gold)' }} /> Shpërndarja sipas pozitës
          </h3>
          {positions.length === 0 ? <p className="text-muted text-sm">Nuk ka lojtarë.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={positions.map((p) => ({ name: positionLabels[p.position] || p.position, value: p.count }))}
                  cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}>
                  {positions.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* ── Scorers + Assisters + Recent players ─────────────────── */}
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        {/* Top scorers */}
        <div className="card">
          <h3 className="card-title mb-2">
            <i className="fa-solid fa-futbol" style={{ color: 'var(--primary)' }} /> Top skorerët
          </h3>
          {scorers.length === 0 ? <p className="text-muted text-sm">Ende pa gola.</p> : (
            <div>
              {scorers.map((s, i) => (
                <div key={s.playerId} className="flex items-center justify-between"
                  style={{ padding: '7px 0', borderBottom: i < scorers.length - 1 ? '1px solid var(--border)' : 'none' }}>
                  <div className="flex items-center gap-2">
                    <span style={{ width: 22, height: 22, borderRadius: '50%', background: i < 3 ? 'var(--primary)' : 'var(--bg-alt)', color: i < 3 ? '#fff' : 'var(--text-muted)', display: 'grid', placeItems: 'center', fontSize: '0.7rem', fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
                    <Link to={`/app/players/${s.playerId}`} style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-h)' }}>{s.fullName}</Link>
                  </div>
                  <div className="flex items-center gap-1">
                    <span style={{ background: '#003087', color: '#fff', borderRadius: 999, fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px' }}>
                      <i className="fa-solid fa-futbol" style={{ marginRight: 3 }} />{s.goals}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top assisters */}
        <div className="card">
          <h3 className="card-title mb-2">
            <i className="fa-solid fa-hands-helping" style={{ color: '#1faa59' }} /> Top asistuesit
          </h3>
          {scorers.filter((s) => s.assists > 0).length === 0 ? <p className="text-muted text-sm">Ende pa asiste.</p> : (
            <div>
              {[...scorers].sort((a, b) => b.assists - a.assists).filter((s) => s.assists > 0).map((s, i) => (
                <div key={s.playerId} className="flex items-center justify-between"
                  style={{ padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="flex items-center gap-2">
                    <span style={{ width: 22, height: 22, borderRadius: '50%', background: i < 3 ? '#1faa59' : 'var(--bg-alt)', color: i < 3 ? '#fff' : 'var(--text-muted)', display: 'grid', placeItems: 'center', fontSize: '0.7rem', fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
                    <Link to={`/app/players/${s.playerId}`} style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-h)' }}>{s.fullName}</Link>
                  </div>
                  <span style={{ background: '#1faa59', color: '#fff', borderRadius: 999, fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px' }}>
                    <i className="fa-solid fa-hands-helping" style={{ marginRight: 3 }} />{s.assists}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently added players */}
        <div className="card">
          <h3 className="card-title mb-2">
            <i className="fa-solid fa-user-plus" style={{ color: '#8e44ad' }} /> Lojtarët e fundit
          </h3>
          {recentPlayers.length === 0 ? <p className="text-muted text-sm">Nuk ka lojtarë ende.</p> : (
            <div>
              {recentPlayers.map((p, i) => (
                <div key={p.id} className="flex items-center gap-2"
                  style={{ padding: '7px 0', borderBottom: i < recentPlayers.length - 1 ? '1px solid var(--border)' : 'none' }}>
                  {p.photoUrl
                    ? <img src={p.photoUrl} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '2px solid var(--border)' }} alt={p.fullName} />
                    : <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,var(--primary-dark),var(--primary))', display: 'grid', placeItems: 'center', fontSize: '0.75rem', fontWeight: 800, color: '#fff', flexShrink: 0 }}>{initials(p.fullName)}</div>}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Link to={`/app/players/${p.id}`} style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-h)', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.fullName}</Link>
                    <div className="text-xs text-muted">{positionLabels[p.position]} · {p.ageGroupName}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
