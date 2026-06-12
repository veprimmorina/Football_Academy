import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../../auth/AuthContext'
import { useToast } from '../../components/ui/Toast'
import { apiError } from '../../api/client'
import Logo from '../../components/brand/Logo'

export default function Login() {
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const u = await login(email, password)
      toast.success(`Mirë se erdhe, ${u.fullName}!`)
      navigate('/app')
    } catch (err) {
      toast.error(apiError(err))
    } finally { setBusy(false) }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr' }} className="login-wrap">
      {/* Left brand panel */}
      <div className="login-brand" style={{
        background: 'radial-gradient(circle at 30% 20%, var(--primary-light), var(--primary-dark))',
        color: '#fff', padding: 48, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden',
      }}>
        <Logo light />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} style={{ position: 'relative', zIndex: 2 }}>
          <h1 className="font-head" style={{ fontSize: '2.4rem', color: '#fff' }}>Portali i Akademisë</h1>
          <p style={{ color: 'rgba(255,255,255,0.82)', maxWidth: 380, marginTop: 12 }}>
            Menaxho lojtarët, stërvitjet, ndeshjet dhe komunikimin — gjithçka në një vend.
          </p>
        </motion.div>
        <motion.i className="fa-solid fa-futbol" animate={{ rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          style={{ position: 'absolute', bottom: -40, right: -40, fontSize: 280, color: 'rgba(255,255,255,0.05)' }} />
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.6)', position: 'relative', zIndex: 2 }}>© 2026 FC Malisheva Academy</p>
      </div>

      {/* Right form */}
      <div style={{ display: 'grid', placeItems: 'center', padding: 32 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: 380 }}>
          <div className="login-mobile-logo mb-3" style={{ display: 'none' }}><Logo /></div>
          <h2 style={{ fontSize: '1.6rem' }}>Hyrje</h2>
          <p className="text-muted mb-3">Vendos kredencialet për të vazhduar.</p>
          <form onSubmit={submit}>
            <div className="field">
              <label className="label">Email</label>
              <input type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@shembull.com" />
            </div>
            <div className="field">
              <label className="label">Fjalëkalimi</label>
              <input type="password" className="input" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            <button className="btn btn-primary btn-block btn-lg mt-1" disabled={busy}>
              {busy ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : <><i className="fa-solid fa-right-to-bracket" /> Hyr</>}
            </button>
          </form>
          <p className="text-sm text-muted text-center mt-3">
            Nuk ke llogari? <Link to="/apliko">Apliko për fëmijën tënd</Link>
          </p>
          <p className="text-center mt-3"><Link to="/" className="text-sm"><i className="fa-solid fa-arrow-left" /> Kthehu në faqe</Link></p>
        </motion.div>
      </div>
    </div>
  )
}
