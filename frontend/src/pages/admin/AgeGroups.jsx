import { useEffect, useState } from 'react'
import { ageGroupsApi, usersApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, Modal } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'

export default function AgeGroups() {
  const toast = useToast()
  const [list, setList] = useState(null)
  const [trainers, setTrainers] = useState([])
  const [modal, setModal] = useState(null)        // null | {} | group
  const [assignModal, setAssignModal] = useState(null) // group

  const load = () => ageGroupsApi.all().then(setList)
  useEffect(() => {
    load()
    usersApi.byRole('Trainer').then(setTrainers).catch(() => setTrainers([]))
  }, [])

  const remove = async (g) => {
    if (!confirm(`Fshij grupmoshën "${g.name}"?`)) return
    try { await ageGroupsApi.remove(g.id); toast.success('U fshi.'); load() }
    catch (err) { toast.error(apiError(err)) }
  }

  const trainerName = (userId) => trainers.find((t) => t.id === userId)?.fullName

  if (!list) return <Spinner />
  return (
    <div>
      <PageHeader
        title="Grupmoshat"
        subtitle="Organizo ekipet dhe cakto trajnerë"
        icon="fa-layer-group"
        actions={
          <button className="btn btn-primary" onClick={() => setModal({})}>
            <i className="fa-solid fa-plus" /> Grupmoshë e re
          </button>
        }
      />

      {list.length === 0 ? <EmptyState icon="fa-layer-group" title="Pa grupmosha" /> : (
        <div className="grid grid-3">
          {list.map((g) => (
            <div key={g.id} className="card card-hover">
              {/* Header */}
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-head" style={{ fontSize: '1.4rem', color: 'var(--primary)' }}>{g.name}</h3>
                <div className="flex gap-1">
                  <button className="btn btn-ghost btn-sm" onClick={() => setModal(g)} title="Edito">
                    <i className="fa-solid fa-pen" />
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => remove(g)} title="Fshij">
                    <i className="fa-solid fa-trash" style={{ color: 'var(--danger)' }} />
                  </button>
                </div>
              </div>

              <p className="text-muted text-sm mb-2">{g.description || 'Pa përshkrim'}</p>

              <div className="flex items-center gap-1 mb-3" style={{ flexWrap: 'wrap' }}>
                <span className="badge badge-blue">
                  <i className="fa-solid fa-users" /> {g.playerCount} lojtarë
                </span>
                {g.minBirthYear && (
                  <span className="badge badge-gray">{g.minBirthYear}–{g.maxBirthYear}</span>
                )}
              </div>

              {/* Trainer assignment */}
              <div
                className="flex items-center justify-between"
                style={{ padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center gap-1">
                  <i className="fa-solid fa-whistle" style={{ color: g.headCoachUserId ? 'var(--primary)' : 'var(--text-muted)' }} />
                  <div>
                    <div className="text-xs text-muted">Trajneri</div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', color: g.headCoachUserId ? 'var(--text-h)' : 'var(--text-muted)' }}>
                      {g.headCoachUserId ? (trainerName(g.headCoachUserId) || 'E ngarkuar...') : 'Pa trajner'}
                    </div>
                  </div>
                </div>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setAssignModal(g)}
                >
                  <i className="fa-solid fa-user-tie" /> Cakto
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <GroupModal
        data={modal}
        onClose={() => setModal(null)}
        onDone={() => { setModal(null); load() }}
        toast={toast}
      />

      <AssignTrainerModal
        group={assignModal}
        trainers={trainers}
        onClose={() => setAssignModal(null)}
        onDone={() => { setAssignModal(null); load() }}
        toast={toast}
      />
    </div>
  )
}

// ─── Create/Edit age group modal ─────────────────────────────────────────────

function GroupModal({ data, onClose, onDone, toast }) {
  const [f, setF] = useState({ name: '', minBirthYear: '', maxBirthYear: '', description: '' })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (data) setF({
      name: data.name || '',
      minBirthYear: data.minBirthYear || '',
      maxBirthYear: data.maxBirthYear || '',
      description: data.description || '',
    })
  }, [data])

  if (!data) return null

  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    const payload = {
      name: f.name,
      minBirthYear: f.minBirthYear ? Number(f.minBirthYear) : null,
      maxBirthYear: f.maxBirthYear ? Number(f.maxBirthYear) : null,
      description: f.description,
      headCoachUserId: data.headCoachUserId || null,
    }
    try {
      if (data.id) await ageGroupsApi.update(data.id, payload)
      else await ageGroupsApi.create(payload)
      toast.success('U ruajt.'); onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  return (
    <Modal open={!!data} onClose={onClose} title={data.id ? 'Edito grupmoshën' : 'Grupmoshë e re'} width={460}>
      <form onSubmit={submit}>
        <div className="field">
          <label className="label">Emri *</label>
          <input className="input" required placeholder="p.sh. U-13" value={f.name}
            onChange={(e) => setF((x) => ({ ...x, name: e.target.value }))} />
        </div>
        <div className="form-row">
          <div className="field">
            <label className="label">Viti min. i lindjes</label>
            <input type="number" className="input" value={f.minBirthYear}
              onChange={(e) => setF((x) => ({ ...x, minBirthYear: e.target.value }))} />
          </div>
          <div className="field">
            <label className="label">Viti maks. i lindjes</label>
            <input type="number" className="input" value={f.maxBirthYear}
              onChange={(e) => setF((x) => ({ ...x, maxBirthYear: e.target.value }))} />
          </div>
        </div>
        <div className="field">
          <label className="label">Përshkrimi</label>
          <textarea className="textarea" value={f.description}
            onChange={(e) => setF((x) => ({ ...x, description: e.target.value }))} />
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? '...' : 'Ruaj'}</button>
      </form>
    </Modal>
  )
}

// ─── Assign trainer modal ─────────────────────────────────────────────────────

function AssignTrainerModal({ group, trainers, onClose, onDone, toast }) {
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (group) setSelected(group.headCoachUserId || '')
  }, [group])

  if (!group) return null

  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      await ageGroupsApi.assignTrainer(group.id, selected || null)
      toast.success(selected
        ? `Trajneri u caktua për grupmoshën ${group.name}.`
        : `Trajneri u hoq nga grupmoshja ${group.name}.`)
      onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  return (
    <Modal open={!!group} onClose={onClose} title={`Cakto trajnerin — ${group.name}`} width={440}>
      <form onSubmit={submit}>
        <div className="field">
          <label className="label">Trajneri</label>
          {trainers.length === 0 ? (
            <p className="text-muted text-sm">
              Nuk ka trajnerë të regjistruar. Krijo trajnerë tek{' '}
              <strong>Përdoruesit → Trajner</strong>.
            </p>
          ) : (
            <>
              <select
                className="select"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                <option value="">— Pa trajner —</option>
                {trainers.map((t) => (
                  <option key={t.id} value={t.id}>{t.fullName} ({t.email})</option>
                ))}
              </select>
              <p className="text-xs text-muted mt-1">
                Trajneri do të marrë njoftime për stërvitjet dhe ndeshjet e kësaj grupmosheje.
                Prindërit mund të dërgojnë mesazhe direkt tek ky trajner.
              </p>
            </>
          )}
        </div>

        <div className="flex gap-1">
          <button className="btn btn-primary" disabled={busy || trainers.length === 0}>
            {busy ? '...' : <><i className="fa-solid fa-user-check" /> Ruaj</>}
          </button>
          {selected && (
            <button type="button" className="btn btn-outline" disabled={busy}
              onClick={() => setSelected('')}>
              <i className="fa-solid fa-user-minus" /> Hiq trajnerin
            </button>
          )}
        </div>
      </form>
    </Modal>
  )
}
