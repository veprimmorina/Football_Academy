import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Logo from '../../components/brand/Logo'
import ApplicationForm from './ApplicationForm'
import './landing.css'

const FEATURES = [
  { icon: 'fa-users', title: 'Menaxhim Lojtarësh', text: 'Profile të plota, histori dhe zhvillim për çdo lojtar të akademisë.' },
  { icon: 'fa-person-running', title: 'Stërvitje & Pjesëmarrje', text: 'Orare stërvitjesh, konfirmime dhe statistika pjesëmarrjeje në kohë reale.' },
  { icon: 'fa-futbol', title: 'Ndeshje & Statistika', text: 'Formacione, minuta, gola, asiste dhe vlerësime për çdo paraqitje.' },
  { icon: 'fa-chart-line', title: 'Vlerësime Teknike', text: 'Teknikë, fizikë, disiplinë e mentalitet — me grafikë zhvillimi.' },
  { icon: 'fa-comments', title: 'Komunikim me Prindër', text: 'Mesazhe direkte trajner ↔ prind dhe njoftime zyrtare të klubit.' },
  { icon: 'fa-trophy', title: 'Motivim & Shpërblime', text: 'Distinktivë “Best Player”, “Top Scorer” dhe nivele progresi.' },
]

const STATS = [
  { value: '6', label: 'Grupmosha' },
  { value: '200+', label: 'Lojtarë' },
  { value: '15+', label: 'Trajnerë' },
  { value: '2026', label: 'Sezoni' },
]

export default function Landing({ applyOpen = false }) {
  const [showApply, setShowApply] = useState(applyOpen)
  useEffect(() => { if (applyOpen) setShowApply(true) }, [applyOpen])

  return (
    <div className="landing">
      {/* Nav */}
      <header className="lp-nav">
        <div className="container flex items-center justify-between" style={{ height: 72 }}>
          <Logo />
          <nav className="flex items-center gap-2 lp-nav-links">
            <a href="#features">Veçoritë</a>
            <a href="#about">Rreth nesh</a>
            <Link to="/login" className="btn btn-outline btn-sm">Hyrje</Link>
            <button className="btn btn-gold btn-sm" onClick={() => setShowApply(true)}>
              <i className="fa-solid fa-paper-plane" /> Apliko
            </button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero">
        <div className="lp-pitch" aria-hidden>
          <div className="lp-pitch-center" />
          <div className="lp-pitch-line" />
          {[...Array(7)].map((_, i) => (
            <motion.span key={i} className="lp-ball" style={{ left: `${8 + i * 13}%`, animationDelay: `${i * 0.7}s` }}
              animate={{ y: [0, -26, 0], rotate: [0, 360] }}
              transition={{ duration: 4 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}>
              <i className="fa-solid fa-futbol" />
            </motion.span>
          ))}
        </div>

        <div className="container lp-hero-inner">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="badge badge-gold mb-2"><i className="fa-solid fa-star" /> Akademia Zyrtare e Futbollit</span>
            <h1 className="lp-title">Zhvillojmë <span>kampionët</span> e së ardhmes</h1>
            <p className="lp-sub">
              Platforma dixhitale e FC Malisheva Academy — menaxhim i plotë i lojtarëve,
              stërvitjeve, ndeshjeve dhe zhvillimit, e ndërtuar për trajnerë dhe prindër.
            </p>
            <div className="flex gap-2 mt-3" style={{ flexWrap: 'wrap' }}>
              <button className="btn btn-gold btn-lg" onClick={() => setShowApply(true)}>
                <i className="fa-solid fa-user-plus" /> Regjistro fëmijën
              </button>
              <Link to="/login" className="btn btn-outline btn-lg" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
                <i className="fa-solid fa-right-to-bracket" /> Hyrje në portal
              </Link>
            </div>
          </motion.div>
        </div>

        <div className="lp-stats container">
          {STATS.map((s, i) => (
            <motion.div key={s.label} className="lp-stat"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }}>
              <div className="lp-stat-value">{s.value}</div>
              <div className="lp-stat-label">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container" style={{ padding: '80px 24px' }}>
        <div className="text-center mb-3">
          <span className="badge badge-blue">Çfarë ofrojmë</span>
          <h2 className="font-head" style={{ fontSize: '2rem', marginTop: 10 }}>Një platformë, gjithçka për akademinë</h2>
          <p className="text-muted">Nga regjistrimi te zhvillimi — çdo hap i menaxhuar profesionalisht.</p>
        </div>
        <div className="grid grid-3">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} className="card card-hover"
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
              <div className="stat-icon mb-2" style={{ background: 'linear-gradient(135deg,var(--primary),var(--primary-lighter))' }}>
                <i className={`fa-solid ${f.icon}`} />
              </div>
              <h3 className="card-title mb-1">{f.title}</h3>
              <p className="text-muted text-sm">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section id="about" className="lp-cta">
        <div className="container text-center">
          <h2 className="font-head" style={{ fontSize: '2rem', color: '#fff' }}>Bëhu pjesë e FC Malisheva Academy</h2>
          <p style={{ color: 'rgba(255,255,255,0.85)', maxWidth: 620, margin: '12px auto 24px' }}>
            Plotëso aplikimin online dhe ekipi ynë do t'ju kontaktojë për hapat e mëtejshëm.
          </p>
          <button className="btn btn-gold btn-lg" onClick={() => setShowApply(true)}>
            <i className="fa-solid fa-paper-plane" /> Apliko tani
          </button>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="container flex items-center justify-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <Logo light />
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>© 2026 FC Malisheva Academy — Malishevë, Kosovë</p>
        </div>
      </footer>

      <ApplicationForm open={showApply} onClose={() => setShowApply(false)} />
    </div>
  )
}
