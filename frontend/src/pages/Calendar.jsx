import { useEffect, useState } from 'react'
import { calendarApi, ageGroupsApi } from '../api/endpoints'
import { apiError } from '../api/client'
import { Spinner, PageHeader, EmptyState, Modal } from '../components/ui/Common'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../auth/AuthContext'
import { fmtTime, toIso, months } from '../lib/format'

const typeMeta = {
  Training: { icon: 'fa-person-running', color: '#1faa59', label: 'Stërvitje' },
  Match: { icon: 'fa-futbol', color: '#0a2a6b', label: 'Ndeshje' },
  Tournament: { icon: 'fa-trophy', color: '#f5b301', label: 'Turne' },
  Special: { icon: 'fa-star', color: '#8e44ad', label: 'Event' },
}

export default function Calendar() {
  const toast = useToast()
  const { hasRole } = useAuth()
  const staff = hasRole('Admin', 'Trainer')
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() } })
  const [events, setEvents] = useState(null)
  const [modal, setModal] = useState(false)
  const [groups, setGroups] = useState([])

  const load = () => {
    const from = new Date(cursor.y, cursor.m, 1).toISOString()
    const to = new Date(cursor.y, cursor.m + 1, 0, 23, 59).toISOString()
    setEvents(null)
    calendarApi.feed(from, to).then(setEvents)
  }
  useEffect(() => { ageGroupsApi.all().then(setGroups) }, [])
  useEffect(load, [cursor])

  const move = (d) => setCursor((c) => { const nm = c.m + d; return { y: c.y + Math.floor(nm / 12), m: ((nm % 12) + 12) % 12 } })

  const grouped = {}
  ;(events || []).forEach((e) => { const k = new Date(e.startTime).toDateString(); (grouped[k] ||= []).push(e) })

  return (
    <div>
      <PageHeader title="Kalendari" subtitle="Stërvitje, ndeshje dhe evente" icon="fa-calendar-days"
        actions={staff && <button className="btn btn-primary" onClick={() => setModal(true)}><i className="fa-solid fa-plus" /> Event i ri</button>} />

      <div className="flex items-center justify-between mb-3">
        <button className="btn btn-outline btn-sm" onClick={() => move(-1)}><i className="fa-solid fa-chevron-left" /></button>
        <h2 className="font-head" style={{ fontSize: '1.3rem' }}>{months[cursor.m]} {cursor.y}</h2>
        <button className="btn btn-outline btn-sm" onClick={() => move(1)}><i className="fa-solid fa-chevron-right" /></button>
      </div>

      {!events ? <Spinner /> : events.length === 0 ? <EmptyState icon="fa-calendar-xmark" title="Pa evente këtë muaj" /> : (
        <div className="flex-col gap-2">
          {Object.entries(grouped).map(([day, evs]) => (
            <div key={day} className="card">
              <h3 className="text-sm mb-2" style={{ color: 'var(--primary)' }}>{new Date(day).toLocaleDateString('sq-AL', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
              {evs.map((e, i) => {
                const t = typeMeta[e.type] || typeMeta.Special
                return (
                  <div key={i} className="flex items-center gap-2" style={{ padding: '8px 0', borderTop: i ? '1px solid var(--border)' : 'none' }}>
                    <div className="stat-icon" style={{ background: t.color, width: 40, height: 40, fontSize: '0.95rem' }}><i className={`fa-solid ${t.icon}`} /></div>
                    <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{e.title}</div>{e.location && <div className="text-xs text-muted">{e.location}</div>}</div>
                    <span className="text-sm text-muted">{fmtTime(e.startTime)}</span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}

      <EventModal open={modal} groups={groups} onClose={() => setModal(false)} onDone={() => { setModal(false); load() }} toast={toast} />
    </div>
  )
}

function EventModal({ open, groups, onClose, onDone, toast }) {
  const [f, setF] = useState({ title: '', type: 'Special', startTime: '', endTime: '', location: '', ageGroupId: '', description: '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try { await calendarApi.create({ ...f, startTime: toIso(f.startTime), endTime: f.endTime ? toIso(f.endTime) : null, allDay: false, ageGroupId: f.ageGroupId ? Number(f.ageGroupId) : null }); toast.success('Eventi u shtua.'); onDone() }
    catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title="Event i ri">
      <form onSubmit={submit}>
        <div className="field"><label className="label">Titulli *</label><input className="input" required value={f.title} onChange={set('title')} /></div>
        <div className="form-row">
          <div className="field"><label className="label">Lloji</label><select className="select" value={f.type} onChange={set('type')}><option value="Special">Event</option><option value="Tournament">Turne</option></select></div>
          <div className="field"><label className="label">Grupmosha</label><select className="select" value={f.ageGroupId} onChange={set('ageGroupId')}><option value="">E gjithë akademia</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
        </div>
        <div className="form-row">
          <div className="field"><label className="label">Fillimi *</label><input type="datetime-local" className="input" required value={f.startTime} onChange={set('startTime')} /></div>
          <div className="field"><label className="label">Mbarimi</label><input type="datetime-local" className="input" value={f.endTime} onChange={set('endTime')} /></div>
        </div>
        <div className="field"><label className="label">Vendndodhja</label><input className="input" value={f.location} onChange={set('location')} /></div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? '...' : 'Shto eventin'}</button>
      </form>
    </Modal>
  )
}
