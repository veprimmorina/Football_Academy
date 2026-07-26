import { useState } from 'react'
import { authApi } from '../api/endpoints'
import { apiError } from '../api/client'
import { PageHeader } from '../components/ui/Common'
import { useToast } from '../components/ui/Toast'

export default function Profile() {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirmNewPassword: '' })

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (!f.currentPassword || !f.newPassword || !f.confirmNewPassword) {
      toast.error('Plotëso të gjitha fushat.')
      return
    }
    if (f.newPassword !== f.confirmNewPassword) {
      toast.error('Fjalëkalimi i ri dhe konfirmimi nuk përputhen.')
      return
    }

    setBusy(true)
    try {
      await authApi.changePassword(f)
      toast.success('Fjalëkalimi u ndryshua me sukses.')
      setF({ currentPassword: '', newPassword: '', confirmNewPassword: '' })
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Profili im" subtitle="Ndrysho fjalëkalimin" icon="fa-user-gear" />
      <div className="card" style={{ maxWidth: 520 }}>
        <form onSubmit={submit}>
          <div className="field">
            <label className="label">Fjalëkalimi aktual</label>
            <input type="password" className="input" value={f.currentPassword} onChange={set('currentPassword')} required />
          </div>
          <div className="field">
            <label className="label">Fjalëkalimi i ri</label>
            <input type="password" className="input" value={f.newPassword} onChange={set('newPassword')} required minLength={6} />
          </div>
          <div className="field">
            <label className="label">Konfirmo fjalëkalimin e ri</label>
            <input type="password" className="input" value={f.confirmNewPassword} onChange={set('confirmNewPassword')} required minLength={6} />
          </div>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? '...' : 'Ndrysho fjalëkalimin'}
          </button>
        </form>
      </div>
    </div>
  )
}
