import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { trainingsApi, ageGroupsApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, Modal } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../auth/AuthContext'
import { fmtDateTime, toIso } from '../../lib/format'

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
  const [modal, setModal] = useState(false)

  const load = () => {
    setList(null)
    if (isParent)        return trainingsApi.mine().then(setList)
    if (isTrainer)       return trainingsApi.myGroups().then(setList)
    // Admin: varet nga filter
    return trainingsApi.upcoming(ageGroupId || undefined).then(setList)
  }

  useEffect(() => {
    if (isAdmin)        ageGroupsApi.all().then(setGroups)
    else if (isTrainer) ageGroupsApi.mine().then(setGroups)
  }, [])
  useEffect(() => { load() }, [ageGroupId])

  const subtitle = isParent
    ? 'Stërvitjet e grupmoshës së fëmijës tuaj'
    : isTrainer
    ? 'Stërvitjet e ekipit tuaj'
    : 'Orari i stërvitjeve të ardhshme'

  return (
    <div>
      <PageHeader title="Stërvitjet" subtitle={subtitle} icon="fa-person-running"
        actions={staff && <button className="btn btn-primary" onClick={() => setModal(true)}><i className="fa-solid fa-plus" /> Stërvitje e re</button>} />

      {/* Filter me grupmoshë vetëm për Admin */}
      {isAdmin && (
        <select className="select mb-3" style={{ maxWidth: 220 }} value={ageGroupId} onChange={(e) => setAgeGroupId(e.target.value)}>
          <option value="">Të gjitha grupmoshat</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      )}

      {!list ? <Spinner /> : list.length === 0 ? (
        <EmptyState icon="fa-person-running" title="Pa stërvitje të planifikuara" hint={staff ? 'Krijo stërvitjen e parë.' : ''} />
      ) : (
        <div className="grid grid-3">
          {list.map((t) => (
            <div key={t.id} className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => navigate(`/app/trainings/${t.id}`)}>
              <div className="flex items-center justify-between mb-1">
                <span className="badge badge-blue">{t.ageGroupName}</span>
                <span className="text-xs text-muted">{t.confirmedCount} ✓ / {t.declinedCount} ✗</span>
              </div>
              <h3 style={{ fontSize: '1.05rem' }}>{t.title}</h3>
              <p className="text-sm text-muted mt-1"><i className="fa-solid fa-clock" /> {fmtDateTime(t.startTime)}</p>
              <p className="text-sm text-muted"><i className="fa-solid fa-location-dot" /> {t.location}</p>
              {t.focus && <span className="badge badge-gold mt-2"><i className="fa-solid fa-bullseye" /> {t.focus}</span>}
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
