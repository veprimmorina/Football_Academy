import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usersApi, authApi, ageGroupsApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, Modal, StatusBadge } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { initials } from '../../lib/format'

const roleLabels = { Admin: 'Administrator', Trainer: 'Trajner', Parent: 'Prind', Player: 'Lojtar' }
const TABS = ['Trainer', 'Parent', 'Admin']

export default function Users() {
  const toast = useToast()
  const [tab, setTab] = useState('Trainer')
  const [list, setList] = useState(null)
  const [groups, setGroups] = useState([])
  const [modal, setModal] = useState(false)
  const [photoTarget, setPhotoTarget] = useState(null) // { id, fullName, photoUrl }

  const load = () => { setList(null); usersApi.byRole(tab).then(setList) }
  useEffect(load, [tab])
  useEffect(() => { ageGroupsApi.all().then(setGroups) }, [])

  const trainerGroup = (userId) => groups.find((g) => g.headCoachUserId === userId)

  const handlePhotoUploaded = (userId, photoUrl) => {
    setList((prev) => prev?.map((u) => u.id === userId ? { ...u, photoUrl } : u))
    setPhotoTarget(null)
    toast.success('Foto u ndryshua me sukses!')
  }

  return (
    <div>
      <PageHeader
        title="Përdoruesit"
        subtitle="Menaxho llogaritë, rolet dhe fotografitë"
        icon="fa-user-gear"
        actions={
          <button className="btn btn-primary" onClick={() => setModal(true)}>
            <i className="fa-solid fa-user-plus" /> Përdorues i ri
          </button>
        }
      />

      <div className="flex gap-1 mb-3">
        {TABS.map((t) => (
          <button key={t} className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab(t)}>
            {roleLabels[t]}
          </button>
        ))}
      </div>

      {!list ? <Spinner /> : list.length === 0 ? (
        <EmptyState icon="fa-users" title={`Pa ${roleLabels[tab].toLowerCase()}`} />
      ) : (
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 56 }}>Foto</th>
                <th>Emri</th>
                <th>Email</th>
                <th>Telefoni</th>
                {tab === 'Trainer' && <th>Grupmosha</th>}
                <th>Statusi</th>
                <th style={{ width: 80 }}></th>
              </tr>
            </thead>
            <tbody>
              {list.map((u) => {
                const group = tab === 'Trainer' ? trainerGroup(u.id) : null
                return (
                  <tr key={u.id}>
                    <td>
                      <div style={{ position: 'relative', width: 38, height: 38 }}>
                        {u.photoUrl
                          ? <img src={u.photoUrl} style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border)' }} alt={u.fullName} />
                          : <div className="avatar" style={{ width: 38, height: 38, fontSize: '0.9rem' }}>{initials(u.fullName)}</div>}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                    <td>{u.email}</td>
                    <td>{u.phone || '—'}</td>
                    {tab === 'Trainer' && (
                      <td>
                        {group
                          ? <span className="badge badge-blue"><i className="fa-solid fa-layer-group" /> {group.name}</span>
                          : <span className="badge badge-gray">Pa grupmoshë</span>}
                      </td>
                    )}
                    <td>
                      <StatusBadge label={u.isActive ? 'Aktiv' : 'Joaktiv'} tone={u.isActive ? 'green' : 'gray'} />
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost btn-sm"
                        title="Ndrro foton e profilit"
                        onClick={() => setPhotoTarget(u)}
                        style={{ color: 'var(--primary)' }}
                      >
                        <i className="fa-solid fa-camera" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <UserModal
        open={modal}
        groups={groups}
        onClose={() => setModal(false)}
        onDone={() => { setModal(false); load(); ageGroupsApi.all().then(setGroups) }}
        toast={toast}
      />

      <PhotoModal
        user={photoTarget}
        onClose={() => setPhotoTarget(null)}
        onDone={handlePhotoUploaded}
        toast={toast}
      />
    </div>
  )
}

// ─── Photo upload modal ───────────────────────────────────────────────────────

function PhotoModal({ user, onClose, onDone, toast }) {
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)
  const [file, setFile] = useState(null)
  const inputRef = useRef(null)

  // Reset when user changes
  useEffect(() => { setPreview(null); setFile(null) }, [user])

  const handleFile = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    const reader = new FileReader()
    reader.onload = (ev) => setPreview(ev.target.result)
    reader.readAsDataURL(f)
  }

  const handleUpload = async () => {
    if (!file || !user) return
    setBusy(true)
    try {
      const res = await authApi.uploadUserPhoto(user.id, file)
      onDone(user.id, res.photoUrl)
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  if (!user) return null

  const displayPhoto = preview || user.photoUrl

  return (
    <Modal open={!!user} onClose={onClose} title={`Foto — ${user.fullName}`} width={380}>
      <div style={{ textAlign: 'center' }}>
        {/* Current / preview photo */}
        <div style={{ marginBottom: 16 }}>
          {displayPhoto
            ? <img src={displayPhoto} alt={user.fullName} style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--border)', margin: '0 auto' }} />
            : <div className="avatar" style={{ width: 120, height: 120, fontSize: '2.2rem', margin: '0 auto' }}>{initials(user.fullName)}</div>}
        </div>

        {/* File chooser */}
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={handleFile} />

        <AnimatePresence mode="wait">
          {!file ? (
            <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <button
                className="btn btn-primary"
                onClick={() => inputRef.current?.click()}
                style={{ marginBottom: 8 }}
              >
                <i className="fa-solid fa-image" /> Zgjidh fotografi
              </button>
              <p className="text-xs text-muted">JPG, PNG, WEBP — max 5 MB</p>
            </motion.div>
          ) : (
            <motion.div key="confirm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="flex items-center justify-center gap-2" style={{ flexWrap: 'wrap' }}>
                <button
                  className="btn btn-primary"
                  onClick={handleUpload}
                  disabled={busy}
                >
                  {busy ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Duke ngarkuar...</> : <><i className="fa-solid fa-upload" /> Ngarko foton</>}
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={() => { setFile(null); setPreview(null) }}
                  disabled={busy}
                >
                  Ndrysho
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  )
}

// ─── Create user modal ────────────────────────────────────────────────────────

function UserModal({ open, groups, onClose, onDone, toast }) {
  const empty = { fullName: '', email: '', phone: '', password: '', role: 'Trainer', ageGroupId: '' }
  const [f, setF] = useState(empty)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  useEffect(() => { if (open) setF(empty) }, [open])

  const freeGroups = groups.filter((g) => !g.headCoachUserId || g.id === Number(f.ageGroupId))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const created = await authApi.createUser({
        fullName: f.fullName,
        email: f.email,
        phone: f.phone,
        password: f.password,
        role: f.role,
      })

      if (f.role === 'Trainer' && f.ageGroupId) {
        const userId = created?.userId ?? created?.id ?? created
        if (userId) {
          await ageGroupsApi.assignTrainer(Number(f.ageGroupId), userId)
        }
      }

      toast.success(
        f.role === 'Trainer' && f.ageGroupId
          ? 'Trajneri u krijua dhe u caktua tek grupmoshja.'
          : 'Përdoruesi u krijua.'
      )
      onDone()
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Përdorues i ri" width={520}>
      <form onSubmit={submit}>
        <div className="field">
          <label className="label">Emri i plotë *</label>
          <input className="input" required value={f.fullName} onChange={set('fullName')} placeholder="p.sh. Agron Berisha" />
        </div>

        <div className="form-row">
          <div className="field">
            <label className="label">Email *</label>
            <input type="email" className="input" required value={f.email} onChange={set('email')} placeholder="email@shembull.com" />
          </div>
          <div className="field">
            <label className="label">Telefoni</label>
            <input className="input" value={f.phone} onChange={set('phone')} placeholder="044 ..." />
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label className="label">Fjalëkalimi *</label>
            <input type="text" className="input" required minLength={6} value={f.password} onChange={set('password')} placeholder="min. 6 karaktere" />
          </div>
          <div className="field">
            <label className="label">Roli</label>
            <select className="select" value={f.role} onChange={set('role')}>
              <option value="Trainer">Trajner</option>
              <option value="Admin">Administrator</option>
              <option value="Parent">Prind</option>
            </select>
          </div>
        </div>

        {f.role === 'Trainer' && (
          <div className="field">
            <label className="label">Grupmosha <span className="text-muted">(caktohet menjëherë)</span></label>
            {freeGroups.length === 0 ? (
              <div className="card" style={{ background: 'var(--warning-bg)', border: '1px solid var(--warning)', padding: 12 }}>
                <p className="text-sm">
                  <i className="fa-solid fa-triangle-exclamation" style={{ color: 'var(--warning)' }} />{' '}
                  Të gjitha grupmoshat kanë trajner. Mund ta ndërroni nga faqja <strong>Grupmoshat</strong>.
                </p>
              </div>
            ) : (
              <>
                <select className="select" value={f.ageGroupId} onChange={set('ageGroupId')}>
                  <option value="">— Zgjidh grupmoshën —</option>
                  {freeGroups.map((g) => (
                    <option key={g.id} value={g.id}>{g.name} ({g.playerCount} lojtarë)</option>
                  ))}
                </select>
                <p className="text-xs text-muted mt-1">
                  Trajneri do të caktohet si trajner kryesor i kësaj grupmosheje.
                </p>
              </>
            )}
          </div>
        )}

        {f.role === 'Trainer' && f.ageGroupId && (
          <div className="card mb-2" style={{ background: 'var(--primary-50)', border: '1px solid var(--primary-lighter)', padding: 12 }}>
            <p className="text-sm">
              <i className="fa-solid fa-circle-check" style={{ color: 'var(--primary)' }} />{' '}
              <strong>{f.fullName || 'Trajneri'}</strong> do të krijohet dhe do të caktohet si trajner i{' '}
              <strong>{groups.find((g) => g.id === Number(f.ageGroupId))?.name}</strong>.
            </p>
          </div>
        )}

        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy
            ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
            : <><i className="fa-solid fa-user-plus" /> Krijo përdoruesin</>}
        </button>
      </form>
    </Modal>
  )
}
