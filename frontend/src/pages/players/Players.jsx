import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { playersApi, ageGroupsApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, Modal, StatusBadge } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../auth/AuthContext'
import { positionLabels, positionOptions, statusLabels, footLabels, initials, toIso } from '../../lib/format'

const statusTone = { Active: 'green', Inactive: 'gray', Injured: 'red', OnLoan: 'amber' }

export default function Players() {
  const toast = useToast()
  const navigate = useNavigate()
  const { hasRole } = useAuth()
  const isTrainer = hasRole('Trainer') && !hasRole('Admin')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [groups, setGroups] = useState([])
  const [search, setSearch] = useState('')
  const [ageGroupId, setAgeGroupId] = useState('')
  const [modal, setModal] = useState(false)

  const load = () => {
    setLoading(true)
    playersApi.paged({ search: search || undefined, ageGroupId: ageGroupId || undefined, pageSize: 100 })
      .then(setData).finally(() => setLoading(false))
  }
  useEffect(() => {
    const api = isTrainer ? ageGroupsApi.mine() : ageGroupsApi.all()
    api.then(setGroups)
  }, [isTrainer])
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t) }, [search, ageGroupId])

  return (
    <div>
      <PageHeader title="Lojtarët" subtitle="Menaxho profilet e lojtarëve" icon="fa-users"
        actions={<button className="btn btn-primary" onClick={() => setModal(true)}><i className="fa-solid fa-plus" /> Lojtar i ri</button>} />

      <div className="flex gap-1 mb-3" style={{ flexWrap: 'wrap' }}>
        <input className="input" style={{ maxWidth: 280 }} placeholder="Kërko sipas emrit..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="select" style={{ maxWidth: 200 }} value={ageGroupId} onChange={(e) => setAgeGroupId(e.target.value)}>
          <option value="">Të gjitha grupmoshat</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </div>

      {loading ? <Spinner /> : !data?.items?.length ? (
        <EmptyState icon="fa-user-plus" title="Nuk ka lojtarë" hint="Shto lojtarin e parë ose aprovo një aplikim." />
      ) : (
        <div className="grid grid-4">
          {data.items.map((p, i) => (
            <motion.div key={p.id}
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}
              style={{ cursor: 'pointer', borderRadius: 'var(--radius)', overflow: 'hidden', boxShadow: 'var(--shadow)', background: 'var(--surface)', transition: 'transform 0.18s, box-shadow 0.18s' }}
              onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = 'var(--shadow-lg)' }}
              onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'var(--shadow)' }}
              onClick={() => navigate(`/app/players/${p.id}`)}>

              {/* Photo section */}
              <div style={{ position: 'relative', height: 160, background: 'linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 100%)', overflow: 'hidden' }}>
                {p.photoUrl
                  ? <img src={p.photoUrl} alt={p.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }} />
                  : <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
                      <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'grid', placeItems: 'center', fontSize: '1.6rem', fontWeight: 800, color: '#fff', fontFamily: 'var(--font-head)' }}>
                        {initials(p.fullName)}
                      </div>
                    </div>}
                {/* Jersey number badge */}
                {p.jerseyNumber && (
                  <div style={{ position: 'absolute', top: 8, left: 10, background: 'var(--gold)', color: 'var(--primary-dark)', borderRadius: 6, fontWeight: 800, fontSize: '0.78rem', padding: '2px 7px', fontFamily: 'var(--font-head)' }}>
                    #{p.jerseyNumber}
                  </div>
                )}
                {/* Status dot */}
                <div style={{ position: 'absolute', top: 8, right: 10 }}>
                  <StatusBadge label={statusLabels[p.status]} tone={statusTone[p.status]} />
                </div>
              </div>

              {/* Info section */}
              <div style={{ padding: '12px 14px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-h)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.fullName}</div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted">{positionLabels[p.position]}</span>
                  <span className="text-xs text-muted" style={{ fontWeight: 600 }}>{p.ageGroupName} · {p.age}v</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <PlayerModal open={modal} groups={groups} onClose={() => setModal(false)}
        onDone={() => { setModal(false); load() }} toast={toast} />
    </div>
  )
}

const emptyPlayer = { firstName: '', lastName: '', dateOfBirth: '', position: 'CentralMidfielder', dominantFoot: 'Right', ageGroupId: '', jerseyNumber: '', nationality: 'Kosovë' }

function PlayerModal({ open, groups, onClose, onDone, toast }) {
  const [form, setForm] = useState(emptyPlayer)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await playersApi.create({
        ...form, dateOfBirth: toIso(form.dateOfBirth),
        ageGroupId: Number(form.ageGroupId), jerseyNumber: form.jerseyNumber ? Number(form.jerseyNumber) : null,
      })
      toast.success('Lojtari u shtua.')
      setForm(emptyPlayer); onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title="Lojtar i ri">
      <form onSubmit={submit}>
        <div className="form-row">
          <div className="field"><label className="label">Emri *</label><input className="input" required value={form.firstName} onChange={set('firstName')} /></div>
          <div className="field"><label className="label">Mbiemri *</label><input className="input" required value={form.lastName} onChange={set('lastName')} /></div>
        </div>
        <div className="form-row">
          <div className="field"><label className="label">Datëlindja *</label><input type="date" className="input" required value={form.dateOfBirth} onChange={set('dateOfBirth')} /></div>
          <div className="field"><label className="label">Grupmosha *</label>
            <select className="select" required value={form.ageGroupId} onChange={set('ageGroupId')}>
              <option value="">— Zgjidh —</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select></div>
        </div>
        <div className="form-row">
          <div className="field"><label className="label">Pozita</label>
            <select className="select" value={form.position} onChange={set('position')}>{positionOptions.map((p) => <option key={p} value={p}>{positionLabels[p]}</option>)}</select></div>
          <div className="field"><label className="label">Këmba dominante</label>
            <select className="select" value={form.dominantFoot} onChange={set('dominantFoot')}>{Object.entries(footLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        </div>
        <div className="form-row">
          <div className="field"><label className="label">Numri i fanellës</label><input type="number" className="input" value={form.jerseyNumber} onChange={set('jerseyNumber')} /></div>
          <div className="field"><label className="label">Kombësia</label><input className="input" value={form.nationality} onChange={set('nationality')} /></div>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Duke ruajtur...' : 'Shto lojtarin'}</button>
      </form>
    </Modal>
  )
}
