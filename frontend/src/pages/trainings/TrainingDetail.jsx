import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { trainingsApi, attendanceApi, playersApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, EmptyState, StatusBadge } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../auth/AuthContext'
import { fmtDateTime, attendanceLabels } from '../../lib/format'

const STATUSES = ['Present', 'Absent', 'Late', 'Excused']
const statusColors = { Present: 'green', Absent: 'red', Late: 'amber', Excused: 'blue' }
const statusLabAl = { Present: 'Prezent', Absent: 'Mungesë', Late: 'Vonesë', Excused: 'Justifikuar' }

export default function TrainingDetail() {
  const { id } = useParams()
  const toast = useToast()
  const { hasRole } = useAuth()
  const staff = hasRole('Admin', 'Trainer')

  const [session, setSession] = useState(null)
  const [roster, setRoster] = useState([])
  const [marks, setMarks] = useState({})       // { playerId: { status, absenceReason } }
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const isPast = session ? new Date(session.startTime) < new Date() : false

  const loadAll = async () => {
    const s = await trainingsApi.get(id)
    setSession(s)
    setNotes(s.trainerNotes || '')

    if (staff) {
      const [players, existing] = await Promise.all([
        playersApi.paged({ ageGroupId: s.ageGroupId, pageSize: 200 }),
        attendanceApi.session(id),
      ])
      setRoster(players.items)
      const m = {}
      players.items.forEach((p) => { m[p.id] = { status: 'Present', absenceReason: '' } })
      existing.forEach((e) => { m[e.playerId] = { status: e.status, absenceReason: e.absenceReason || '' } })
      setMarks(m)
    }
  }

  useEffect(() => { loadAll() }, [id, staff])

  // Ruaj të gjitha (attendance + notes) — buton "Ruaj të gjitha"
  const saveAll = async () => {
    setBusy(true)
    try {
      const attendance = roster.map((p) => ({
        playerId: p.id,
        status: marks[p.id]?.status || 'Present',
        absenceReason: marks[p.id]?.absenceReason || null,
      }))
      const updated = await trainingsApi.saveSummary(id, { attendance, trainerNotes: notes })
      setSession(updated)
      setSaved(true)
      toast.success('U ruajt — pjesëmarrja dhe shënimet.')
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  const setMark = (pid, status) => setMarks((m) => ({ ...m, [pid]: { ...m[pid], status } }))
  const setReason = (pid, v) => setMarks((m) => ({ ...m, [pid]: { ...m[pid], absenceReason: v } }))

  if (!session) return <Spinner />

  const presentCount  = Object.values(marks).filter((m) => m.status === 'Present').length
  const absentCount   = Object.values(marks).filter((m) => m.status === 'Absent').length
  const lateCount     = Object.values(marks).filter((m) => m.status === 'Late').length

  return (
    <div>
      <Link to="/app/trainings" className="text-sm text-muted">
        <i className="fa-solid fa-arrow-left" /> Stërvitjet
      </Link>

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="card mt-2 mb-3">
        <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: '1.5rem' }}>{session.title}</h1>
            <p className="text-muted mt-1">
              <i className="fa-solid fa-clock" /> {fmtDateTime(session.startTime)}
              &nbsp;·&nbsp;
              <i className="fa-solid fa-location-dot" /> {session.location}
            </p>
          </div>
          <div className="flex items-center gap-1" style={{ flexWrap: 'wrap' }}>
            <span className="badge badge-blue">{session.ageGroupName}</span>
            {isPast
              ? <span className="badge badge-gray"><i className="fa-solid fa-check" /> Kryer</span>
              : <span className="badge badge-green"><i className="fa-solid fa-clock" /> E ardhshme</span>}
            {session.focus && <span className="badge badge-gold"><i className="fa-solid fa-bullseye" /> {session.focus}</span>}
          </div>
        </div>
        {session.description && <p className="text-sm text-muted mt-2">{session.description}</p>}
      </div>

      {/* ── Blloku për staf (Trainer / Admin) ─────────────────────── */}
      {staff ? (
        <StaffBlock
          session={session}
          roster={roster}
          marks={marks}
          notes={notes}
          isPast={isPast}
          saved={saved}
          busy={busy}
          onSetMark={setMark}
          onSetReason={setReason}
          onNotesChange={setNotes}
          onSaveAll={saveAll}
          presentCount={presentCount}
          absentCount={absentCount}
          lateCount={lateCount}
        />
      ) : (
        /* ── Blloku për prind/lojtar ──────────────────────────────── */
        <ParentBlock session={session} isPast={isPast} toast={toast} />
      )}
    </div>
  )
}

// ── Staff block: attendance + post-session notes ──────────────────────────────

function StaffBlock({ session, roster, marks, notes, isPast, saved, busy, onSetMark, onSetReason, onNotesChange, onSaveAll, presentCount, absentCount, lateCount }) {
  return (
    <div className="flex-col gap-3">
      {/* Stats strip */}
      {roster.length > 0 && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
          <StatChip icon="fa-check" color="#1faa59" value={presentCount} label="Prezent" />
          <StatChip icon="fa-xmark" color="#e03d3d" value={absentCount} label="Mungesa" />
          <StatChip icon="fa-clock" color="#f5b301" value={lateCount}   label="Vonesa" />
        </div>
      )}

      {/* Attendance table */}
      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h3 className="card-title">
            <i className="fa-solid fa-clipboard-check" style={{ color: 'var(--primary)', marginRight: 8 }} />
            Pjesëmarrja
          </h3>
          <span className="text-xs text-muted">Kliko statusin për ta ndërruar</span>
        </div>

        {roster.length === 0 ? (
          <EmptyState icon="fa-users" title="Nuk ka lojtarë në këtë grupmoshë" />
        ) : (
          <div>
            {roster.map((p) => {
              const m = marks[p.id] || { status: 'Present', absenceReason: '' }
              return (
                <div key={p.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontWeight: 600 }}>{p.fullName}</span>
                    <div className="flex gap-1">
                      {STATUSES.map((s) => (
                        <button
                          key={s}
                          className={`btn btn-sm ${m.status === s ? 'btn-primary' : 'btn-outline'}`}
                          style={m.status === s ? { background: s === 'Present' ? '#1faa59' : s === 'Absent' ? '#e03d3d' : s === 'Late' ? '#f5b301' : '#2f6bd8', border: 'none' } : {}}
                          onClick={() => onSetMark(p.id, s)}
                        >
                          {statusLabAl[s]}
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* Fusha e arsyes — shfaqet vetëm kur mungesë/vonesë */}
                  {(m.status === 'Absent' || m.status === 'Excused') && (
                    <input
                      className="input mt-1"
                      style={{ maxWidth: 360, fontSize: '0.84rem' }}
                      placeholder="Arsyeja (opsionale)..."
                      value={m.absenceReason || ''}
                      onChange={(e) => onSetReason(p.id, e.target.value)}
                    />
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Post-session notes */}
      <div className="card">
        <h3 className="card-title mb-2">
          <i className="fa-solid fa-clipboard-list" style={{ color: 'var(--primary)', marginRight: 8 }} />
          Shënimet e trajnerit
          {isPast && <span className="badge badge-gray" style={{ marginLeft: 8 }}>Pas stërvitjes</span>}
        </h3>
        <textarea
          className="textarea"
          rows={5}
          placeholder={isPast
            ? 'Shkruaj një përmbledhje të stërvitjes: çfarë u arrit, kush dalloi, çfarë duhet të punojmë...'
            : 'Mund të shtosh shënime edhe para stërvitjes. Pas stërvitjes mund t\'i plotësosh.'}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          style={{ resize: 'vertical' }}
        />
      </div>

      {/* Save all button */}
      <div className="flex items-center gap-2">
        <button
          className="btn btn-primary btn-lg"
          disabled={busy || roster.length === 0}
          onClick={onSaveAll}
          style={{ minWidth: 200 }}
        >
          {busy ? (
            <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
          ) : saved ? (
            <><i className="fa-solid fa-circle-check" /> U ruajt!</>
          ) : (
            <><i className="fa-solid fa-floppy-disk" /> Ruaj të gjitha</>
          )}
        </button>
        {saved && (
          <span className="text-sm" style={{ color: 'var(--success)' }}>
            <i className="fa-solid fa-check" /> Pjesëmarrja dhe shënimet janë ruajtur. Mund t'i editosh çdo herë.
          </span>
        )}
      </div>

      {/* Existing notes display (if saved) */}
      {session.trainerNotes && !busy && (
        <div className="card" style={{ background: 'var(--primary-50)', border: '1px solid var(--primary-lighter)' }}>
          <p className="text-xs text-muted mb-1"><i className="fa-solid fa-floppy-disk" /> Shënimet e ruajtura:</p>
          <p className="text-sm">{session.trainerNotes}</p>
        </div>
      )}
    </div>
  )
}

// ── Parent / Player block ─────────────────────────────────────────────────────

function ParentBlock({ session, isPast, toast }) {
  const [children, setChildren] = useState(null)
  useEffect(() => {
    playersApi.myChildren().then(setChildren).catch(() => setChildren([]))
  }, [])

  if (!children) return <Spinner />

  if (isPast) {
    // Pas stërvitjes — shfaq shënimet e trajnerit (nëse ka)
    return (
      <div>
        {session.trainerNotes ? (
          <div className="card">
            <h3 className="card-title mb-2">
              <i className="fa-solid fa-clipboard-list" style={{ color: 'var(--primary)' }} /> Shënimet e trajnerit
            </h3>
            <p className="text-sm" style={{ lineHeight: 1.7 }}>{session.trainerNotes}</p>
          </div>
        ) : (
          <EmptyState
            icon="fa-clipboard-list"
            title="Stërvitja ka mbaruar"
            hint="Trajneri ende nuk ka shtuar shënime për këtë stërvitje."
          />
        )}
      </div>
    )
  }

  // Para stërvitjes — RSVP
  if (!children.length) {
    return <EmptyState icon="fa-child" title="Pa fëmijë të lidhur" />
  }

  return (
    <div className="card">
      <h3 className="card-title mb-2">
        <i className="fa-solid fa-hand-pointer" style={{ color: 'var(--primary)' }} /> Konfirmo pjesëmarrjen
      </h3>
      <p className="text-muted text-sm mb-3">
        <i className="fa-solid fa-circle-info" /> RSVP lejohet vetëm para fillimit të stërvitjes.
      </p>
      {children.map((c) => (
        <ConfirmRow key={c.id} child={c} sessionId={session.id} toast={toast} />
      ))}
    </div>
  )
}

function ConfirmRow({ child, sessionId, toast }) {
  const [status, setStatus] = useState(null)

  const confirm = async (s) => {
    try {
      await trainingsApi.confirm(sessionId, { playerId: child.id, status: s, note: null })
      setStatus(s)
      toast.success(s === 'Attending' ? `${child.firstName} — konfirmuar ✓` : `${child.firstName} — nuk vjen`)
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  return (
    <div className="flex items-center justify-between" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
      <div>
        <span style={{ fontWeight: 600 }}>{child.firstName} {child.lastName}</span>
        <span className="text-xs text-muted" style={{ marginLeft: 8 }}>{child.ageGroupName}</span>
      </div>
      <div className="flex gap-1 items-center">
        {status && (
          <span className={`badge ${status === 'Attending' ? 'badge-green' : 'badge-red'}`}>
            {status === 'Attending' ? '✓ Vjen' : '✗ Nuk vjen'}
          </span>
        )}
        <button
          className={`btn btn-sm ${status === 'Attending' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => confirm('Attending')}
        >
          <i className="fa-solid fa-check" /> Po vjen
        </button>
        <button
          className={`btn btn-sm ${status === 'NotAttending' ? 'btn-danger' : 'btn-outline'}`}
          onClick={() => confirm('NotAttending')}
        >
          <i className="fa-solid fa-xmark" /> Jo
        </button>
      </div>
    </div>
  )
}

const StatChip = ({ icon, color, value, label }) => (
  <div className="card flex items-center gap-2" style={{ padding: '12px 16px' }}>
    <div className="stat-icon" style={{ background: color, width: 38, height: 38, fontSize: '0.9rem' }}>
      <i className={`fa-solid ${icon}`} />
    </div>
    <div>
      <div className="stat-value" style={{ fontSize: '1.4rem' }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  </div>
)
