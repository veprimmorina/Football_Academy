import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { notificationsApi } from '../api/endpoints'
import { Spinner, PageHeader, EmptyState } from '../components/ui/Common'
import { fmtDateTime } from '../lib/format'

const typeIcon = {
  Training: 'fa-person-running', Match: 'fa-futbol', ScheduleChange: 'fa-clock',
  CoachMessage: 'fa-comment', Payment: 'fa-credit-card', Announcement: 'fa-bullhorn',
  Evaluation: 'fa-star', Badge: 'fa-medal', General: 'fa-bell',
}

export default function Notifications() {
  const [list, setList] = useState(null)
  const navigate = useNavigate()
  const load = () => notificationsApi.list(false).then(setList)
  useEffect(() => { load() }, [])

  const notifyBellRefresh = () => window.dispatchEvent(new Event('notifications:refresh'))

  const open = async (n) => {
    if (!n.isRead) {
      await notificationsApi.markRead(n.id)
      notifyBellRefresh()
      load()
    }
    if (n.link) {
      const normalized = n.link === '/app/admin/applications' ? '/app/applications' : n.link
      navigate(normalized.startsWith('/app') ? normalized : `/app${normalized}`)
    }
  }
  const allRead = async () => {
    await notificationsApi.markAllRead()
    notifyBellRefresh()
    load()
  }

  if (!list) return <Spinner />

return (
  <div>
    <PageHeader
      title="Njoftimet"
      subtitle="Përditësimet e tua"
      icon="fa-bell"
      actions={
        list.some((n) => !n.isRead) && (
          <button
            className="btn btn-outline btn-sm"
            onClick={allRead}
          >
            <i className="fa-solid fa-check-double" /> Shëno të gjitha
          </button>
        )
      }
    />

    {list.length === 0 ? (
      <EmptyState icon="fa-bell-slash" title="Pa njoftime" />
    ) : (
      <div className="flex-col gap-1">
        {list.map((n) => (
          <div
            key={n.id}
            className="card card-hover notification-card"
            style={{
              cursor: 'pointer',
              borderLeft: n.isRead
                ? '1px solid var(--border)'
                : '4px solid var(--primary)'
            }}
            onClick={() => open(n)}
          >
            <div
              className="stat-icon"
              style={{
                background: n.isRead
                  ? '#c8d1e3'
                  : 'linear-gradient(135deg,var(--primary),var(--primary-lighter))',
                width: 42,
                height: 42,
                fontSize: '1rem',
                flexShrink: 0
              }}
            >
              <i className={`fa-solid ${typeIcon[n.type] || 'fa-bell'}`} />
            </div>

            <div
              className="notification-content"
              style={{ flex: 1, minWidth: 0 }}
            >
              <div style={{ fontWeight: n.isRead ? 500 : 700 }}>
                {n.title}
              </div>

              <div className="text-sm text-muted">
                {n.message}
              </div>
            </div>

            <span className="text-xs text-muted notification-date">
              {fmtDateTime(n.createdAt)}
            </span>
          </div>
        ))}
      </div>
    )}
  </div>
)
}
