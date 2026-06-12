import { useState } from 'react'
import { Modal } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { applicationsApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { positionOptions, positionLabels, toIso } from '../../lib/format'

const empty = {
  childFirstName: '', childLastName: '', childDateOfBirth: '', preferredPosition: '', dominantFoot: 'Right',
  previousClub: '', parentFullName: '', parentEmail: '', parentPhone: '', address: '', city: '', message: '',
}

export default function ApplicationForm({ open, onClose }) {
  const toast = useToast()
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await applicationsApi.submit({ ...form, childDateOfBirth: toIso(form.childDateOfBirth) })
      setDone(true)
    } catch (err) {
      toast.error(apiError(err))
    } finally { setSaving(false) }
  }

  const close = () => { onClose(); setTimeout(() => { setForm(empty); setDone(false) }, 300) }

  return (
    <Modal open={open} onClose={close} title="Aplikim për akademinë" width={620}>
      {done ? (
        <div className="text-center" style={{ padding: '20px 0' }}>
          <div style={{ fontSize: '3rem', color: 'var(--success)' }}><i className="fa-solid fa-circle-check" /></div>
          <h3 className="mt-2">Aplikimi u dërgua me sukses!</h3>
          <p className="text-muted mt-1">Faleminderit. Ekipi i FC Malisheva Academy do t'ju kontaktojë së shpejti në email-in e dhënë.</p>
          <button className="btn btn-primary mt-3" onClick={close}>Mbyll</button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <p className="text-muted text-sm mb-2"><i className="fa-solid fa-child-reaching" /> Të dhënat e fëmijës</p>
          <div className="form-row">
            <div className="field"><label className="label">Emri *</label>
              <input className="input" required value={form.childFirstName} onChange={set('childFirstName')} /></div>
            <div className="field"><label className="label">Mbiemri *</label>
              <input className="input" required value={form.childLastName} onChange={set('childLastName')} /></div>
          </div>
          <div className="form-row">
            <div className="field"><label className="label">Datëlindja *</label>
              <input type="date" className="input" required value={form.childDateOfBirth} onChange={set('childDateOfBirth')} /></div>
            <div className="field"><label className="label">Këmba dominante</label>
              <select className="select" value={form.dominantFoot} onChange={set('dominantFoot')}>
                <option value="Right">E djathtë</option><option value="Left">E majtë</option><option value="Both">Të dyja</option>
              </select></div>
          </div>
          <div className="form-row">
            <div className="field"><label className="label">Pozita e preferuar</label>
              <select className="select" value={form.preferredPosition} onChange={set('preferredPosition')}>
                <option value="">— Zgjidh —</option>
                {positionOptions.map((p) => <option key={p} value={p}>{positionLabels[p]}</option>)}
              </select></div>
            <div className="field"><label className="label">Klubi i mëparshëm</label>
              <input className="input" value={form.previousClub} onChange={set('previousClub')} /></div>
          </div>

          <p className="text-muted text-sm mb-2 mt-2"><i className="fa-solid fa-user" /> Të dhënat e prindit/kujdestarit</p>
          <div className="form-row">
            <div className="field"><label className="label">Emri i plotë *</label>
              <input className="input" required value={form.parentFullName} onChange={set('parentFullName')} /></div>
            <div className="field"><label className="label">Telefoni *</label>
              <input className="input" required value={form.parentPhone} onChange={set('parentPhone')} /></div>
          </div>
          <div className="form-row">
            <div className="field"><label className="label">Email *</label>
              <input type="email" className="input" required value={form.parentEmail} onChange={set('parentEmail')} /></div>
            <div className="field"><label className="label">Qyteti</label>
              <input className="input" value={form.city} onChange={set('city')} /></div>
          </div>
          <div className="field"><label className="label">Adresa</label>
            <input className="input" value={form.address} onChange={set('address')} /></div>
          <div className="field"><label className="label">Mesazh (opsional)</label>
            <textarea className="textarea" value={form.message} onChange={set('message')} /></div>

          <button className="btn btn-primary btn-block btn-lg" disabled={saving}>
            {saving ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : <><i className="fa-solid fa-paper-plane" /> Dërgo aplikimin</>}
          </button>
        </form>
      )}
    </Modal>
  )
}
