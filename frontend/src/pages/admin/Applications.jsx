import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { applicationsApi, ageGroupsApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, Modal, StatusBadge } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { appStatusLabels, fmtDate } from '../../lib/format'

const statusTone = { Pending: 'amber', Approved: 'green', Rejected: 'red', Waitlist: 'blue' }
const TABS = ['Pending', 'Approved', 'Rejected', 'Waitlist']

export default function Applications() {
  const toast = useToast()
  const [tab, setTab] = useState('Pending')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [groups, setGroups] = useState([])
  const [review, setReview] = useState(null)

  const load = () => {
    setLoading(true)
    applicationsApi.paged({ status: tab, pageSize: 100 })
      .then(setData).finally(() => setLoading(false))
  }
  useEffect(load, [tab])
  useEffect(() => { ageGroupsApi.all().then(setGroups) }, [])

  const counts = { Pending: data?.totalCount ?? 0 }

  return (
    <div>
      <PageHeader
        title="Aplikimet"
        subtitle="Rishiko dhe aprovo aplikimet e reja"
        icon="fa-file-signature"
      />

      {/* Tabs */}
      <div className="flex gap-1 mb-3" style={{ flexWrap: 'wrap' }}>
        {TABS.map((t) => (
          <button
            key={t}
            className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setTab(t)}
          >
            {appStatusLabels[t]}
            {t === 'Pending' && data?.totalCount > 0 && tab !== 'Pending' && (
              <span className="badge badge-gold" style={{ marginLeft: 6, padding: '2px 7px' }}>
                {data.totalCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? <Spinner /> : !data?.items?.length ? (
        <EmptyState
          icon="fa-inbox"
          title={`Nuk ka aplikime ${appStatusLabels[tab].toLowerCase()}`}
          hint={tab === 'Pending' ? 'Aplikimet e reja nga faqja publike do shfaqen këtu.' : ''}
        />
      ) : (
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Fëmija</th>
                <th>Mosha</th>
                <th>Prindi / Kontakti</th>
                <th>Data</th>
                <th>Statusi</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((a, i) => (
                <motion.tr
                  key={a.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <td>
                    <div style={{ fontWeight: 700 }}>{a.childFirstName} {a.childLastName}</div>
                    <div className="text-xs text-muted">{a.preferredPosition || '—'}</div>
                  </td>
                  <td>{a.childAge} vjeç</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{a.parentFullName}</div>
                    <div className="text-xs text-muted">{a.parentEmail}</div>
                    <div className="text-xs text-muted">{a.parentPhone}</div>
                  </td>
                  <td className="text-sm">{fmtDate(a.createdAt)}</td>
                  <td><StatusBadge label={appStatusLabels[a.status]} tone={statusTone[a.status]} /></td>
                  <td>
                    {a.status === 'Pending' ? (
                      <button className="btn btn-sm btn-primary" onClick={() => setReview(a)}>
                        <i className="fa-solid fa-gavel" /> Rishiko
                      </button>
                    ) : a.createdPlayerId ? (
                      <Link to={`/app/players/${a.createdPlayerId}`} className="btn btn-sm btn-ghost">
                        <i className="fa-solid fa-user" /> Lojtari
                      </Link>
                    ) : (
                      <button className="btn btn-sm btn-ghost" onClick={() => setReview(a)}>Detaje</button>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ReviewModal
        app={review}
        groups={groups}
        onClose={() => setReview(null)}
        onDone={() => { setReview(null); load() }}
        toast={toast}
      />
    </div>
  )
}

// ─── Review + Approve Modal ───────────────────────────────────────────────────

function ReviewModal({ app, groups, onClose, onDone, toast }) {
  const [ageGroupId, setAgeGroupId] = useState('')
  const [jersey, setJersey] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [approved, setApproved] = useState(null)   // { tempPassword, playerName }

  useEffect(() => {
    if (app) {
      setAgeGroupId(app.suggestedAgeGroupId || '')
      setNotes(app.reviewNotes || '')
      setJersey('')
      setApproved(null)
    }
  }, [app])

  if (!app) return null
  const readOnly = app.status !== 'Pending'

  const decide = async (status) => {
    if (status === 'Approved' && !ageGroupId) { toast.error('Zgjidh grupmoshën.'); return }
    setBusy(true)
    try {
      const res = await applicationsApi.review(app.id, {
        status,
        ageGroupId: ageGroupId ? Number(ageGroupId) : null,
        jerseyNumber: jersey ? Number(jersey) : null,
        reviewNotes: notes,
      })
      if (status === 'Approved') {
        setApproved({
          tempPassword: res.tempPassword,
          playerName: `${app.childFirstName} ${app.childLastName}`,
        })
      } else {
        toast.success('Statusi u përditësua.')
        onDone()
      }
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  // ── Success screen after approval ────────────────────────────────────────────
  if (approved) {
    return (
      <Modal open title={`✅ ${approved.playerName} u pranua!`} onClose={() => { setApproved(null); onDone() }} width={500}>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <div style={{ fontSize: '3rem', color: 'var(--success)', marginBottom: 12 }}>
            <i className="fa-solid fa-circle-check" />
          </div>
          <p className="mb-2">
            <strong>{approved.playerName}</strong> u regjistrua si lojtar aktiv.<br />
            Një llogari Portal u krijua automatikisht.
          </p>

          {/* Kredencialet */}
          <div className="card" style={{ background: 'var(--primary-50)', border: '1.5px solid var(--primary-lighter)', textAlign: 'left', marginBottom: 16 }}>
            <p className="text-sm mb-1" style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
              <i className="fa-solid fa-key" /> KREDENCIALET E LLOGARISË
            </p>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm"><strong>Email:</strong></span>
              <span className="text-sm">{app.parentEmail}</span>
            </div>
            {approved.tempPassword ? (
              <div className="flex items-center justify-between">
                <span className="text-sm"><strong>Fjalëkalimi:</strong></span>
                <div className="flex items-center gap-1">
                  <code style={{ background: '#fff', padding: '3px 10px', borderRadius: 6, fontWeight: 700, letterSpacing: 1 }}>
                    {approved.tempPassword}
                  </code>
                  <button
                    className="btn btn-gold btn-sm"
                    onClick={() => {
                      navigator.clipboard.writeText(approved.tempPassword)
                      toast.success('U kopjua!')
                    }}
                  >
                    <i className="fa-solid fa-copy" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">Llogaria ekzistonte — prindi hyn me fjalëkalimin e vjetër.</p>
            )}
          </div>

          <div className="card" style={{ background: 'var(--success-bg)', border: '1px solid var(--success)', textAlign: 'left', marginBottom: 20 }}>
            <p className="text-sm" style={{ color: 'var(--success)' }}>
              <i className="fa-solid fa-circle-info" />{' '}
              Llogaria ka rolet <strong>Prind + Lojtar</strong>. Prindi e menaxhon fëmijën dhe mund të shohë statistikat e tij.
              Fjalëkalimi i mësipërm është i përkohshëm — rekomandohet ndërrimi pas hyrjes së parë.
            </p>
          </div>

          <button className="btn btn-primary" onClick={() => { setApproved(null); onDone() }}>
            <i className="fa-solid fa-check" /> Mbyll
          </button>
        </div>
      </Modal>
    )
  }

  // ── Review form ──────────────────────────────────────────────────────────────
  return (
    <Modal
      open={!!app}
      onClose={onClose}
      title={`Aplikimi: ${app.childFirstName} ${app.childLastName}`}
      width={580}
    >
      {/* Child info */}
      <div className="card mb-2" style={{ background: 'var(--surface-2)', padding: 16 }}>
        <div className="grid grid-2 text-sm" style={{ gap: 8 }}>
          <div><span className="text-muted">Datëlindja:</span> {fmtDate(app.childDateOfBirth)} <em>({app.childAge} vjeç)</em></div>
          <div><span className="text-muted">Pozita:</span> {app.preferredPosition || '—'}</div>
          <div><span className="text-muted">Këmba:</span> {app.dominantFoot || '—'}</div>
          <div><span className="text-muted">Klubi i mëparshëm:</span> {app.previousClub || '—'}</div>
          <div><span className="text-muted">Prindi:</span> <strong>{app.parentFullName}</strong></div>
          <div><span className="text-muted">Telefoni:</span> {app.parentPhone}</div>
          <div style={{ gridColumn: '1/-1' }}><span className="text-muted">Email:</span> {app.parentEmail}</div>
          {app.city && <div><span className="text-muted">Qyteti:</span> {app.city}</div>}
        </div>
        {app.message && (
          <div className="mt-2" style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
            <p className="text-sm text-muted"><i className="fa-solid fa-quote-left" /> {app.message}</p>
          </div>
        )}
      </div>

      {readOnly ? (
        <div className="card" style={{ background: 'var(--surface-2)' }}>
          <p className="text-sm">
            <StatusBadge label={appStatusLabels[app.status]} tone={statusTone[app.status]} />
            {app.reviewNotes && <span className="ml-1 text-muted"> — {app.reviewNotes}</span>}
          </p>
          {app.createdPlayerId && (
            <Link to={`/app/players/${app.createdPlayerId}`} className="btn btn-primary btn-sm mt-2">
              <i className="fa-solid fa-user" /> Shko te profili i lojtarit
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Decision fields */}
          <div className="form-row">
            <div className="field">
              <label className="label">Grupmosha *</label>
              <select className="select" value={ageGroupId} onChange={(e) => setAgeGroupId(e.target.value)}>
                <option value="">— Zgjidh —</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="label">Nr. fanellës</label>
              <input className="input" type="number" placeholder="opsional" value={jersey} onChange={(e) => setJersey(e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label className="label">Shënime (opsionale)</label>
            <textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Komente për vendimin..." />
          </div>

          {/* Info box */}
          <div className="card mb-3" style={{ background: '#fff5d6', border: '1px solid var(--gold)', padding: 12 }}>
            <p className="text-sm">
              <i className="fa-solid fa-circle-info" style={{ color: 'var(--gold-dark)' }} />{' '}
              Kur aprovoni aplikimin, sistemi automatikisht:
            </p>
            <ul className="text-sm" style={{ paddingLeft: 20, marginTop: 6, lineHeight: 1.8 }}>
              <li>Krijon profilin e lojtarit si <strong>Aktiv</strong></li>
              <li>Hap llogarinë me rolet <strong>Prind + Lojtar</strong></li>
              <li>Gjeneron fjalëkalim të përkohshëm</li>
              <li>Regjistron historikun e hyrjes në akademi</li>
              <li>Dërgon email konfirmimi me kredencialet</li>
            </ul>
          </div>

          <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
            <button className="btn btn-primary" disabled={busy} onClick={() => decide('Approved')}>
              {busy ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <><i className="fa-solid fa-user-check" /> Aprovo & Regjistro</>}
            </button>
            <button className="btn btn-outline" disabled={busy} onClick={() => decide('Waitlist')}>
              <i className="fa-solid fa-clock" /> Listë pritjeje
            </button>
            <button className="btn btn-danger" disabled={busy} onClick={() => decide('Rejected')}>
              <i className="fa-solid fa-xmark" /> Refuzo
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
