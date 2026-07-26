import { motion, AnimatePresence } from 'framer-motion'

export const Spinner = () => (
  <div className="loader-center"><div className="spinner" /></div>
)

export const PageHeader = ({ title, subtitle, icon, actions }) => (
  <div className="page-header flex items-center justify-between mb-3" style={{ flexWrap: 'wrap', gap: 16 }}>
    <div className="flex items-center gap-2">
      {icon && (
        <div className="stat-icon" style={{ background: 'linear-gradient(135deg,var(--primary),var(--primary-lighter))', width: 48, height: 48, fontSize: '1.15rem' }}>
          <i className={`fa-solid ${icon}`} />
        </div>
      )}
      <div>
        <h1 style={{ fontSize: '1.55rem' }}>{title}</h1>
        {subtitle && <p className="text-muted text-sm">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="page-header-actions flex items-center gap-1">{actions}</div>}
  </div>
)

export const EmptyState = ({ icon = 'fa-inbox', title, hint }) => (
  <div className="card text-center" style={{ padding: '54px 24px' }}>
    <div style={{ fontSize: '2.6rem', color: 'var(--primary-lighter)', opacity: 0.45, marginBottom: 12 }}>
      <i className={`fa-solid ${icon}`} />
    </div>
    <h3 style={{ fontSize: '1.05rem' }}>{title}</h3>
    {hint && <p className="text-muted text-sm mt-1">{hint}</p>}
  </div>
)

export function Modal({ open, onClose, title, children, width = 560 }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          style={{ position: 'fixed', inset: 0, background: 'rgba(6,29,77,0.45)', backdropFilter: 'blur(3px)', zIndex: 1000, display: 'grid', placeItems: 'center', padding: 20 }}
        >
          <motion.div
            initial={{ scale: 0.94, y: 14, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="modal-surface"
            style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', width, maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: 'var(--shadow-lg)' }}
          >
            <div className="modal-head flex items-center justify-between" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, background: 'var(--surface)', zIndex: 2 }}>
              <h3 style={{ fontSize: '1.15rem' }}>{title}</h3>
              <button className="btn btn-ghost btn-sm" onClick={onClose}><i className="fa-solid fa-xmark" /></button>
            </div>
            <div className="modal-body" style={{ padding: 24 }}>{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export const StatusBadge = ({ label, tone = 'gray' }) => (
  <span className={`badge badge-${tone}`}>{label}</span>
)
