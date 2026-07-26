import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { videoApi, ageGroupsApi } from '../api/endpoints'
import { apiError } from '../api/client'
import { Spinner, EmptyState, PageHeader, Modal } from '../components/ui/Common'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../auth/AuthContext'
import { fmtDateTime, toIso } from '../lib/format'

const STATUS_STYLE = {
  Scheduled: { bg: '#e8f0fe', text: '#1a56db', label: 'Planifikuar', icon: 'fa-clock' },
  Live:      { bg: '#dcfce7', text: '#15803d', label: 'LIVE',        icon: 'fa-circle',   pulse: true },
  Ended:     { bg: '#f1f5f9', text: '#64748b', label: 'Përfunduar',  icon: 'fa-check' },
  Cancelled: { bg: '#fee2e2', text: '#b91c1c', label: 'Anuluar',     icon: 'fa-ban' },
}

export default function VideoSessions() {
  const toast = useToast()
  const { hasRole } = useAuth()
  const isAdmin   = hasRole('Admin')
  const isTrainer = hasRole('Trainer')
  const isStaff   = isAdmin || isTrainer

  const [sessions, setSessions] = useState(null)
  const [modal, setModal]       = useState(false)       // create modal
  const [active, setActive]     = useState(null)        // session open in Jitsi embed

  const load = async () => {
    try {
      let data
      if (isAdmin)        data = await videoApi.all()
      else if (isTrainer) data = await videoApi.mine()
      else                data = await videoApi.myGroups()
      setSessions(data)
    } catch { setSessions([]) }
  }

  useEffect(() => { load() }, [])

  const cancel = async (id) => {
    try {
      await videoApi.setStatus(id, 'Cancelled')
      toast.success('Sesioni u anulua.')
      setSessions((prev) => prev.map((s) => s.id === id ? { ...s, status: 'Cancelled' } : s))
    } catch (err) { toast.error(apiError(err)) }
  }

  const goLive = async (id) => {
    try {
      await videoApi.setStatus(id, 'Live')
      setSessions((prev) => prev.map((s) => s.id === id ? { ...s, status: 'Live' } : s))
    } catch (err) { toast.error(apiError(err)) }
  }

  const endSession = async (id) => {
    try {
      await videoApi.setStatus(id, 'Ended')
      setSessions((prev) => prev.map((s) => s.id === id ? { ...s, status: 'Ended' } : s))
      if (active?.id === id) setActive(null)
    } catch (err) { toast.error(apiError(err)) }
  }

  const canJoin = (s) => {
    if (s.status === 'Cancelled' || s.status === 'Ended') return false
    const diff = (new Date(s.scheduledAt) - new Date()) / 60000  // minutes until start
    return diff <= 15  // joinable from 15 min before
  }

  if (!sessions) return <Spinner />

  return (
    <div>
      <PageHeader
        title="Video-Konferenca"
        subtitle="Sesionet virtuale me trajnerin"
        icon="fa-video"
        actions={isStaff && (
          <button className="btn btn-primary" onClick={() => setModal(true)}>
            <i className="fa-solid fa-plus" /> Sesion i ri
          </button>
        )}
      />

      {/* ── Active Jitsi embed ──────────────────────────────────────────── */}
      <AnimatePresence>
        {active && (
          <motion.div
            key="jitsi"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="card mb-3"
            style={{ padding: 0, overflow: 'hidden', border: '2px solid var(--primary)' }}
          >
            {/* Header bar */}
            <div className="flex items-center justify-between" style={{ padding: '12px 18px', background: 'var(--primary)', color: '#fff' }}>
              <div className="flex items-center gap-2">
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#4ade80', display: 'inline-block', animation: 'pulse 1.5s ease-in-out infinite' }} />
                <strong>{active.title}</strong>
                <span style={{ opacity: 0.75, fontSize: '0.82rem' }}>· {active.ageGroupName}</span>
              </div>
              <div className="flex items-center gap-2">
                {isStaff && active.status !== 'Ended' && (
                  <button
                    className="btn btn-sm"
                    style={{ background: '#dc2626', color: '#fff', border: 'none' }}
                    onClick={() => endSession(active.id)}
                  >
                    <i className="fa-solid fa-phone-slash" /> Mbyll sesionin
                  </button>
                )}
                <button
                  className="btn btn-sm"
                  style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none' }}
                  onClick={() => setActive(null)}
                >
                  <i className="fa-solid fa-minimize" /> Minimizo
                </button>
              </div>
            </div>

            {/* Jitsi iframe */}
            <iframe
              src={`${active.joinUrl}#userInfo.displayName="${encodeURIComponent('')}"`}
              allow="camera; microphone; fullscreen; display-capture; autoplay"
              className="video-session-embed"
              style={{ width: '100%', height: 560, border: 'none', display: 'block' }}
              title="Video Konferencë"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Sessions grid ────────────────────────────────────────────────── */}
      {sessions.length === 0 ? (
        <EmptyState
          icon="fa-video-slash"
          title="Nuk ka sesione"
          hint={isStaff ? 'Krijo sesionin e parë duke klikuar butonin +.' : 'Trajneri juaj nuk ka planifikuar video-konferenca ende.'}
        />
      ) : (
        <div className="grid grid-2">
          {sessions.map((s, i) => {
            const ss = STATUS_STYLE[s.status] || STATUS_STYLE.Scheduled
            const joinable = canJoin(s)
            const isOpen = active?.id === s.id
            const minutesUntil = Math.round((new Date(s.scheduledAt) - new Date()) / 60000)

            return (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="card"
                style={{ border: isOpen ? '2px solid var(--primary)' : '1px solid var(--border)' }}
              >
                {/* Top row */}
                <div className="flex items-center justify-between mb-2">
                  <span style={{
                    background: ss.bg, color: ss.text,
                    borderRadius: 999, fontSize: '0.7rem', fontWeight: 700,
                    padding: '3px 10px', display: 'flex', alignItems: 'center', gap: 5,
                  }}>
                    {ss.pulse && (
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a', display: 'inline-block', animation: 'pulse 1.2s infinite' }} />
                    )}
                    <i className={`fa-solid ${ss.icon}`} style={{ fontSize: '0.6rem' }} />
                    {ss.label}
                  </span>
                  <span className="badge badge-blue" style={{ fontSize: '0.68rem' }}>{s.ageGroupName}</span>
                </div>

                {/* Title */}
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-h)', marginBottom: 6 }}>
                  <i className="fa-solid fa-video" style={{ color: 'var(--primary)', marginRight: 8, fontSize: '0.85rem' }} />
                  {s.title}
                </h3>

                {/* Time */}
                <p className="text-sm text-muted">
                  <i className="fa-solid fa-clock" style={{ marginRight: 5 }} />
                  {fmtDateTime(s.scheduledAt)}
                  {s.status === 'Scheduled' && minutesUntil > 0 && minutesUntil < 1440 && (
                    <span style={{ marginLeft: 8, color: minutesUntil <= 60 ? 'var(--success)' : 'var(--text-muted)', fontWeight: 600 }}>
                      ({minutesUntil <= 60 ? `${minutesUntil} min` : `${Math.floor(minutesUntil / 60)}h ${minutesUntil % 60}min`})
                    </span>
                  )}
                </p>

                {/* Notes */}
                {s.notes && (
                  <p className="text-sm text-muted mt-1" style={{ fontStyle: 'italic' }}>
                    <i className="fa-solid fa-note-sticky" style={{ marginRight: 5 }} />{s.notes}
                  </p>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 mt-3" style={{ flexWrap: 'wrap' }}>
                  {/* Join button */}
                  {joinable && (
                    <button
                      className={`btn btn-primary ${isOpen ? 'btn-sm' : ''}`}
                      style={s.status === 'Live' ? { animation: 'none' } : undefined}
                      onClick={() => {
                        if (isOpen) { setActive(null); return }
                        if (isStaff && s.status === 'Scheduled') goLive(s.id)
                        setActive(s)
                        setTimeout(() => {
                          document.querySelector('[data-jitsi-top]')?.scrollIntoView({ behavior: 'smooth' })
                        }, 100)
                      }}
                    >
                      {isOpen
                        ? <><i className="fa-solid fa-arrow-up" /> Shko tek konferenca</>
                        : <><i className="fa-solid fa-video" /> {isStaff && s.status === 'Scheduled' ? 'Fillo sesionin' : 'Bashkohu'}</>}
                    </button>
                  )}

                  {/* Countdown if not yet joinable */}
                  {!joinable && s.status === 'Scheduled' && minutesUntil > 15 && (
                    <span className="text-xs text-muted">
                      <i className="fa-solid fa-hourglass-half" style={{ marginRight: 4 }} />
                      Hapet {minutesUntil <= 60 ? `në ${minutesUntil} min` : minutesUntil <= 1440 ? `nesër` : fmtDateTime(s.scheduledAt)}
                    </span>
                  )}

                  {/* External link fallback */}
                  {joinable && (
                    <a
                      href={s.joinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                      title="Hap në browser të ri"
                    >
                      <i className="fa-solid fa-arrow-up-right-from-square" />
                    </a>
                  )}

                  {/* Staff: cancel */}
                  {isStaff && s.status === 'Scheduled' && (
                    <button className="btn btn-outline btn-sm" style={{ marginLeft: 'auto', color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={() => cancel(s.id)}>
                      <i className="fa-solid fa-ban" /> Anulo
                    </button>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* ── Create modal ──────────────────────────────────────────────────── */}
      <CreateModal
        open={modal}
        onClose={() => setModal(false)}
        onDone={() => { setModal(false); load() }}
        isAdmin={isAdmin}
        toast={toast}
      />

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.6; transform: scale(1.35); }
        }
      `}</style>
    </div>
  )
}

// ── Create session modal ───────────────────────────────────────────────────────

function CreateModal({ open, onClose, onDone, isAdmin, toast }) {
  const [groups, setGroups]   = useState([])
  const [busy, setBusy]       = useState(false)
  const [f, setF] = useState({ title: '', ageGroupId: '', scheduledAt: '', notes: '' })
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  useEffect(() => {
    if (!open) return
    const fn = isAdmin ? ageGroupsApi.all : ageGroupsApi.mine
    fn().then((gs) => {
      setGroups(gs)
      if (gs.length === 1) setF((x) => ({ ...x, ageGroupId: String(gs[0].id) }))
    }).catch(() => {})
    // Pre-fill time to next round hour
    const now = new Date(); now.setMinutes(0, 0, 0); now.setHours(now.getHours() + 1)
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    setF((x) => ({ ...x, title: '', notes: '', scheduledAt: local }))
  }, [open])

  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      await videoApi.create({
        title: f.title,
        ageGroupId: Number(f.ageGroupId),
        scheduledAt: toIso(f.scheduledAt),
        notes: f.notes || null,
      })
      toast.success('Sesioni u krijua — lojtarët u njoftuan!')
      onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title="Sesion i ri video-konferencë" width={480}>
      <form onSubmit={submit}>
        <div className="field">
          <label className="label">Titulli *</label>
          <input className="input" required placeholder="p.sh. Takimi javore me prindërit" value={f.title} onChange={set('title')} />
        </div>

        <div className="form-row">
          <div className="field">
            <label className="label">Data &amp; ora *</label>
            <input type="datetime-local" className="input" required value={f.scheduledAt} onChange={set('scheduledAt')} />
          </div>
          <div className="field">
            <label className="label">Grupmosha *</label>
            {groups.length === 1 ? (
              <div className="input" style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface-2)' }}>
                <i className="fa-solid fa-layer-group" style={{ color: 'var(--primary)' }} />
                <strong>{groups[0].name}</strong>
              </div>
            ) : (
              <select className="select" required value={f.ageGroupId} onChange={set('ageGroupId')}>
                <option value="">— Zgjidh —</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            )}
          </div>
        </div>

        <div className="field">
          <label className="label">Shënime <span className="text-muted text-xs">(opsionale)</span></label>
          <textarea className="textarea" rows={3} placeholder="Çfarë do të diskutohet..." value={f.notes} onChange={set('notes')} />
        </div>

        {/* Info strip */}
        <div style={{ background: 'var(--primary-50)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginBottom: 16, fontSize: '0.82rem', color: 'var(--primary)', display: 'flex', gap: 8 }}>
          <i className="fa-solid fa-bell" style={{ marginTop: 2, flexShrink: 0 }} />
          <span>Sapo krijohet sesioni, të gjithë lojtarët dhe prindërit e grupmoshës zgjedhur do të marrin <strong>njoftim automatik</strong> me datën dhe orën.</span>
        </div>

        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy
            ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
            : <><i className="fa-solid fa-video" /> Krijo &amp; njofto</>}
        </button>
      </form>
    </Modal>
  )
}
