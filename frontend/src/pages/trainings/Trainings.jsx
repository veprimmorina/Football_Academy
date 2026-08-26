import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { trainingsApi, ageGroupsApi, playersApi, attendanceApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, Modal } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../auth/AuthContext'
import { fmtDateTime, months, toIso } from '../../lib/format'

export default function Trainings() {
  const toast = useToast()
  const navigate = useNavigate()
  const { hasRole } = useAuth()
  const isAdmin   = hasRole('Admin')
  const isTrainer = hasRole('Trainer')
  const isParent  = hasRole('Parent', 'Player')
  const staff     = isAdmin || isTrainer

  const [list, setList] = useState(null)
  const [groups, setGroups] = useState([])
  const [ageGroupId, setAgeGroupId] = useState('')
  const [status, setStatus] = useState('upcoming')
  const [month, setMonth] = useState(String(new Date().getMonth() + 1))
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [modal, setModal] = useState(false)
  const [attendanceBySession, setAttendanceBySession] = useState({})

  const load = () => {
    setList(null)
    if (isParent)        return trainingsApi.mine(status).then(setList)
    if (isTrainer)       return trainingsApi.myGroups(status).then(setList)
    // Admin: varet nga filter
    return trainingsApi.upcoming(ageGroupId || undefined, status).then(setList)
  }

  const loadAttendanceForParent = async () => {
    if (!isParent) return
    try {
      const me = await playersApi.myProfile()
      if (!me?.id) return
      const attendance = await attendanceApi.player(me.id)
      const map = {}
      attendance.forEach((a) => {
        map[a.trainingSessionId] = a.status
      })
      setAttendanceBySession(map)
    } catch {
      setAttendanceBySession({})
    }
  }

  useEffect(() => {
    if (isAdmin)        ageGroupsApi.all().then(setGroups)
    else if (isTrainer) ageGroupsApi.mine().then(setGroups)
  }, [])
  useEffect(() => { load() }, [ageGroupId, status])
  useEffect(() => { loadAttendanceForParent() }, [isParent])

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear()
    const values = new Set([currentYear])
    ;(list || []).forEach((item) => values.add(new Date(item.startTime).getFullYear()))
    return [...values].sort((a, b) => b - a)
  }, [list])

  const filteredList = useMemo(() => {
    if (!list) return null
    return list.filter((item) => {
      const date = new Date(item.startTime)
      const monthMatch = !month || date.getMonth() + 1 === Number(month)
      const yearMatch = !year || date.getFullYear() === Number(year)
      return monthMatch && yearMatch
    })
  }, [list, month, year])

  const cancelTraining = async (t) => {
    try {
      await trainingsApi.update(t.id, {
        title: t.title,
        description: t.description,
        startTime: t.startTime,
        endTime: t.endTime,
        location: t.location,
        focus: t.focus,
        isCancelled: true,
      })
      toast.success('Stërvitja u anulua me sukses.')
      load()
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  const subtitle = isParent
    ? 'Stërvitjet e grupmoshës së fëmijës tuaj'
    : isTrainer
    ? 'Stërvitjet e ekipit tuaj'
    : 'Orari i stërvitjeve të ardhshme'

  return (
    <div>
      <PageHeader title="Stërvitjet" subtitle={subtitle} icon="fa-person-running"
        actions={staff && <button className="btn btn-primary" onClick={() => setModal(true)}><i className="fa-solid fa-plus" /> Stërvitje e re</button>} />

      <div className="flex items-center gap-2 mb-3" style={{ flexWrap: 'wrap' }}>
        <div className="flex items-center gap-1">
          <button className={`btn btn-sm ${status === 'upcoming' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setStatus('upcoming')}>
            <i className="fa-solid fa-clock" /> Të ardhshme
          </button>
          <button className={`btn btn-sm ${status === 'completed' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setStatus('completed')}>
            <i className="fa-solid fa-check" /> Të përfunduara
          </button>
          <button className={`btn btn-sm ${status === 'cancelled' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setStatus('cancelled')}>
            <i className="fa-solid fa-ban" /> Të anuluara
          </button>
        </div>
        {isAdmin && (
          <select className="select" style={{ maxWidth: 220 }} value={ageGroupId} onChange={(e) => setAgeGroupId(e.target.value)}>
            <option value="">Të gjitha grupmoshat</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        )}
        <select className="select" style={{ maxWidth: 180 }} value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">Të gjithë muajt</option>
          {months.map((monthLabel, index) => <option key={monthLabel} value={index + 1}>{monthLabel}</option>)}
        </select>
        <select className="select" style={{ maxWidth: 140 }} value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">Të gjitha vitet</option>
          {yearOptions.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </div>

      {!list ? <Spinner /> : filteredList.length === 0 ? (
        <EmptyState icon="fa-person-running" title="Pa stërvitje të planifikuara" hint={staff ? 'Krijo stërvitjen e parë.' : ''} />
      ) : (
        <div className="grid grid-3">
          {filteredList.map((t) => (
            <div
              key={t.id}
              className="card card-hover"
              style={{
                cursor: 'pointer',
                position: 'relative',
                overflow: 'hidden',
                background: 'linear-gradient(140deg, rgba(24, 45, 88, 0.88), rgba(28,127,79,0.82))',
                color: '#fff',
              }}
              onClick={() => navigate(`/app/trainings/${t.id}`)}
            >
              <div style={{ position: 'absolute', right: -14, bottom: -18, fontSize: 96, opacity: 0.14, pointerEvents: 'none' }}>
                <i className="fa-solid fa-traffic-cone" />
              </div>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, background: 'linear-gradient(180deg, rgba(6,18,47,0.10), rgba(6,18,47,0.34))', pointerEvents: 'none' }} />
              <div style={{ position: 'relative' }}>
              <div className="flex items-center justify-between mb-1">
                <span className="badge" style={{ background: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.32)' }}>{t.ageGroupName}</span>
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.92)' }}>{t.confirmedCount} ✓ / {t.declinedCount} ✗</span>
              </div>
              {t.isCancelled && <span className="badge" style={{ background: 'rgba(220,38,38,0.25)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)', marginBottom: 6 }}><i className="fa-solid fa-ban" /> E anuluar</span>}
              <h3 style={{ fontSize: '1.05rem' }}>{t.title}</h3>
              <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.95)' }}><i className="fa-solid fa-clock" /> {fmtDateTime(t.startTime)}</p>
              <p className="text-sm" style={{ color: 'rgba(255,255,255,0.90)' }}><i className="fa-solid fa-location-dot" /> {t.location}</p>
              {isParent && !t.isCancelled && attendanceBySession[t.id] && (
                <span
                  className="badge mt-2"
                  style={{
                    background: attendanceBySession[t.id] === 'Present' || attendanceBySession[t.id] === 'Late' ? 'rgba(34,197,94,0.28)' : 'rgba(220,38,38,0.28)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.35)',
                  }}
                >
                  <i className={`fa-solid ${attendanceBySession[t.id] === 'Present' || attendanceBySession[t.id] === 'Late' ? 'fa-check' : 'fa-xmark'}`} />
                  {attendanceBySession[t.id] === 'Present' || attendanceBySession[t.id] === 'Late' ? ' Ishte prezent' : ' Nuk ishte prezent'}
                </span>
              )}
              {t.focus && <span className="badge mt-2" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}><i className="fa-solid fa-bullseye" /> {t.focus}</span>}

              {staff && !t.isCancelled && new Date(t.startTime) > new Date() && (
                <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                  <button className="btn btn-sm" style={{ background: 'rgba(220,38,38,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)' }} onClick={() => cancelTraining(t)}>
                    <i className="fa-solid fa-ban" /> Anulo stërvitjen
                  </button>
                </div>
              )}
              </div>
            </div>
          ))}
        </div>
      )}

      <TrainingModal open={modal} groups={groups} onClose={() => setModal(false)} onDone={() => { setModal(false); load() }} toast={toast} />
    </div>
  )
}

function TrainingModal({ open, groups, onClose, onDone, toast }) {
  const emptyForm = { title: 'Stërvitje', description: '', startTime: '', endTime: '', location: 'Stadiumi i qytetit', focus: '', ageGroupId: '' }
  const [f, setF] = useState(emptyForm)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  // Kur hapet modal-i, nëse trajneri ka vetëm një grupmoshë — auto-zgjidhë atë.
  useEffect(() => {
    if (open) {
      const defaultGroup = groups.length === 1 ? String(groups[0].id) : ''
      setF({ ...emptyForm, ageGroupId: defaultGroup })
    }
  }, [open, groups])

  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      await trainingsApi.create({
        ...f,
        startTime: toIso(f.startTime),
        endTime: toIso(f.endTime || f.startTime),
        ageGroupId: Number(f.ageGroupId),
      })
      toast.success('Stërvitja u krijua dhe njoftimet u dërguan.')
      onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  const onlyOneGroup = groups.length === 1

  return (
    <Modal open={open} onClose={onClose} title="Stërvitje e re">
      <form onSubmit={submit}>
        <div className="field">
          <label className="label">Titulli *</label>
          <input className="input" required value={f.title} onChange={set('title')} />
        </div>
        <div className="form-row">
          <div className="field">
            <label className="label">Fillimi *</label>
            <input type="datetime-local" className="input" required value={f.startTime} onChange={set('startTime')} />
          </div>
          <div className="field">
            <label className="label">Mbarimi</label>
            <input type="datetime-local" className="input" value={f.endTime} onChange={set('endTime')} />
          </div>
        </div>
        <div className="form-row">
          <div className="field">
            <label className="label">Grupmosha *</label>
            {onlyOneGroup ? (
              // Trajneri ka vetëm një grupmoshë — shfaq si tekst, jo dropdown
              <div className="input" style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface-2)' }}>
                <i className="fa-solid fa-layer-group" style={{ color: 'var(--primary)' }} />
                <strong>{groups[0].name}</strong>
                <span className="text-muted text-sm">({groups[0].playerCount} lojtarë)</span>
              </div>
            ) : (
              <select className="select" required value={f.ageGroupId} onChange={set('ageGroupId')}>
                <option value="">— Zgjidh —</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            )}
          </div>
          <div className="field">
            <label className="label">Fokusi</label>
            <input className="input" value={f.focus} onChange={set('focus')} placeholder="p.sh. Finalizim" />
          </div>
        </div>
        <div className="field">
          <label className="label">Vendndodhja *</label>
          <input className="input" required value={f.location} onChange={set('location')} />
        </div>
        <div className="field">
          <label className="label">Përshkrimi</label>
          <textarea className="textarea" value={f.description} onChange={set('description')} />
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? '...' : 'Krijo stërvitjen'}
        </button>
      </form>
    </Modal>
  )
}
