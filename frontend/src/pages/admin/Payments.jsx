import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { paymentsApi, playersApi, ageGroupsApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, Modal, StatusBadge } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { paymentStatusLabels, fmtDate, months, toIso } from '../../lib/format'

const tone  = { Paid: 'green', Pending: 'amber', Overdue: 'red', Waived: 'gray' }
const COLOR = { Paid: '#16a34a', Pending: '#d97706', Overdue: '#dc2626', Waived: '#94a3b8' }
const TABS  = ['', 'Pending', 'Overdue', 'Paid', 'Waived']

// ── Page ──────────────────────────────────────────────────────────────────────

export default function Payments() {
  const toast = useToast()
  const [tab,   setTab]   = useState('Pending')
  const [list,  setList]  = useState(null)
  const [stats, setStats] = useState(null)
  const [groups, setGroups] = useState([])
  const [ageGroupId, setAgeGroupId] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState(new Date().getFullYear())
  const [modal, setModal] = useState(false)
  const [grid,  setGrid]  = useState(null)   // { playerId, year }

  const load = () => {
    setList(null)
    paymentsApi.byStatus({
      status: tab || undefined,
      ageGroupId: ageGroupId ? Number(ageGroupId) : undefined,
      month: month ? Number(month) : undefined,
      year: year ? Number(year) : undefined,
    }).then(setList).catch(() => setList([]))
    paymentsApi.adminStats().then(setStats).catch(() => {})
  }
  useEffect(() => { ageGroupsApi.all().then(setGroups).catch(() => setGroups([])) }, [])
  useEffect(load, [tab, ageGroupId, month, year])

  const markPaid = async (p) => {
    try {
      await paymentsApi.markPaid(p.id, { method: 'Cash', reference: null, paidAt: null })
      toast.success('Shënuar si e paguar.')
      load()
    } catch (err) { toast.error(apiError(err)) }
  }

  const remind = async () => {
    try { const r = await paymentsApi.processReminders(); toast.success(`${r.processed} kujtesa u dërguan.`); load() }
    catch (err) { toast.error(apiError(err)) }
  }

  return (
    <div>
      <PageHeader
        title="Pagesat"
        subtitle="Tarifat mujore të akademisë"
        icon="fa-credit-card"
        actions={
          <button className="btn btn-primary" onClick={() => setModal(true)}>
            <i className="fa-solid fa-plus" /> Shto fatura
          </button>
        }
      />

      {/* ── Stats cards ─────────────────────────────────────────────────── */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          <StatCard icon="fa-clock"                    color="#d97706"
            value={`${fmt(stats.pendingAmount)} €`}   label="Në pritje"
            sub={`${stats.pendingCount} fatura`} />
          <StatCard icon="fa-triangle-exclamation"     color="#dc2626"
            value={`${fmt(stats.overdueAmount)} €`}   label="Vonuar"
            sub={`${stats.overdueCount} fatura`} />
          <StatCard icon="fa-calendar-day"             color="#0a4bc4"
            value={`${fmt(stats.paidThisMonthAmount)} €`} label="Paguar këtë muaj" />
          <StatCard icon="fa-calendar-check"           color="#16a34a"
            value={`${fmt(stats.paidThisYearAmount)} €`}  label="Paguar këtë vit" />
        </div>
      )}

      {/* ── Tab filters ─────────────────────────────────────────────────── */}
      <div className="flex gap-1 mb-3" style={{ flexWrap: 'wrap' }}>
        {TABS.map((t) => (
          <button key={t}
            className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setTab(t)}
          >
            {t ? paymentStatusLabels[t] : 'Të gjitha'}
          </button>
        ))}
      </div>

      <div className="card mb-3" style={{ padding: 12, background: 'var(--surface-2)' }}>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
          <select className="select" value={ageGroupId} onChange={(e) => setAgeGroupId(e.target.value)}>
            <option value="">Të gjitha grupmoshat</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <select className="select" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">Të gjithë muajt</option>
            {months.map((m, idx) => <option key={m} value={idx + 1}>{m}</option>)}
          </select>
          <input
            className="input"
            type="number"
            min="2020"
            step="1"
            value={year}
            onChange={(e) => setYear(Number(e.target.value) || new Date().getFullYear())}
            placeholder="Viti"
          />
        </div>
      </div>

      {/* ── Payments table ──────────────────────────────────────────────── */}
      {!list ? <Spinner /> : list.length === 0
        ? <EmptyState icon="fa-receipt" title="Pa pagesa në këtë kategori" />
        : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Lojtari</th>
                  <th>Periudha</th>
                  <th>Shuma</th>
                  <th>Afati</th>
                  <th>Statusi</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.playerName}</div>
                      <button
                        className="text-xs"
                        style={{ color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                        onClick={() => setGrid(g =>
                          g?.playerId === p.playerId && g?.year === p.periodYear ? null
                          : { playerId: p.playerId, year: p.periodYear }
                        )}
                      >
                        <i className="fa-solid fa-calendar-alt" style={{ marginRight: 3 }} />
                        Shiko {p.periodYear}
                      </button>
                    </td>
                    <td>{months[p.periodMonth - 1]} {p.periodYear}</td>
                    <td><b>{p.amount} {p.currency}</b></td>
                    <td className="text-sm">{fmtDate(p.dueDate)}</td>
                    <td><StatusBadge label={paymentStatusLabels[p.status]} tone={tone[p.status]} /></td>
                    <td>
                      {p.status !== 'Paid' && p.status !== 'Waived' && (
                        <button className="btn btn-sm btn-primary" onClick={() => markPaid(p)}>
                          <i className="fa-solid fa-check" /> Paguar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }

      {/* ── Year calendar grid ──────────────────────────────────────────── */}
      <AnimatePresence>
        {grid && (
          <YearGrid
            playerId={grid.playerId}
            year={grid.year}
            onClose={() => setGrid(null)}
            onMarkPaid={async (id) => {
              await paymentsApi.markPaid(id, { method: 'Cash', reference: null, paidAt: null })
              load()
            }}
            toast={toast}
          />
        )}
      </AnimatePresence>

      {/* ── Create / bulk modal ─────────────────────────────────────────── */}
      <PaymentModal
        open={modal}
        onClose={() => setModal(false)}
        onDone={() => { setModal(false); load() }}
        toast={toast}
      />
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmt = (n) => Number(n || 0).toLocaleString('sq-AL', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

function StatCard({ icon, color, value, label, sub }) {
  return (
    <motion.div className="card stat" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="stat-icon" style={{ background: color }}>
        <i className={`fa-solid ${icon}`} />
      </div>
      <div>
        <div className="stat-value" style={{ fontSize: '1.3rem' }}>{value}</div>
        <div className="stat-label">{label}</div>
        {sub && <div className="text-xs text-muted">{sub}</div>}
      </div>
    </motion.div>
  )
}

// ── Year grid panel ───────────────────────────────────────────────────────────

function YearGrid({ playerId, year, onClose, onMarkPaid, toast }) {
  const [data,  setData]  = useState(null)
  const [curY,  setCurY]  = useState(year)
  const [busy,  setBusy]  = useState(null)

  const reload = () => {
    setData(null)
    paymentsApi.yearSummary(playerId, curY).then(setData).catch(() => setData(false))
  }
  useEffect(reload, [playerId, curY])

  const pay = async (id) => {
    setBusy(id)
    try { await onMarkPaid(id); reload() }
    catch (err) { toast.error(apiError(err)) }
    finally { setBusy(null) }
  }

  // Determine the earliest year the player can navigate to (their join year)
  const joinYear = data?.joinDate ? new Date(data.joinDate).getFullYear() : null

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
      className="card mt-3"
      style={{ border: '2px solid var(--primary)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="card-title" style={{ marginBottom: 2 }}>
            <i className="fa-solid fa-calendar-days" style={{ color: 'var(--primary)', marginRight: 8 }} />
            {data?.playerName ?? '…'} — Viti {curY}
          </h3>
          {data && (
            <div className="flex gap-2 text-xs" style={{ flexWrap: 'wrap' }}>
              <span style={{ color: COLOR.Paid, fontWeight: 600 }}>✓ Paguar: {data.paidCount}</span>
              <span style={{ color: COLOR.Pending }}>○ Pritje: {data.pendingCount}</span>
              {data.overdueCount > 0 && <span style={{ color: COLOR.Overdue, fontWeight: 600 }}>! Vonuar: {data.overdueCount}</span>}
              {data.totalInvoiced > 0 && <span style={{ color: 'var(--text-muted)' }}>Gjithsej: {fmt(data.totalInvoiced)} EUR</span>}
              {data.totalPaid > 0 && <span style={{ color: COLOR.Paid }}>Paguar: {fmt(data.totalPaid)} EUR</span>}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            className="btn btn-outline btn-sm"
            disabled={joinYear !== null && curY - 1 < joinYear}
            onClick={() => setCurY(y => y - 1)}
          >
            ‹ {curY - 1}
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => setCurY(y => y + 1)}>
            {curY + 1} ›
          </button>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
      </div>

      {/* Join date info if viewing the join year */}
      {data && joinYear === curY && (
        <div style={{ marginBottom: 12, padding: '6px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--primary-50)', fontSize: '0.78rem', color: 'var(--primary)' }}>
          <i className="fa-solid fa-circle-info" style={{ marginRight: 6 }} />
          Lojtari u regjistrua në <strong>{months[new Date(data.joinDate).getMonth()]} {joinYear}</strong> — muajt para kësaj date nuk llogariten.
        </div>
      )}

      {!data ? <Spinner /> : data === false
        ? <p className="text-muted text-sm">Gabim gjatë ngarkimit.</p>
        : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 10 }}>
            {data.months.map((m) => {
              // Months before join date have status=null AND are before joinMonth in joinYear
              const isBeforeJoin = joinYear === curY && m.month < new Date(data.joinDate).getMonth() + 1
              if (isBeforeJoin) {
                return (
                  <div key={m.month} style={{
                    borderRadius: 'var(--radius-sm)', padding: '12px 10px', textAlign: 'center',
                    background: 'var(--surface-2)', border: '2px dashed var(--border)',
                    opacity: 0.45,
                  }}>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{months[m.month - 1]}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 4 }}>Para regjistrimit</div>
                  </div>
                )
              }

              const paid = m.status === 'Paid'
              const bg   = paid ? COLOR.Paid : 'var(--surface)'
              const border = m.status ? COLOR[m.status] : 'var(--border)'
              return (
                <div key={m.month} style={{
                  borderRadius: 'var(--radius-sm)', padding: '12px 10px', textAlign: 'center',
                  background: bg, border: `2px solid ${border}`,
                  color: paid ? '#fff' : 'var(--text-h)',
                }}>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{months[m.month - 1]}</div>
                  {m.status ? (
                    <>
                      <div style={{
                        fontSize: '0.68rem', fontWeight: 700, marginTop: 4,
                        color: paid ? 'rgba(255,255,255,0.9)' : COLOR[m.status],
                      }}>
                        {paymentStatusLabels[m.status]}
                      </div>
                      <div style={{ fontSize: '0.7rem', marginTop: 2, color: paid ? 'rgba(255,255,255,0.75)' : 'var(--text-muted)' }}>
                        {m.amount} {m.currency}
                      </div>
                      {m.paidAt && (
                        <div style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
                          {fmtDate(m.paidAt)}
                        </div>
                      )}
                      {(m.status === 'Pending' || m.status === 'Overdue') && m.paymentId && (
                        <button
                          className="btn btn-sm"
                          style={{ marginTop: 6, width: '100%', fontSize: '0.68rem', background: COLOR[m.status], color: '#fff', border: 'none' }}
                          disabled={busy === m.paymentId}
                          onClick={() => pay(m.paymentId)}
                        >
                          {busy === m.paymentId ? '...' : '✓ Paguar'}
                        </button>
                      )}
                    </>
                  ) : (
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 4 }}>Pa faturë</div>
                  )}
                </div>
              )
            })}
          </div>
        )
      }
    </motion.div>
  )
}

// ── Create / bulk create modal ────────────────────────────────────────────────

function PaymentModal({ open, onClose, onDone, toast }) {
  const [mode, setMode] = useState('single')
  return (
    <Modal open={open} onClose={onClose} title="Shto fatura" width={540}>
      {/* Mode switcher */}
      <div className="flex gap-1 mb-4" style={{ flexWrap: 'wrap' }}>
        <button className={`btn btn-sm ${mode === 'single' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setMode('single')}>
          <i className="fa-solid fa-receipt" /> Muaj i vetëm
        </button>
        <button className={`btn btn-sm ${mode === 'bulk' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setMode('bulk')}>
          <i className="fa-solid fa-person" /> Lojtar — periudhë
        </button>
        <button className={`btn btn-sm ${mode === 'group' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setMode('group')}>
          <i className="fa-solid fa-users" /> Grupmosha — periudhë
        </button>
      </div>

      {mode === 'single' && <SingleForm onDone={onDone} toast={toast} />}
      {mode === 'bulk'   && <BulkForm   onDone={onDone} toast={toast} />}
      {mode === 'group'  && <GroupForm  onDone={onDone} toast={toast} />}
    </Modal>
  )
}

// ── Single-month form ─────────────────────────────────────────────────────────

function SingleForm({ onDone, toast }) {
  const now = new Date()
  const [players, setPlayers] = useState([])
  const [busy, setBusy] = useState(false)
  const [f, setF] = useState({
    playerId: '', amount: 20, currency: 'EUR',
    periodYear: now.getFullYear(), periodMonth: now.getMonth() + 1,
    dueDate: '', notes: '',
  })
  useEffect(() => { playersApi.paged({ pageSize: 500 }).then((d) => setPlayers(d.items || [])) }, [])
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      await paymentsApi.create({
        ...f,
        playerId: Number(f.playerId), amount: Number(f.amount),
        periodYear: Number(f.periodYear), periodMonth: Number(f.periodMonth),
        dueDate: toIso(f.dueDate), notes: f.notes || null,
      })
      toast.success('Fatura u krijua.'); onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit}>
      <PlayerSelect players={players} value={f.playerId} onChange={set('playerId')} />
      <AmountRow f={f} set={set} />
      <PeriodRow f={f} set={set} />
      <div className="field">
        <label className="label">Afati i pagesës *</label>
        <input type="date" className="input" required value={f.dueDate} onChange={set('dueDate')} />
      </div>
      <NotesField f={f} set={set} />
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? '...' : 'Krijo faturën'}</button>
    </form>
  )
}

// ── Bulk (range, single player) form ─────────────────────────────────────────

function BulkForm({ onDone, toast }) {
  const now = new Date()
  const [players, setPlayers] = useState([])
  const [busy,    setBusy]    = useState(false)
  const [f, setF] = useState({
    playerId: '', amount: 20, currency: 'EUR',
    fromYear: now.getFullYear(), fromMonth: 1,
    toYear: now.getFullYear(), toMonth: now.getMonth() + 1,
    dueDayOfMonth: 15, notes: '',
  })
  useEffect(() => { playersApi.paged({ pageSize: 500 }).then((d) => setPlayers(d.items || [])) }, [])
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const preview = calcMonths(f)

  const submit = async (e) => {
    e.preventDefault()
    if (preview <= 0) { toast.error('Periudha e gabuar.'); return }
    setBusy(true)
    try {
      const r = await paymentsApi.bulkCreate({
        playerId: Number(f.playerId),
        fromYear: Number(f.fromYear),  fromMonth: Number(f.fromMonth),
        toYear:   Number(f.toYear),    toMonth:   Number(f.toMonth),
        amount: Number(f.amount), currency: f.currency,
        dueDayOfMonth: Number(f.dueDayOfMonth), notes: f.notes || null,
      })
      toast.success(`${r.created} fatura u krijuan${r.skipped > 0 ? `, ${r.skipped} ekzistonin` : ''}.`)
      onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit}>
      <PlayerSelect players={players} value={f.playerId} onChange={set('playerId')} />
      <AmountRow f={f} set={set} />
      <RangeRows f={f} set={set} />
      <DueDayField f={f} set={set} />
      <NotesField f={f} set={set} />
      <PreviewStrip preview={preview} f={f} />
      <button className="btn btn-primary btn-block" disabled={busy || !f.playerId || preview <= 0}>
        {busy ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
               : <><i className="fa-solid fa-layer-group" /> Krijo {preview > 0 ? preview : '?'} fatura</>}
      </button>
    </form>
  )
}

// ── Bulk by age group form ────────────────────────────────────────────────────

function GroupForm({ onDone, toast }) {
  const now = new Date()
  const [groups,  setGroups]  = useState([])
  const [players, setPlayers] = useState([])   // preview count
  const [busy,    setBusy]    = useState(false)
  const [f, setF] = useState({
    ageGroupId: '', amount: 20, currency: 'EUR',
    fromYear: now.getFullYear(), fromMonth: 1,
    toYear: now.getFullYear(), toMonth: now.getMonth() + 1,
    dueDayOfMonth: 15, notes: '',
  })
  useEffect(() => { ageGroupsApi.all().then(setGroups).catch(() => {}) }, [])
  useEffect(() => {
    if (!f.ageGroupId) { setPlayers([]); return }
    playersApi.paged({ ageGroupId: Number(f.ageGroupId), pageSize: 500 })
      .then((d) => setPlayers(d.items || []))
      .catch(() => setPlayers([]))
  }, [f.ageGroupId])

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const preview = calcMonths(f)
  const totalInvoices = preview * players.length

  const submit = async (e) => {
    e.preventDefault()
    if (preview <= 0 || !players.length) { toast.error('Periudha ose grupmosha e gabuar.'); return }
    setBusy(true)
    try {
      const r = await paymentsApi.bulkCreateGroup({
        ageGroupId: Number(f.ageGroupId),
        fromYear:   Number(f.fromYear),  fromMonth: Number(f.fromMonth),
        toYear:     Number(f.toYear),    toMonth:   Number(f.toMonth),
        amount:     Number(f.amount),    currency:  f.currency,
        dueDayOfMonth: Number(f.dueDayOfMonth), notes: f.notes || null,
      })
      toast.success(`${r.totalCreated} fatura u krijuan për ${r.playersProcessed} lojtarë${r.totalSkipped > 0 ? ` (${r.totalSkipped} ekzistonin)` : ''}.`)
      onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  const selectedGroup = groups.find((g) => String(g.id) === String(f.ageGroupId))

  return (
    <form onSubmit={submit}>
      {/* Age group selector */}
      <div className="field">
        <label className="label">Grupmosha *</label>
        <select className="select" required value={f.ageGroupId} onChange={set('ageGroupId')}>
          <option value="">— Zgjidh grupmoshën —</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        {f.ageGroupId && (
          <span className="text-xs text-muted">
            {players.length === 0
              ? 'Duke ngarkuar lojtarët…'
              : `${players.length} lojtar${players.length !== 1 ? 'ë' : ''} aktiv${players.length !== 1 ? 'ë' : ''}`}
          </span>
        )}
      </div>

      <AmountRow f={f} set={set} />
      <RangeRows f={f} set={set} />
      <DueDayField f={f} set={set} />
      <NotesField f={f} set={set} />

      {/* Preview strip */}
      {f.ageGroupId && preview > 0 && players.length > 0 && (
        <div style={{ background: 'var(--primary-50)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginBottom: 16, fontSize: '0.83rem', color: 'var(--primary)', display: 'flex', gap: 8 }}>
          <i className="fa-solid fa-users" style={{ marginTop: 2, flexShrink: 0 }} />
          <span>
            <strong>{selectedGroup?.name}</strong> ka <strong>{players.length} lojtarë</strong> × <strong>{preview} muaj</strong> = deri
            {' '}<strong>{totalInvoices} fatura</strong> ({f.amount} {f.currency}/muaj).
            Muajt ekzistues dhe ato para datës së regjistrimit kalohen automatikisht.
          </span>
        </div>
      )}

      <button className="btn btn-primary btn-block" disabled={busy || !f.ageGroupId || preview <= 0 || players.length === 0}>
        {busy
          ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
          : <><i className="fa-solid fa-users" /> Krijo për {players.length} lojtarë</>}
      </button>
    </form>
  )
}

// ── Shared sub-components ─────────────────────────────────────────────────────

function calcMonths(f) {
  const from = new Date(Number(f.fromYear), Number(f.fromMonth) - 1, 1)
  const to   = new Date(Number(f.toYear),   Number(f.toMonth)   - 1, 1)
  if (to < from) return 0
  let n = 0, cur = new Date(from)
  while (cur <= to) { n++; cur.setMonth(cur.getMonth() + 1) }
  return n
}

function PlayerSelect({ players, value, onChange }) {
  return (
    <div className="field">
      <label className="label">Lojtari *</label>
      <select className="select" required value={value} onChange={onChange}>
        <option value="">— Zgjidh lojtarin —</option>
        {players.map((p) => (
          <option key={p.id} value={p.id}>{p.fullName}{p.ageGroupName ? ` (${p.ageGroupName})` : ''}</option>
        ))}
      </select>
    </div>
  )
}

function AmountRow({ f, set }) {
  return (
    <div className="form-row">
      <div className="field">
        <label className="label">Shuma / muaj *</label>
        <input type="number" step="0.01" className="input" required value={f.amount} onChange={set('amount')} />
      </div>
      <div className="field">
        <label className="label">Monedha</label>
        <input className="input" value={f.currency} onChange={set('currency')} />
      </div>
    </div>
  )
}

function RangeRows({ f, set }) {
  return (
    <>
      <div className="form-row">
        <div className="field">
          <label className="label">Nga muaji</label>
          <select className="select" value={f.fromMonth} onChange={set('fromMonth')}>
            {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="label">Viti (nga)</label>
          <input type="number" className="input" min={2020} max={2040} value={f.fromYear} onChange={set('fromYear')} />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label className="label">Deri muaji</label>
          <select className="select" value={f.toMonth} onChange={set('toMonth')}>
            {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="label">Viti (deri)</label>
          <input type="number" className="input" min={2020} max={2040} value={f.toYear} onChange={set('toYear')} />
        </div>
      </div>
    </>
  )
}

function DueDayField({ f, set }) {
  return (
    <div className="field">
      <label className="label">Dita e afatit (1–28)</label>
      <input type="number" className="input" min={1} max={28} value={f.dueDayOfMonth} onChange={set('dueDayOfMonth')} />
      <span className="text-xs text-muted">p.sh. 15 → afati është data 15 e çdo muaji</span>
    </div>
  )
}

function NotesField({ f, set }) {
  return (
    <div className="field">
      <label className="label">Shënime <span className="text-muted text-xs">(opsionale)</span></label>
      <input className="input" placeholder="..." value={f.notes} onChange={set('notes')} />
    </div>
  )
}

function PeriodRow({ f, set }) {
  return (
    <div className="form-row">
      <div className="field">
        <label className="label">Muaji</label>
        <select className="select" value={f.periodMonth} onChange={set('periodMonth')}>
          {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
        </select>
      </div>
      <div className="field">
        <label className="label">Viti</label>
        <input type="number" className="input" min={2020} max={2040} value={f.periodYear} onChange={set('periodYear')} />
      </div>
    </div>
  )
}

function PreviewStrip({ preview, f }) {
  if (preview <= 0) return (
    <p className="text-xs" style={{ color: 'var(--danger)', marginBottom: 12 }}>
      <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 5 }} />
      Data "deri" duhet të jetë pas datës "nga".
    </p>
  )
  return (
    <div style={{ background: 'var(--primary-50)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginBottom: 16, fontSize: '0.83rem', color: 'var(--primary)', display: 'flex', gap: 8 }}>
      <i className="fa-solid fa-layer-group" style={{ marginTop: 2 }} />
      <span>
        Do të krijohen <strong>{preview} fatura</strong> nga{' '}
        <strong>{months[Number(f.fromMonth) - 1]} {f.fromYear}</strong> deri{' '}
        <strong>{months[Number(f.toMonth) - 1]} {f.toYear}</strong>,{' '}
        çdo muaj <strong>{f.amount} {f.currency}</strong>.
        Muajt ekzistues kalohen automatikisht.
      </span>
    </div>
  )
}
