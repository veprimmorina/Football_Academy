import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { playersApi, trainingsApi, matchesApi, chatApi, evaluationsApi, paymentsApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, StatusBadge } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../auth/AuthContext'
import { positionLabels, fmtDateTime, fmtDate, matchResultLabels, initials, months, paymentStatusLabels } from '../../lib/format'

const resultTone  = { Win: 'green', Draw: 'amber', Loss: 'red', NotPlayed: 'gray' }
const resultLabel = { Win: 'Fitore', Draw: 'Barazim', Loss: 'Humbje', NotPlayed: '—' }

export default function ParentDashboard() {
  const { user, hasRole } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const isPlayerRole = hasRole('Player') && !hasRole('Parent', 'Admin', 'Trainer')

  const [children, setChildren] = useState(null)
  const [active, setActive] = useState(null)
  const [trainings, setTrainings] = useState([])
  const [matches, setMatches] = useState([])
  const [stats, setStats] = useState(null)
  const [evals, setEvals] = useState([])
  const [chatBusy, setChatBusy] = useState(false)
  const [payments,     setPayments]     = useState(null)   // yearSummary (current year grid)
  const [paymentList,  setPaymentList]  = useState(null)   // full list for all-time totals

  // Load player list — for Player role, load own profile; for Parent, load children
  useEffect(() => {
    if (isPlayerRole) {
      playersApi.myProfile()
        .then((profile) => {
          setChildren([profile])
          setActive(profile)
        })
        .catch(() => setChildren([]))
    } else {
      playersApi.myChildren()
        .then((kids) => {
          setChildren(kids)
          if (kids.length > 0) setActive(kids[0])
        })
        .catch(() => setChildren([]))
    }
  }, [])

  // Load trainings + matches for parent's groups (all children)
  useEffect(() => {
    trainingsApi.mine().then(setTrainings).catch(() => setTrainings([]))
    matchesApi.mine().then(setMatches).catch(() => setMatches([]))
  }, [])

  // Load stats + evaluations + payments for active child
  useEffect(() => {
    if (!active) return
    const curYear = new Date().getFullYear()
    playersApi.stats(active.id).then(setStats).catch(() => setStats(null))
    evaluationsApi.trend(active.id).then(setEvals).catch(() => setEvals([]))
    paymentsApi.yearSummary(active.id, curYear).then(setPayments).catch(() => setPayments(null))
    paymentsApi.forPlayer(active.id).then(setPaymentList).catch(() => setPaymentList([]))
  }, [active])

  const openChatWithTrainer = async () => {
    setChatBusy(true)
    try {
      const convo = await chatApi.withTrainer()
      navigate('/app/chat', { state: { openConversationId: convo.id } })
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setChatBusy(false)
    }
  }

  if (!children) return <Spinner />

  return (
    <div>
      <PageHeader
        title={`Mirë se erdhe, ${user?.fullName?.split(' ')[0]}!`}
        subtitle={isPlayerRole ? 'Portali im — FC Malisheva Academy' : 'Portali i prindit'}
        icon={isPlayerRole ? 'fa-futbol' : 'fa-house-user'}
      />

      {children.length === 0 ? (
        <EmptyState
          icon={isPlayerRole ? 'fa-futbol' : 'fa-child'}
          title={isPlayerRole ? 'Profili nuk u gjet' : 'Pa fëmijë të lidhur'}
          hint={isPlayerRole ? 'Kontakto akademinë për të lidhur profilin tënd.' : 'Kontakto akademinë për të lidhur profilin e fëmijës.'}
        />
      ) : (
        <div className="flex-col gap-3">

          {/* ── Children selector ────────────────────────────────────── */}
          {children.length > 1 && (
            <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
              {children.map((c) => (
                <button
                  key={c.id}
                  className={`btn btn-sm ${active?.id === c.id ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setActive(c)}
                >
                  {c.firstName} {c.lastName}
                </button>
              ))}
            </div>
          )}

          {/* ── Active child card ─────────────────────────────────────── */}
          {active && (
            <div className="card flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
              {active.photoUrl
                ? <img src={active.photoUrl} className="avatar" style={{ width: 80, height: 80 }} alt="" />
                : <div className="avatar" style={{ width: 80, height: 80, fontSize: '1.8rem' }}>{initials(active.firstName + ' ' + active.lastName)}</div>
              }
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: '1.4rem' }}>{active.firstName} {active.lastName}</h2>
                <div className="flex items-center gap-1 mt-1" style={{ flexWrap: 'wrap' }}>
                  <span className="badge badge-blue">{positionLabels[active.position]}</span>
                  <span className="badge badge-gray">{active.ageGroupName}</span>
                  <StatusBadge label={active.status === 'Active' ? 'Aktiv' : 'Joaktiv'} tone={active.status === 'Active' ? 'green' : 'gray'} />
                </div>
              </div>
              <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                {/* Chat me trajnerin — buton kryesor */}
                <button
                  className="btn btn-primary"
                  disabled={chatBusy}
                  onClick={openChatWithTrainer}
                >
                  {chatBusy
                    ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                    : <><i className="fa-solid fa-comment-dots" /> Chat me trajnerin</>}
                </button>
                <Link to={`/app/players/${active.id}`} className="btn btn-outline">
                  <i className="fa-solid fa-user" /> Profili i plotë
                </Link>
              </div>
            </div>
          )}

          {/* ── Stats strip ───────────────────────────────────────────── */}
          {stats && (
            <div className="grid grid-4">
              <StatCard icon="fa-shirt"       color="#0a4bc4" value={stats.appearances}         label="Paraqitje" />
              <StatCard icon="fa-futbol"      color="#1faa59" value={stats.goals}               label="Gola" />
              <StatCard icon="fa-hands-helping" color="#f5b301" value={stats.assists}           label="Asiste" />
              <StatCard icon="fa-calendar-check" color="#003087" value={`${stats.attendancePercentage}%`} label="Pjesëmarrje" />
            </div>
          )}

          {/* ── Evaluation trend chart ────────────────────────────────── */}
          {evals.length >= 2 && (
            <div className="card">
              <h3 className="card-title mb-2">
                <i className="fa-solid fa-chart-line" style={{ color: 'var(--primary)', marginRight: 8 }} />
                Zhvillimi teknik
              </h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={evals.map((e) => ({
                  date: fmtDate(e.evaluationDate),
                  Teknikë: e.technique, Fizikë: e.physical,
                  Disiplinë: e.discipline, Mentalitet: e.mentality,
                }))}>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line dataKey="Teknikë"   stroke="#003087" strokeWidth={2} dot={false} />
                  <Line dataKey="Fizikë"    stroke="#1faa59" strokeWidth={2} dot={false} />
                  <Line dataKey="Disiplinë" stroke="#f5b301" strokeWidth={2} dot={false} />
                  <Line dataKey="Mentalitet" stroke="#e03d3d" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="grid grid-2">
            {/* ── Upcoming trainings (filtered to child's group) ─────── */}
            <div className="card">
              <h3 className="card-title mb-2">
                <i className="fa-solid fa-person-running" style={{ color: 'var(--primary)' }} />{' '}
                Stërvitjet e ardhshme
              </h3>
              {trainings.length === 0
                ? <p className="text-muted text-sm">Pa stërvitje të planifikuara.</p>
                : trainings.slice(0, 5).map((t) => (
                    <TrainingRow key={t.id} t={t} childId={active?.id} />
                  ))
              }
              {trainings.length > 5 && (
                <Link to="/app/trainings" className="btn btn-ghost btn-sm mt-2 btn-block">
                  Shiko të gjitha <i className="fa-solid fa-arrow-right" />
                </Link>
              )}
            </div>

            {/* ── Matches (filtered to child's group) ───────────────── */}
            <div className="card">
              <h3 className="card-title mb-2">
                <i className="fa-solid fa-futbol" style={{ color: 'var(--gold-dark)' }} />{' '}
                Ndeshjet
              </h3>
              {matches.length === 0
                ? <p className="text-muted text-sm">Pa ndeshje të regjistruara.</p>
                : matches.slice(0, 5).map((m) => (
                    <Link key={m.id} to={`/app/matches/${m.id}`}
                      className="flex items-center justify-between"
                      style={{ padding: '9px 0', borderBottom: '1px solid var(--border)', color: 'inherit' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          {m.isHome ? 'FC Malisheva' : m.opponent}
                          <span className="text-muted"> vs </span>
                          {m.isHome ? m.opponent : 'FC Malisheva'}
                        </div>
                        <div className="text-xs text-muted">{fmtDateTime(m.kickOff)}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        {m.result !== 'NotPlayed' && (
                          <span className="font-head" style={{ color: 'var(--primary)' }}>
                            {m.goalsFor}–{m.goalsAgainst}
                          </span>
                        )}
                        <StatusBadge label={resultLabel[m.result]} tone={resultTone[m.result]} />
                      </div>
                    </Link>
                  ))
              }
            </div>
          </div>

          {/* ── Payment summary ───────────────────────────────────────── */}
          {paymentList !== null && (
            <PaymentSummaryCard list={paymentList} yearData={payments} />
          )}

          {/* ── Quick links ───────────────────────────────────────────── */}
          <div className="card">
            <h3 className="card-title mb-2"><i className="fa-solid fa-compass" style={{ color: 'var(--gold)' }} /> Shkurtore</h3>
            <div className="grid grid-4">
              <Link to="/app/calendar"   className="btn btn-outline"><i className="fa-solid fa-calendar-days"  /> Kalendari</Link>
              <Link to="/app/media"      className="btn btn-outline"><i className="fa-solid fa-photo-film"     /> Galeria</Link>
              <Link to="/app/chat"       className="btn btn-outline"><i className="fa-solid fa-comments"       /> Mesazhet</Link>
              <Link to="/app/notifications" className="btn btn-outline"><i className="fa-solid fa-bell"       /> Njoftimet</Link>
            </div>
          </div>

        </div>
      )}
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────────────

const StatCard = ({ icon, color, value, label }) => (
  <motion.div
    className="card stat"
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
  >
    <div className="stat-icon" style={{ background: color }}>
      <i className={`fa-solid ${icon}`} />
    </div>
    <div>
      <div className="stat-value">{value ?? 0}</div>
      <div className="stat-label">{label}</div>
    </div>
  </motion.div>
)

// ── Payment summary card (parent / player view) ───────────────────────────────

const PAY_COLOR = { Paid: '#16a34a', Pending: '#d97706', Overdue: '#dc2626', Waived: '#94a3b8' }
const fmtEur = (n) => Number(n || 0).toLocaleString('sq-AL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function PaymentSummaryCard({ list, yearData }) {
  if (!list.length && !yearData) return null

  // All-time aggregates from full list
  const totalPaid    = list.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0)
  const paidMonths   = list.filter((p) => p.status === 'Paid').length
  const totalOwed    = list.filter((p) => p.status === 'Pending' || p.status === 'Overdue').reduce((s, p) => s + p.amount, 0)
  const unpaidList   = list
    .filter((p) => p.status === 'Pending' || p.status === 'Overdue')
    .sort((a, b) => a.periodYear - b.periodYear || a.periodMonth - b.periodMonth)
  const hasOverdue   = unpaidList.some((p) => p.status === 'Overdue')
  const allOk        = unpaidList.length === 0 && list.length > 0

  return (
    <motion.div className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="card-title" style={{ margin: 0 }}>
          <i className="fa-solid fa-credit-card" style={{ color: 'var(--primary)', marginRight: 8 }} />
          Pagesat
        </h3>
        {allOk && (
          <span style={{ background: '#dcfce7', color: '#16a34a', borderRadius: 999, padding: '3px 12px', fontSize: '0.75rem', fontWeight: 700 }}>
            <i className="fa-solid fa-circle-check" style={{ marginRight: 5 }} />Të gjitha rregull
          </span>
        )}
        {hasOverdue && (
          <span style={{ background: '#fee2e2', color: '#dc2626', borderRadius: 999, padding: '3px 12px', fontSize: '0.75rem', fontWeight: 700, animation: 'pulse 2s infinite' }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 5 }} />Pagesa vonuar
          </span>
        )}
      </div>

      {/* ── 3 stat boxes ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 18 }}>
        {/* Box 1 — total paid */}
        <div style={{ borderRadius: 10, padding: '14px 16px', background: '#f0fdf4', border: '2px solid #bbf7d0' }}>
          <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 700, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <i className="fa-solid fa-check-circle" style={{ marginRight: 5 }} />Paguar gjithsej
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#15803d', lineHeight: 1 }}>
            {fmtEur(totalPaid)} <span style={{ fontSize: '0.9rem' }}>€</span>
          </div>
          <div style={{ fontSize: '0.72rem', color: '#166534', marginTop: 4 }}>
            {paidMonths} muaj paguar
          </div>
        </div>

        {/* Box 2 — unpaid months or all-ok */}
        {unpaidList.length === 0 ? (
          <div style={{ borderRadius: 10, padding: '14px 16px', background: '#f0fdf4', border: '2px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: 10 }}>
            <i className="fa-solid fa-party-horn" style={{ color: '#16a34a', fontSize: '1.6rem' }} />
            <div>
              <div style={{ fontWeight: 700, color: '#15803d', fontSize: '0.9rem' }}>Asnjë muaj pa paguar!</div>
              <div style={{ fontSize: '0.7rem', color: '#166534', marginTop: 2 }}>Statusi është i rregullt</div>
            </div>
          </div>
        ) : (
          <div style={{
            borderRadius: 10, padding: '14px 16px',
            background: hasOverdue ? '#fef2f2' : '#fffbeb',
            border: `2px solid ${hasOverdue ? '#fecaca' : '#fde68a'}`,
          }}>
            <div style={{ fontSize: '0.72rem', color: hasOverdue ? '#dc2626' : '#d97706', fontWeight: 700, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <i className={`fa-solid ${hasOverdue ? 'fa-triangle-exclamation' : 'fa-clock'}`} style={{ marginRight: 5 }} />
              {hasOverdue ? 'Muaj vonuar' : 'Pa paguar'}
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: hasOverdue ? '#dc2626' : '#b45309', lineHeight: 1 }}>
              {unpaidList.length}
            </div>
            <div style={{ fontSize: '0.72rem', color: hasOverdue ? '#991b1b' : '#92400e', marginTop: 4 }}>
              muaj pa paguar
            </div>
          </div>
        )}

        {/* Box 3 — amount owed (only if > 0) */}
        {totalOwed > 0 && (
          <div style={{
            borderRadius: 10, padding: '14px 16px',
            background: hasOverdue ? '#fef2f2' : '#fffbeb',
            border: `2px solid ${hasOverdue ? '#fecaca' : '#fde68a'}`,
          }}>
            <div style={{ fontSize: '0.72rem', color: hasOverdue ? '#dc2626' : '#d97706', fontWeight: 700, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <i className="fa-solid fa-coins" style={{ marginRight: 5 }} />Borxh
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: hasOverdue ? '#dc2626' : '#b45309', lineHeight: 1 }}>
              {fmtEur(totalOwed)} <span style={{ fontSize: '0.9rem' }}>€</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: hasOverdue ? '#991b1b' : '#92400e', marginTop: 4 }}>
              detyrim i papaguar
            </div>
          </div>
        )}
      </div>

      {/* ── Unpaid months list ── */}
      {unpaidList.length > 0 && (
        <div style={{
          borderRadius: 8, padding: '10px 14px', marginBottom: 16,
          background: hasOverdue ? '#fef2f2' : '#fffbeb',
          border: `1.5px solid ${hasOverdue ? '#fca5a5' : '#fcd34d'}`,
        }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: hasOverdue ? '#dc2626' : '#d97706', marginBottom: 8 }}>
            <i className="fa-solid fa-calendar-xmark" style={{ marginRight: 6 }} />
            Muajt pa paguar:
          </div>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            {unpaidList.map((p) => (
              <span key={p.id} style={{
                padding: '4px 10px', borderRadius: 999, fontSize: '0.78rem', fontWeight: 700,
                background: PAY_COLOR[p.status] + '20',
                color: PAY_COLOR[p.status],
                border: `1.5px solid ${PAY_COLOR[p.status]}`,
              }}>
                {months[p.periodMonth - 1]} {p.periodYear !== new Date().getFullYear() ? p.periodYear : ''}
                {p.status === 'Overdue' && <span style={{ marginLeft: 4 }}>⚠</span>}
              </span>
            ))}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
            Kontaktoni akademinë për të rregulluar pagesën.
          </div>
        </div>
      )}

      {/* ── Current year month pills ── */}
      {yearData && (
        <>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Viti {yearData.year}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {yearData.months.map((m) => {
              const joinYear  = new Date(yearData.joinDate).getFullYear()
              const joinMonth = new Date(yearData.joinDate).getMonth() + 1
              const beforeJoin = yearData.year === joinYear && m.month < joinMonth
              if (beforeJoin) return null

              const col = m.status ? PAY_COLOR[m.status] : 'var(--border)'
              const bg  = m.status === 'Paid' ? col : 'var(--surface)'
              return (
                <div
                  key={m.month}
                  title={m.status ? `${paymentStatusLabels[m.status]} — ${m.amount} ${m.currency}` : 'Pa faturë'}
                  style={{
                    borderRadius: 8, padding: '6px 10px', minWidth: 56, textAlign: 'center',
                    background: bg, border: `2px solid ${col}`,
                    color: m.status === 'Paid' ? '#fff' : 'var(--text-h)',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', fontWeight: 700 }}>{months[m.month - 1]}</div>
                  {m.status && (
                    <div style={{ fontSize: '0.6rem', marginTop: 2, color: m.status === 'Paid' ? 'rgba(255,255,255,0.85)' : PAY_COLOR[m.status], fontWeight: 700 }}>
                      {m.status === 'Paid' ? '✓' : m.status === 'Overdue' ? '!' : '○'}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </motion.div>
  )
}

function TrainingRow({ t, childId }) {
  const toast = useToast()
  const confirm = async (status) => {
    if (!childId) return
    try {
      const { trainingsApi } = await import('../../api/endpoints')
      await trainingsApi.confirm(t.id, { playerId: childId, status, note: null })
      toast.success(status === 'Attending' ? 'Konfirmuar — vjen!' : 'Konfirmuar — nuk vjen')
    } catch (err) { toast.error(apiError(err)) }
  }

  return (
    <div className="flex items-center justify-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
      <div>
        <Link to={`/app/trainings/${t.id}`} style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-h)' }}>
          {t.title}
        </Link>
        <div className="text-xs text-muted">{fmtDateTime(t.startTime)} · {t.location}</div>
      </div>
      <div className="flex gap-1">
        <button className="btn btn-sm btn-primary" title="Po vjen" onClick={() => confirm('Attending')}>
          <i className="fa-solid fa-check" />
        </button>
        <button className="btn btn-sm btn-outline" title="Nuk vjen" onClick={() => confirm('NotAttending')}>
          <i className="fa-solid fa-xmark" />
        </button>
      </div>
    </div>
  )
}
