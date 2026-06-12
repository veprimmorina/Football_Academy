import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { seasonsApi } from '../../api/endpoints'
import { useToast } from '../../components/ui/Toast'
import { apiError } from '../../api/client'

export default function Seasons() {
  const toast = useToast()
  const [seasons, setSeasons] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', startYear: new Date().getFullYear(), endYear: new Date().getFullYear() + 1 })
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    seasonsApi.all().then(setSeasons).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return toast.error('Emri i sezonit është i detyrueshëm.')
    setSaving(true)
    try {
      await seasonsApi.create({ name: form.name, startYear: Number(form.startYear), endYear: Number(form.endYear) })
      toast.success('Sezoni u krijua!')
      setShowForm(false)
      setForm({ name: '', startYear: new Date().getFullYear(), endYear: new Date().getFullYear() + 1 })
      load()
    } catch (err) { toast.error(apiError(err)) }
    finally { setSaving(false) }
  }

  const handleActivate = async (id) => {
    try {
      await seasonsApi.activate(id)
      toast.success('Sezoni aktiv u ndryshua!')
      load()
    } catch (err) { toast.error(apiError(err)) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('A jeni i sigurt që dëshironi ta fshini këtë sezon?')) return
    try {
      await seasonsApi.remove(id)
      toast.success('Sezoni u fshi.')
      load()
    } catch (err) { toast.error(apiError(err)) }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center" style={{ marginBottom: 24, gap: 16 }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-h)', margin: 0 }}>Sezoni</h1>
          <p className="text-muted" style={{ marginTop: 2 }}>Menaxho sezoni e akademisë dhe selekto sezonin aktiv</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <i className="fa-solid fa-plus" /> Sezon i ri
        </button>
      </div>

      {/* Create form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="card"
            style={{ marginBottom: 24, padding: 24 }}
          >
            <h3 style={{ marginBottom: 16, fontWeight: 600 }}>Krijo sezon të ri</h3>
            <form onSubmit={handleCreate}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px 140px', gap: 16, marginBottom: 16 }}>
                <div>
                  <label className="label">Emri i sezonit *</label>
                  <input
                    className="input"
                    placeholder="p.sh. 2025/26"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="label">Viti fillestar</label>
                  <input
                    className="input"
                    type="number"
                    value={form.startYear}
                    onChange={(e) => setForm((f) => ({ ...f, startYear: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Viti përfundues</label>
                  <input
                    className="input"
                    type="number"
                    value={form.endYear}
                    onChange={(e) => setForm((f) => ({ ...f, endYear: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Duke ruajtur...' : 'Krijo sezonin'}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>Anulo</button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Seasons list */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.5rem' }} />
        </div>
      ) : seasons.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>
          <i className="fa-solid fa-calendar-xmark" style={{ fontSize: '2.5rem', color: 'var(--text-muted)', marginBottom: 12 }} />
          <p className="text-muted">Nuk ka sezone ende. Klikoni "Sezon i ri" për të shtuar.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {seasons.map((s) => (
            <motion.div
              key={s.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="card"
              style={{
                padding: '18px 24px',
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                border: s.isActive ? '2px solid var(--primary)' : undefined,
              }}
            >
              {/* Active indicator */}
              <div style={{
                width: 10, height: 10, borderRadius: '50%',
                background: s.isActive ? 'var(--primary)' : 'var(--border)',
                flexShrink: 0,
              }} />

              {/* Season info */}
              <div style={{ flex: 1 }}>
                <div className="flex items-center gap-2">
                  <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-h)' }}>{s.name}</span>
                  {s.isActive && (
                    <span style={{
                      background: 'var(--primary)', color: '#fff',
                      borderRadius: 999, fontSize: '0.68rem', fontWeight: 700,
                      padding: '2px 8px', letterSpacing: '0.04em',
                    }}>AKTIV</span>
                  )}
                </div>
                <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                  {s.startYear} — {s.endYear} &middot; {s.matchCount} ndeshje
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                {!s.isActive && (
                  <button
                    className="btn btn-sm"
                    style={{ background: 'var(--primary)', color: '#fff' }}
                    onClick={() => handleActivate(s.id)}
                    title="Aktivizo këtë sezon"
                  >
                    <i className="fa-solid fa-check" /> Aktivizo
                  </button>
                )}
                {!s.isActive && (
                  <button
                    className="btn btn-sm btn-ghost"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => handleDelete(s.id)}
                    title="Fshi sezonin"
                  >
                    <i className="fa-solid fa-trash" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Info tip */}
      <div style={{ marginTop: 20, padding: '12px 16px', background: 'var(--bg-alt, #f6f8fc)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
        <i className="fa-solid fa-circle-info" style={{ color: 'var(--primary)', marginRight: 8 }} />
        <span className="text-sm text-muted">
          Sezoni aktiv aplikohet automatikisht kur krijohen ndeshje të reja. Mund ta ndërrosh sezonin aktiv kurdo pa humbur të dhënat historike.
        </span>
      </div>
    </div>
  )
}
