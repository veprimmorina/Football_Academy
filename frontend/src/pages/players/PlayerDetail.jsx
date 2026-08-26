import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { playersApi, evaluationsApi, attendanceApi, badgesApi, paymentsApi, ageGroupsApi, seasonsApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, Modal, StatusBadge } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../auth/AuthContext'
import { positionLabels, statusLabels, footLabels, attendanceLabels, paymentStatusLabels, fmtDate, fmtDateTime, initials, months } from '../../lib/format'

const TABS = [
  { id: 'overview', label: 'Profili', icon: 'fa-id-card' },
  { id: 'evals', label: 'Vlerësime', icon: 'fa-star' },
  { id: 'attendance', label: 'Pjesëmarrja', icon: 'fa-calendar-check' },
  { id: 'badges', label: 'Shpërblime', icon: 'fa-medal' },
  { id: 'payments', label: 'Pagesat', icon: 'fa-credit-card' },
  { id: 'history', label: 'Historia', icon: 'fa-clock-rotate-left' },
]

export default function PlayerDetail() {
  const { id } = useParams()
  const toast = useToast()
  const { hasRole } = useAuth()
  const isAdmin = hasRole('Admin')
  const staff   = hasRole('Admin', 'Trainer')
  const [player, setPlayer] = useState(null)
  const [stats, setStats] = useState(null)
  const [tab, setTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [transferModal, setTransferModal] = useState(false)
  const [groups, setGroups] = useState([])
  const [seasons, setSeasons] = useState([])
  const [statsSeasonId, setStatsSeasonId] = useState('')

  const loadStats = (sid) =>
    playersApi.stats(id, sid || undefined).then(setStats)

  const loadCore = () =>
    Promise.all([playersApi.get(id), playersApi.stats(id, statsSeasonId || undefined)])
      .then(([p, s]) => { setPlayer(p); setStats(s) })
      .finally(() => setLoading(false))

  useEffect(() => { setLoading(true); loadCore() }, [id])
  useEffect(() => { if (statsSeasonId !== '') loadStats(statsSeasonId || undefined) }, [statsSeasonId])
  useEffect(() => { if (isAdmin) ageGroupsApi.all().then(setGroups) }, [isAdmin])
  useEffect(() => { seasonsApi.all().then(setSeasons).catch(() => {}) }, [])

  if (loading) return <Spinner />
  if (!player) return <EmptyState icon="fa-user-slash" title="Lojtari nuk u gjet" />

  return (
    <div>
      <Link to="/app/players" className="text-sm text-muted">
        <i className="fa-solid fa-arrow-left" /> Të gjithë lojtarët
      </Link>

      {/* ── Header card ──────────────────────────────────────────────── */}
      <div className="card mt-2 mb-3" style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        <PhotoBlock player={player} staff={staff} onUpdated={loadCore} toast={toast} />

        <div style={{ flex: 1, minWidth: 220 }}>
          <h1 style={{ fontSize: '1.8rem' }}>
            {player.fullName}{' '}
            {player.jerseyNumber ? <span className="text-muted">#{player.jerseyNumber}</span> : null}
          </h1>
          <div className="flex items-center gap-1 mt-1" style={{ flexWrap: 'wrap' }}>
            <span className="badge badge-blue">{positionLabels[player.position]}</span>
            <StatusBadge label={statusLabels[player.status]} tone={player.status === 'Active' ? 'green' : 'gray'} />
            <span className="badge badge-gray">
              <i className="fa-solid fa-layer-group" style={{ marginRight: 4 }} />
              {player.ageGroupName}
            </span>
          </div>
          <p className="text-muted text-sm mt-2">
            <i className="fa-solid fa-cake-candles" /> {fmtDate(player.dateOfBirth)} ({player.age} vjeç)&nbsp;·&nbsp;
            <i className="fa-solid fa-shoe-prints" /> {footLabels[player.dominantFoot]}&nbsp;·&nbsp;
            <i className="fa-solid fa-flag" /> {player.nationality || '—'}
          </p>

          {/* Transfer button — vetëm Admin */}
          {isAdmin && (
            <button
              className="btn btn-outline btn-sm mt-2"
              onClick={() => setTransferModal(true)}
            >
              <i className="fa-solid fa-right-left" /> Transfero grupmoshë
            </button>
          )}
        </div>

        {stats && (
  <div
    className="stats-grid"
    style={{
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      gap: 20,
      textAlign: 'center'
    }}
  >
    <Mini label="Paraqitje" value={stats.appearances} />
    <Mini label="Gola" value={stats.goals} />
    <Mini label="Asiste" value={stats.assists} />
    <Mini label="Pjesëmarrje" value={`${stats.attendancePercentage}%`} />
  </div>
)}
      </div>

      {/* ── Tabs ─────────────────────────────────────────────────────── */}
      <div
  className="flex gap-1 mb-3"
  style={{
    flexWrap: 'wrap',
    width: '100%'
  }}
>
  {TABS.map((t) => (
    <button
      key={t.id}
      className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-outline'}`}
      style={{
        flex: '1 1 auto'
      }}
      onClick={() => setTab(t.id)}
    >
      <i className={`fa-solid ${t.icon}`} /> {t.label}
    </button>
  ))}
</div>

      {tab === 'overview'    && <Overview player={player} stats={stats} seasons={seasons} statsSeasonId={statsSeasonId} onSeasonChange={setStatsSeasonId} />}
      {tab === 'evals'       && <Evaluations playerId={id} staff={staff} toast={toast} />}
      {tab === 'attendance'  && <Attendance playerId={id} />}
      {tab === 'badges'      && <Badges playerId={id} staff={staff} toast={toast} />}
      {tab === 'payments'    && <Payments playerId={id} />}
      {tab === 'history'     && <History playerId={id} currentGroupName={player.ageGroupName} />}

      {/* ── Transfer modal ───────────────────────────────────────────── */}
      <TransferModal
        open={transferModal}
        player={player}
        groups={groups}
        onClose={() => setTransferModal(false)}
        onDone={() => {
          setTransferModal(false)
          loadCore()
          // Kalojmë te Historia automatikisht pas transferit.
          setTab('history')
          toast.success(`${player.fullName} u transferua me sukses.`)
        }}
        toast={toast}
      />
    </div>
  )
}

const Mini = ({ label, value }) => (
  <div><div className="stat-value" style={{ fontSize: '1.5rem' }}>{value}</div><div className="stat-label">{label}</div></div>
)

function PhotoBlock({ player, staff, onUpdated, toast }) {
  const upload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return
    try { await playersApi.uploadPhoto(player.id, file); toast.success('Fotoja u përditësua.'); onUpdated() }
    catch (err) { toast.error(apiError(err)) }
  }
  return (
    <div style={{ position: 'relative' }}>
      {player.photoUrl
        ? <img src={player.photoUrl} className="avatar" style={{ width: 110, height: 110 }} alt={player.fullName} />
        : <div className="avatar" style={{ width: 110, height: 110, fontSize: '2.4rem', background: 'var(--primary)', color: '#fff', display: 'grid', placeItems: 'center', borderRadius: '50%' }}>{initials(player.fullName)}</div>}
      {staff && (
        <label className="btn btn-gold btn-sm" style={{ position: 'absolute', bottom: -6, right: -6, borderRadius: 999, padding: '7px 10px', cursor: 'pointer' }}>
          <i className="fa-solid fa-camera" />
          <input type="file" accept="image/*" hidden onChange={upload} />
        </label>
      )}
    </div>
  )
}

function Overview({ player, stats, seasons, statsSeasonId, onSeasonChange }) {
  return (
    <div className="grid grid-2">
      <div className="card">
        <div className="flex items-center justify-between mb-2" style={{ flexWrap: 'wrap', gap: 8 }}>
          <h3 className="card-title" style={{ margin: 0 }}>Statistikat</h3>
          <select
            className="select"
            style={{ minWidth: 150, fontSize: '0.82rem' }}
            value={statsSeasonId}
            onChange={(e) => onSeasonChange(e.target.value)}
          >
            <option value="">Gjithë karriera</option>
            {seasons.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}{s.isActive ? ' ★' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-2">
          <Row label="Paraqitje" value={stats?.appearances} icon="fa-shirt" />
          <Row label="Minuta totale" value={stats?.totalMinutes} icon="fa-stopwatch" />
          <Row label="Gola" value={stats?.goals} icon="fa-futbol" />
          <Row label="Asiste" value={stats?.assists} icon="fa-hands-helping" />
          <Row label="Kartonë verdhë" value={stats?.yellowCards} icon="fa-square" color="#f5b301" />
          <Row label="Kartonë kuq" value={stats?.redCards} icon="fa-square" color="#e03d3d" />
          <Row label="Rating mesatar" value={stats?.averageRating} icon="fa-star" />
          <Row label="Vlerësim mesatar" value={stats?.averageEvaluation} icon="fa-chart-simple" />
        </div>
      </div>
      <div className="card">
        <h3 className="card-title mb-2">Pjesëmarrja</h3>
        <div className="text-center" style={{ padding: '20px 0' }}>
          <div style={{ fontSize: '3.4rem', fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-head)' }}>{stats?.attendancePercentage}%</div>
          <p className="text-muted">e stërvitjeve të ndjekura</p>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
            <div className="card" style={{ background: 'var(--surface-2)', padding: 10 }}>
              <div className="text-xs text-muted">Total stërvitje</div>
              <div style={{ fontWeight: 800, fontSize: '1.2rem' }}>{stats?.totalTrainings ?? 0}</div>
            </div>
            <div className="card" style={{ background: 'var(--surface-2)', padding: 10 }}>
              <div className="text-xs text-muted">Prezent</div>
              <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--success)' }}>{stats?.presentTrainings ?? 0}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
const Row = ({ label, value, icon, color }) => (
  <div className="flex items-center gap-1" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
    <i className={`fa-solid ${icon}`} style={{ color: color || 'var(--primary-lighter)', width: 20 }} />
    <span className="text-muted text-sm" style={{ flex: 1 }}>{label}</span>
    <span style={{ fontWeight: 700 }}>{value ?? 0}</span>
  </div>
)

function Evaluations({ playerId, staff, toast }) {
  const [list, setList] = useState(null)
  const [modal, setModal] = useState(false)
  const load = () => evaluationsApi.forPlayer(playerId).then(setList)
  useEffect(() => { load() }, [playerId])
  if (!list) return <Spinner />

  const trend = [...list].reverse().map((e) => ({
    date: fmtDate(e.evaluationDate), Teknikë: e.technique, Fizikë: e.physical, Disiplinë: e.discipline, Mentalitet: e.mentality,
  }))

  return (
    <div>
      {staff && <div className="mb-2"><button className="btn btn-primary btn-sm" onClick={() => setModal(true)}><i className="fa-solid fa-plus" /> Vlerësim i ri</button></div>}
      {list.length === 0 ? <EmptyState icon="fa-star" title="Pa vlerësime ende" /> : (
        <div className="grid grid-2">
          <div className="card">
            <h3 className="card-title mb-2">Zhvillimi</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trend}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} /><YAxis domain={[0, 10]} tick={{ fontSize: 11 }} /><Tooltip />
                <Line dataKey="Teknikë" stroke="#0a2a6b" strokeWidth={2} /><Line dataKey="Fizikë" stroke="#1faa59" strokeWidth={2} />
                <Line dataKey="Disiplinë" stroke="#f5b301" strokeWidth={2} /><Line dataKey="Mentalitet" stroke="#e03d3d" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-col gap-2">
            {list.map((e) => (
              <div key={e.id} className="card">
                <div className="flex items-center justify-between mb-1">
                  <span className="badge badge-blue">{e.context}</span>
                  <span className="text-sm text-muted">{fmtDate(e.evaluationDate)}</span>
                </div>
                <div className="flex gap-2 text-sm mb-1" style={{ flexWrap: 'wrap' }}>
                  <span>Teknikë: <b>{e.technique}</b></span><span>Fizikë: <b>{e.physical}</b></span>
                  <span>Disiplinë: <b>{e.discipline}</b></span><span>Mentalitet: <b>{e.mentality}</b></span>
                  <span className="badge badge-gold">Mes: {e.overallScore.toFixed(1)}</span>
                </div>
                {e.comments && <p className="text-sm text-muted">{e.comments}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
      <EvalModal open={modal} playerId={playerId} onClose={() => setModal(false)} onDone={() => { setModal(false); load() }} toast={toast} />
    </div>
  )
}

function EvalModal({ open, playerId, onClose, onDone, toast }) {
  const [f, setF] = useState({ context: 'Training', technique: 7, physical: 7, discipline: 7, mentality: 7, comments: '' })
  const [busy, setBusy] = useState(false)
  const slider = (k, label) => (
    <div className="field">
      <label className="label">{label}: <b style={{ color: 'var(--primary)' }}>{f[k]}</b></label>
      <input type="range" min="1" max="10" value={f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: Number(e.target.value) }))} style={{ width: '100%' }} />
    </div>
  )
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try { await evaluationsApi.create({ playerId: Number(playerId), ...f }); toast.success('Vlerësimi u ruajt.'); onDone() }
    catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title="Vlerësim i ri">
      <form onSubmit={submit}>
        <div className="field"><label className="label">Konteksti</label>
          <select className="select" value={f.context} onChange={(e) => setF((x) => ({ ...x, context: e.target.value }))}>
            <option value="Training">Stërvitje</option><option value="Match">Ndeshje</option><option value="Monthly">Mujor</option>
          </select></div>
        {slider('technique', 'Teknikë')}{slider('physical', 'Fizikë')}{slider('discipline', 'Disiplinë')}{slider('mentality', 'Mentalitet')}
        <div className="field"><label className="label">Koment</label><textarea className="textarea" value={f.comments} onChange={(e) => setF((x) => ({ ...x, comments: e.target.value }))} /></div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Duke ruajtur...' : 'Ruaj vlerësimin'}</button>
      </form>
    </Modal>
  )
}

function Attendance({ playerId }) {
  const [list, setList] = useState(null)
  const [summary, setSummary] = useState(null)
  useEffect(() => {
    attendanceApi.player(playerId).then(setList)
    attendanceApi.summary(playerId).then(setSummary).catch(() => {})
  }, [playerId])
  if (!list) return <Spinner />
  const tone = { Present: 'green', Absent: 'red', Late: 'amber', Excused: 'blue' }
  return (
    <div>
      {summary && (
        <div className="grid grid-4 mb-3">
          <div className="card stat"><div className="stat-icon" style={{ background: '#1faa59' }}><i className="fa-solid fa-check" /></div><div><div className="stat-value">{summary.present}</div><div className="stat-label">Prezent</div></div></div>
          <div className="card stat"><div className="stat-icon" style={{ background: '#e03d3d' }}><i className="fa-solid fa-xmark" /></div><div><div className="stat-value">{summary.absent}</div><div className="stat-label">Mungesa</div></div></div>
          <div className="card stat"><div className="stat-icon" style={{ background: '#f5b301' }}><i className="fa-solid fa-clock" /></div><div><div className="stat-value">{summary.late}</div><div className="stat-label">Vonesa</div></div></div>
          <div className="card stat"><div className="stat-icon" style={{ background: '#0a2a6b' }}><i className="fa-solid fa-percent" /></div><div><div className="stat-value">{summary.attendancePercentage}%</div><div className="stat-label">Total</div></div></div>
        </div>
      )}
      {list.length === 0 ? <EmptyState icon="fa-calendar-check" title="Pa regjistrime pjesëmarrjeje" /> : (
        <div className="table-wrap"><table className="tbl"><thead><tr><th>Stërvitja</th><th>Data</th><th>Statusi</th><th>Arsyeja</th></tr></thead>
          <tbody>{list.map((a) => (
            <tr key={a.id}><td>{a.trainingTitle}</td><td className="text-sm">{fmtDateTime(a.sessionDate)}</td>
              <td><StatusBadge label={attendanceLabels[a.status]} tone={tone[a.status]} /></td><td className="text-sm text-muted">{a.absenceReason || '—'}</td></tr>
          ))}</tbody></table></div>
      )}
    </div>
  )
}

function Badges({ playerId, staff, toast }) {
  const [list, setList] = useState(null)
  const [catalog, setCatalog] = useState([])
  const [modal, setModal] = useState(false)
  const load = () => badgesApi.forPlayer(playerId).then(setList)
  useEffect(() => { load(); badgesApi.catalog().then(setCatalog) }, [playerId])
  if (!list) return <Spinner />
  return (
    <div>
      {staff && <div className="mb-2"><button className="btn btn-gold btn-sm" onClick={() => setModal(true)}><i className="fa-solid fa-award" /> Jep shpërblim</button></div>}
      {list.length === 0 ? <EmptyState icon="fa-medal" title="Pa shpërblime ende" /> : (
        <div className="grid grid-3">
          {list.map((b) => (
            <div key={b.id} className="card text-center card-hover">
              <div style={{ fontSize: '2.4rem', color: b.colorHex || 'var(--gold)' }}><i className={`fa-solid ${b.iconClass || 'fa-medal'}`} /></div>
              <h3 style={{ fontSize: '1rem', marginTop: 8 }}>{b.badgeName}</h3>
              {b.reason && <p className="text-sm text-muted">{b.reason}</p>}
              <p className="text-xs text-muted mt-1">{fmtDate(b.awardedAt)} {b.season ? `· ${b.season}` : ''}</p>
            </div>
          ))}
        </div>
      )}
      <AwardModal open={modal} playerId={playerId} catalog={catalog} onClose={() => setModal(false)} onDone={() => { setModal(false); load() }} toast={toast} />
    </div>
  )
}
function AwardModal({ open, playerId, catalog, onClose, onDone, toast }) {
  const [f, setF] = useState({ badgeId: '', reason: '', season: '2025/26' })
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); if (!f.badgeId) return; setBusy(true)
    try { await badgesApi.award({ playerId: Number(playerId), badgeId: Number(f.badgeId), reason: f.reason, season: f.season }); toast.success('Shpërblimi u dha!'); onDone() }
    catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title="Jep shpërblim">
      <form onSubmit={submit}>
        <div className="field"><label className="label">Distinktivi</label>
          <select className="select" required value={f.badgeId} onChange={(e) => setF((x) => ({ ...x, badgeId: e.target.value }))}>
            <option value="">— Zgjidh —</option>{catalog.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select></div>
        <div className="field"><label className="label">Arsyeja</label><input className="input" value={f.reason} onChange={(e) => setF((x) => ({ ...x, reason: e.target.value }))} /></div>
        <div className="field"><label className="label">Sezoni</label><input className="input" value={f.season} onChange={(e) => setF((x) => ({ ...x, season: e.target.value }))} /></div>
        <button className="btn btn-gold btn-block" disabled={busy}>{busy ? '...' : 'Jep shpërblimin'}</button>
      </form>
    </Modal>
  )
}

const PAY_COLOR = { Paid: '#16a34a', Pending: '#d97706', Overdue: '#dc2626', Waived: '#94a3b8' }
const payTone   = { Paid: 'green',   Pending: 'amber',   Overdue: 'red',     Waived: 'gray'    }
const fmtEur = (n) => Number(n || 0).toLocaleString('sq-AL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function Payments({ playerId }) {
  const [list,     setList]     = useState(null)
  const [yearData, setYearData] = useState(null)
  const [viewYear, setViewYear] = useState(new Date().getFullYear())

  useEffect(() => {
    paymentsApi.forPlayer(playerId).then(setList).catch(() => setList([]))
  }, [playerId])

  useEffect(() => {
    paymentsApi.yearSummary(playerId, viewYear).then(setYearData).catch(() => setYearData(null))
  }, [playerId, viewYear])

  if (!list) return <Spinner />
  if (!list.length) return <EmptyState icon="fa-credit-card" title="Pa pagesa të regjistruara" />

  // Aggregate totals from full history
  const totalPaid    = list.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0)
  const totalPending = list.filter((p) => p.status === 'Pending').reduce((s, p) => s + p.amount, 0)
  const totalOverdue = list.filter((p) => p.status === 'Overdue').reduce((s, p) => s + p.amount, 0)
  const paidCount    = list.filter((p) => p.status === 'Paid').length
  const unpaid       = list
    .filter((p) => p.status === 'Pending' || p.status === 'Overdue')
    .sort((a, b) => a.periodYear - b.periodYear || a.periodMonth - b.periodMonth)

  const joinYear = yearData?.joinDate ? new Date(yearData.joinDate).getFullYear() : null

  return (
    <div className="flex-col gap-3">

      {/* ── Summary strip ────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14 }}>
        <div className="card stat">
          <div className="stat-icon" style={{ background: PAY_COLOR.Paid }}>
            <i className="fa-solid fa-check-circle" />
          </div>
          <div>
            <div className="stat-value" style={{ fontSize: '1.25rem' }}>{fmtEur(totalPaid)} €</div>
            <div className="stat-label">Paguar gjithsej</div>
            <div className="text-xs text-muted">{paidCount} muaj</div>
          </div>
        </div>

        {(totalPending > 0 || totalOverdue === 0) && (
          <div className="card stat">
            <div className="stat-icon" style={{ background: PAY_COLOR.Pending }}>
              <i className="fa-solid fa-clock" />
            </div>
            <div>
              <div className="stat-value" style={{ fontSize: '1.25rem' }}>{fmtEur(totalPending)} €</div>
              <div className="stat-label">Në pritje</div>
              <div className="text-xs text-muted">{list.filter((p) => p.status === 'Pending').length} muaj</div>
            </div>
          </div>
        )}

        {totalOverdue > 0 && (
          <div className="card stat" style={{ border: '2px solid #dc2626' }}>
            <div className="stat-icon" style={{ background: PAY_COLOR.Overdue }}>
              <i className="fa-solid fa-triangle-exclamation" />
            </div>
            <div>
              <div className="stat-value" style={{ fontSize: '1.25rem', color: '#dc2626' }}>{fmtEur(totalOverdue)} €</div>
              <div className="stat-label">Vonuar</div>
              <div className="text-xs text-muted">{list.filter((p) => p.status === 'Overdue').length} muaj</div>
            </div>
          </div>
        )}
      </div>

      {/* ── Unpaid months alert ───────────────────────────────────────── */}
      {unpaid.length > 0 && (
        <div style={{
          borderRadius: 'var(--radius)', padding: '14px 18px',
          background: totalOverdue > 0 ? '#fef2f2' : '#fffbeb',
          border: `2px solid ${totalOverdue > 0 ? PAY_COLOR.Overdue : PAY_COLOR.Pending}`,
        }}>
          <div style={{ fontWeight: 700, marginBottom: 8, color: totalOverdue > 0 ? PAY_COLOR.Overdue : PAY_COLOR.Pending }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 7 }} />
            {unpaid.length} muaj {unpaid.length === 1 ? 'nuk është paguar' : 'nuk janë paguar'}
          </div>
          <div className="flex gap-2" style={{ flexWrap: 'wrap', marginBottom: 10 }}>
            {unpaid.map((p) => (
              <span key={p.id} style={{
                padding: '3px 10px', borderRadius: 999, fontSize: '0.78rem', fontWeight: 700,
                background: PAY_COLOR[p.status] + '22', color: PAY_COLOR[p.status],
                border: `1.5px solid ${PAY_COLOR[p.status]}`,
              }}>
                {months[p.periodMonth - 1]} {p.periodYear}
                {p.status === 'Overdue' && <span style={{ marginLeft: 4 }}>!</span>}
              </span>
            ))}
          </div>
          <div className="text-sm" style={{ color: 'var(--text-h)' }}>
            Borxh total:{' '}
            <strong style={{ color: totalOverdue > 0 ? PAY_COLOR.Overdue : PAY_COLOR.Pending }}>
              {fmtEur(totalPending + totalOverdue)} €
            </strong>
          </div>
        </div>
      )}

      {/* ── Year calendar grid ────────────────────────────────────────── */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="card-title" style={{ margin: 0 }}>
            <i className="fa-solid fa-calendar-days" style={{ color: 'var(--primary)', marginRight: 8 }} />
            Viti {viewYear}
          </h3>
          <div className="flex items-center gap-1">
            <button
              className="btn btn-outline btn-sm"
              disabled={joinYear !== null && viewYear - 1 < joinYear}
              onClick={() => setViewYear((y) => y - 1)}
            >
              ‹ {viewYear - 1}
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => setViewYear((y) => y + 1)}>
              {viewYear + 1} ›
            </button>
          </div>
        </div>

        {/* Stats row for this year */}
        {yearData && yearData.totalInvoiced > 0 && (
          <div className="flex gap-3 mb-3 text-xs" style={{ flexWrap: 'wrap' }}>
            <span style={{ color: PAY_COLOR.Paid,    fontWeight: 700 }}>✓ Paguar: {yearData.paidCount} muaj ({fmtEur(yearData.totalPaid)} €)</span>
            {yearData.pendingCount > 0 && <span style={{ color: PAY_COLOR.Pending }}>○ Pritje: {yearData.pendingCount} muaj</span>}
            {yearData.overdueCount > 0 && <span style={{ color: PAY_COLOR.Overdue, fontWeight: 700 }}>! Vonuar: {yearData.overdueCount} muaj</span>}
          </div>
        )}

        {!yearData ? <Spinner /> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: 8 }}>
            {yearData.months.map((m) => {
              const isBeforeJoin = joinYear === viewYear && m.month < new Date(yearData.joinDate).getMonth() + 1
              if (isBeforeJoin) {
                return (
                  <div key={m.month} style={{
                    borderRadius: 8, padding: '10px 8px', textAlign: 'center',
                    background: 'var(--surface-2)', border: '2px dashed var(--border)', opacity: 0.4,
                  }}>
                    <div style={{ fontWeight: 700, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {months[m.month - 1]}
                    </div>
                  </div>
                )
              }
              const paid = m.status === 'Paid'
              return (
                <div key={m.month} style={{
                  borderRadius: 8, padding: '10px 8px', textAlign: 'center',
                  background: paid ? PAY_COLOR.Paid : 'var(--surface)',
                  border: `2px solid ${m.status ? PAY_COLOR[m.status] : 'var(--border)'}`,
                  color: paid ? '#fff' : 'var(--text-h)',
                }}>
                  <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>{months[m.month - 1]}</div>
                  {m.status ? (
                    <>
                      <div style={{ fontSize: '0.65rem', fontWeight: 700, marginTop: 3, color: paid ? 'rgba(255,255,255,0.85)' : PAY_COLOR[m.status] }}>
                        {paid ? '✓' : m.status === 'Overdue' ? '!' : '○'}
                      </div>
                      <div style={{ fontSize: '0.62rem', marginTop: 2, color: paid ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)' }}>
                        {m.amount} €
                      </div>
                      {m.paidAt && paid && (
                        <div style={{ fontSize: '0.58rem', color: 'rgba(255,255,255,0.65)', marginTop: 1 }}>
                          {fmtDate(m.paidAt)}
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginTop: 3 }}>—</div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Full payment history table ────────────────────────────────── */}
      <div className="card">
        <h3 className="card-title mb-2">
          <i className="fa-solid fa-list" style={{ color: 'var(--primary)', marginRight: 8 }} />
          Historia e plotë
        </h3>
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Periudha</th><th>Shuma</th><th>Afati</th><th>Statusi</th><th>Paguar më</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} style={p.status === 'Overdue' ? { background: '#fef2f2' } : undefined}>
                  <td style={{ fontWeight: 600 }}>{months[p.periodMonth - 1]} {p.periodYear}</td>
                  <td><b>{p.amount} {p.currency}</b></td>
                  <td className="text-sm">{fmtDate(p.dueDate)}</td>
                  <td><StatusBadge label={paymentStatusLabels[p.status]} tone={payTone[p.status]} /></td>
                  <td className="text-sm text-muted">{p.paidAt ? fmtDate(p.paidAt) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}

// ── History (timeline) ────────────────────────────────────────────────────────
const eventMeta = {
  Joined:          { icon: 'fa-door-open',        color: '#1faa59', label: 'Hyrje' },
  AgeGroupTransfer:{ icon: 'fa-right-left',        color: '#0a4bc4', label: 'Transferim' },
  StatusChange:    { icon: 'fa-toggle-on',         color: '#f5b301', label: 'Ndryshim statusi' },
  default:         { icon: 'fa-circle-dot',        color: '#8b93a7', label: 'Event' },
}

function History({ playerId, currentGroupName }) {
  const [list, setList] = useState(null)
  useEffect(() => { playersApi.history(playerId).then(setList) }, [playerId])
  if (!list) return <Spinner />
  if (!list.length) return <EmptyState icon="fa-clock-rotate-left" title="Pa histori" hint="Historia regjistrohet automatikisht (hyrje, transferime, ndryshime statusi)." />

  return (
    <div>
      {/* Current state banner */}
      <div className="card mb-3 flex items-center gap-2" style={{ background: 'var(--primary-50)', border: '1.5px solid var(--primary-lighter)', padding: '14px 18px' }}>
        <i className="fa-solid fa-location-dot" style={{ color: 'var(--primary)', fontSize: '1.2rem' }} />
        <div>
          <div className="text-sm text-muted">Grupmosha aktuale</div>
          <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--primary)' }}>{currentGroupName}</div>
        </div>
      </div>

      {/* Timeline */}
      <div className="card">
        <h3 className="card-title mb-3">
          <i className="fa-solid fa-timeline" style={{ color: 'var(--primary)', marginRight: 8 }} />
          Historiku i plotë
        </h3>
        {list.map((h, i) => {
          const meta = eventMeta[h.eventType] || eventMeta.default
          return (
            <div key={h.id} className="flex gap-3" style={{ position: 'relative' }}>
              {/* Vertical line */}
              {i < list.length - 1 && (
                <div style={{ position: 'absolute', left: 19, top: 32, bottom: 0, width: 2, background: 'var(--border)' }} />
              )}
              {/* Icon dot */}
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: meta.color, display: 'grid', placeItems: 'center', color: '#fff', fontSize: '0.9rem', flexShrink: 0, zIndex: 1, boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
                <i className={`fa-solid ${meta.icon}`} />
              </div>
              {/* Content */}
              <div style={{ paddingBottom: 20, flex: 1 }}>
                <div className="flex items-center gap-1 mb-1" style={{ flexWrap: 'wrap' }}>
                  <span className="badge" style={{ background: meta.color + '18', color: meta.color }}>
                    {meta.label}
                  </span>
                  <span className="text-xs text-muted">{fmtDate(h.eventDate)}</span>
                </div>
                <p className="text-sm" style={{ color: 'var(--text-h)' }}>{h.description}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Transfer Modal (Admin only) ───────────────────────────────────────────────
function TransferModal({ open, player, groups, onClose, onDone, toast }) {
  const [toGroupId, setToGroupId] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) { setToGroupId(''); setReason('') }
  }, [open])

  if (!player) return null

  // Filtro grupmoshën aktuale nga lista
  const available = groups.filter((g) => g.id !== player.ageGroupId)

  const submit = async (e) => {
    e.preventDefault()
    if (!toGroupId) return
    setBusy(true)
    try {
      await playersApi.transfer(player.id, { toAgeGroupId: Number(toGroupId), reason })
      onDone()
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  const toGroup = groups.find((g) => g.id === Number(toGroupId))

  return (
    <Modal open={open} onClose={onClose} title="Transferim grupmoshe" width={480}>
      {/* Current group */}
      <div className="card mb-3" style={{ background: 'var(--surface-2)', padding: 14 }}>
        <div className="flex items-center gap-2">
          <div className="stat-icon" style={{ background: 'var(--primary)', width: 40, height: 40, fontSize: '0.95rem' }}>
            <i className="fa-solid fa-layer-group" />
          </div>
          <div>
            <div className="text-xs text-muted">Grupmosha aktuale</div>
            <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{player.ageGroupName}</div>
          </div>
        </div>
      </div>

      <form onSubmit={submit}>
        <div className="field">
          <label className="label">Grupmosha e re *</label>
          {available.length === 0 ? (
            <p className="text-muted text-sm">Nuk ka grupmosha të tjera të disponueshme.</p>
          ) : (
            <select className="select" required value={toGroupId} onChange={(e) => setToGroupId(e.target.value)}>
              <option value="">— Zgjidh grupmoshën —</option>
              {available.map((g) => (
                <option key={g.id} value={g.id}>{g.name} ({g.playerCount} lojtarë)</option>
              ))}
            </select>
          )}
        </div>

        {/* Arrow visualization */}
        {toGroup && (
          <div className="flex items-center justify-center gap-2 mb-3" style={{ padding: '10px', background: 'var(--primary-50)', borderRadius: 'var(--radius-sm)' }}>
            <span className="badge badge-gray">{player.ageGroupName}</span>
            <i className="fa-solid fa-arrow-right" style={{ color: 'var(--primary)' }} />
            <span className="badge badge-blue">{toGroup.name}</span>
          </div>
        )}

        <div className="field">
          <label className="label">Arsyeja e transferimit (opsionale)</label>
          <textarea
            className="textarea"
            rows={3}
            placeholder="p.sh. Kalimi i moshës, niveli i lartë i lojës..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        {/* Info */}
        <div className="card mb-3" style={{ background: '#fff5d6', border: '1px solid var(--gold)', padding: 12 }}>
          <p className="text-sm">
            <i className="fa-solid fa-circle-info" style={{ color: 'var(--gold-dark)' }} />{' '}
            Transferimi ruhet në historikun e lojtarit dhe mund të shihet nga trajnerët dhe prindërit.
          </p>
        </div>

        <div className="flex gap-1">
          <button className="btn btn-primary" disabled={busy || !toGroupId || available.length === 0}>
            {busy
              ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
              : <><i className="fa-solid fa-right-left" /> Konfirmo transferimin</>}
          </button>
          <button type="button" className="btn btn-outline" onClick={onClose}>Anulo</button>
        </div>
      </form>
    </Modal>
  )
}
