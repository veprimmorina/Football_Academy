import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { matchesApi, playersApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, EmptyState, Modal, StatusBadge } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../auth/AuthContext'
import { fmtDateTime, matchTypeLabels, matchResultLabels } from '../../lib/format'

const resultTone = { Win: 'green', Draw: 'amber', Loss: 'red', NotPlayed: 'gray' }

export default function MatchDetail() {
  const { id } = useParams()
  const toast = useToast()
  const { hasRole } = useAuth()
  const staff = hasRole('Admin', 'Trainer')

  const [match, setMatch] = useState(null)
  const [roster, setRoster] = useState([])
  const [rows, setRows] = useState({})
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [resultModal, setResultModal] = useState(false)
  const [hasSavedOnce, setHasSavedOnce] = useState(false)
  const [editingIds, setEditingIds] = useState(new Set())

  const isPast = match ? new Date(match.kickOff) < new Date() : false

  const loadAll = async () => {
    const m = await matchesApi.get(id)
    setMatch(m)
    const [players, lineup] = await Promise.all([
      playersApi.paged({ ageGroupId: m.ageGroupId, pageSize: 200 }),
      matchesApi.lineup(id),
    ])
    setRoster(players.items)
    const r = {}
    players.items.forEach((p) => {
      r[p.id] = { playerId: p.id, isCalledUp: false, isStarter: false, minutesPlayed: 0, goals: 0, assists: 0, card: 'None', coachRating: null, notes: '' }
    })
    lineup.forEach((l) => { r[l.playerId] = { ...r[l.playerId], ...l, playerId: l.playerId } })
    setRows(r)
    if (lineup.length > 0) {
      setHasSavedOnce(true)
      setEditingIds(new Set())
    }
  }

  useEffect(() => { loadAll() }, [id])

  const toggle = (pid) => setRows((r) => ({
    ...r,
    [pid]: { ...r[pid], isCalledUp: !r[pid].isCalledUp, isStarter: !r[pid].isCalledUp ? r[pid].isStarter : false }
  }))
  const upd = (pid, k, v) => setRows((r) => ({ ...r, [pid]: { ...r[pid], [k]: v } }))
  const toggleEdit = (pid) => setEditingIds((prev) => {
    const next = new Set(prev)
    if (next.has(pid)) next.delete(pid); else next.add(pid)
    return next
  })

  const saveLineup = async () => {
    setBusy(true)
    try {
      const appearances = Object.values(rows).filter((r) => r.isCalledUp)
      await matchesApi.saveLineup(id, { matchId: Number(id), appearances })
      setHasSavedOnce(true)
      setEditingIds(new Set())
      setSaved(true)
      toast.success('Formacioni u ruajt.')
      setTimeout(() => setSaved(false), 3000)
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  if (!match) return <Spinner />

  return (
    <div>
      <Link to="/app/matches" className="text-sm text-muted">
        <i className="fa-solid fa-arrow-left" /> Ndeshjet
      </Link>

      {/* ── Header card ──────────────────────────────────────────── */}
      <div className="card mt-2 mb-3 text-center">
        <span className="badge badge-blue">{matchTypeLabels[match.type]} · {match.ageGroupName}</span>
        <div className="flex items-center justify-center gap-3 mt-2" style={{ flexWrap: 'wrap', fontSize: '1.4rem', fontWeight: 700 }}>
          <span>{match.isHome ? 'FC Malisheva' : match.opponent}</span>
          <span className="font-head" style={{ color: 'var(--primary)', fontSize: '2rem' }}>
            {match.result === 'NotPlayed' ? 'vs' : `${match.goalsFor} - ${match.goalsAgainst}`}
          </span>
          <span>{match.isHome ? match.opponent : 'FC Malisheva'}</span>
        </div>
        <p className="text-muted mt-1 text-sm">
          <i className="fa-solid fa-clock" /> {fmtDateTime(match.kickOff)}&nbsp;·&nbsp;
          <i className="fa-solid fa-location-dot" /> {match.location}
        </p>
        <div className="flex items-center justify-center gap-2 mt-2">
          <StatusBadge label={matchResultLabels[match.result]} tone={resultTone[match.result]} />
          {isPast
            ? <span className="badge badge-gray"><i className="fa-solid fa-check" /> Luajtur</span>
            : <span className="badge badge-green"><i className="fa-solid fa-clock" /> E ardhshme</span>}
        </div>
        {staff && (
          <button className="btn btn-outline btn-sm mt-2" onClick={() => setResultModal(true)}>
            <i className="fa-solid fa-flag-checkered" /> Përditëso rezultatin
          </button>
        )}
        {match.summary && (
          <div className="card mt-2" style={{ background: 'var(--primary-50)', textAlign: 'left', padding: 12 }}>
            <p className="text-xs text-muted mb-1"><i className="fa-solid fa-clipboard-list" /> Shënimet e trajnerit</p>
            <p className="text-sm">{match.summary}</p>
          </div>
        )}
      </div>

      {/* ── Staff: formacioni me pencil-lock ─────────────────────── */}
      {staff ? (
        <LineupEditor
          roster={roster}
          rows={rows}
          isPast={isPast}
          busy={busy}
          saved={saved}
          hasSavedOnce={hasSavedOnce}
          editingIds={editingIds}
          onToggle={toggle}
          onUpd={upd}
          onToggleEdit={toggleEdit}
          onSave={saveLineup}
        />
      ) : (
        isPast
          ? <LineupView matchId={id} />
          : <ParentRsvpBlock match={match} toast={toast} />
      )}

      <ResultModal
        open={resultModal}
        match={match}
        onClose={() => setResultModal(false)}
        onDone={() => { setResultModal(false); loadAll() }}
        toast={toast}
      />
    </div>
  )
}

// ── Staff lineup editor ───────────────────────────────────────────────────────

function LineupEditor({ roster, rows, isPast, busy, saved, hasSavedOnce, editingIds, onToggle, onUpd, onToggleEdit, onSave }) {
  const calledUp    = Object.values(rows).filter((r) => r.isCalledUp)
  const goals       = calledUp.reduce((s, r) => s + (r.goals || 0), 0)
  const assists     = calledUp.reduce((s, r) => s + (r.assists || 0), 0)
  const yellowCards = calledUp.filter((r) => r.card === 'Yellow' || r.card === 'SecondYellow').length
  const redCards    = calledUp.filter((r) => r.card === 'Red' || r.card === 'SecondYellow').length

  // Called-up players first, then alphabetical within each group
  const sortedRoster = [...roster].sort((a, b) => {
    const aUp = !!rows[a.id]?.isCalledUp
    const bUp = !!rows[b.id]?.isCalledUp
    if (aUp && !bUp) return -1
    if (!aUp && bUp) return 1
    return a.fullName.localeCompare(b.fullName)
  })

  return (
    <div className="flex-col gap-3">
      {/* Stats strip */}
      {calledUp.length > 0 && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(5,1fr)', gap: 10 }}>
          <StatChip icon="fa-shirt"          color="#0a4bc4" value={calledUp.length} label="Thirrur" />
          <StatChip icon="fa-futbol"         color="#1faa59" value={goals}           label="Gola" />
          <StatChip icon="fa-hands-helping"  color="#f5b301" value={assists}         label="Asiste" />
          <StatChip icon="fa-square"         color="#f5b301" value={yellowCards}     label="Karton 🟨" />
          <StatChip icon="fa-square"         color="#e03d3d" value={redCards}        label="Karton 🟥" />
        </div>
      )}

      <div className="card">
        <div className="flex items-center justify-between mb-2" style={{ flexWrap: 'wrap', gap: 8 }}>
          <h3 className="card-title">
            <i className="fa-solid fa-list-check" style={{ color: 'var(--primary)', marginRight: 8 }} />
            Formacioni &amp; Statistikat
          </h3>
          <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
            {hasSavedOnce && (
              <span className="text-xs" style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <i className="fa-solid fa-lock" style={{ color: 'var(--primary)', fontSize: '0.7rem' }} />
                Klikoni lapsin për të edituar një rresht
              </span>
            )}
            <span className="text-xs text-muted">
              {isPast ? 'Plotëso statistikat e ndeshjes' : 'Zgjidh thirrjet — statistikat pas ndeshjes'}
            </span>
          </div>
        </div>

        {roster.length === 0 ? (
          <EmptyState icon="fa-users" title="Nuk ka lojtarë në këtë grupmoshë" />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>Thirrur</th>
                  <th>Lojtari</th>
                  <th style={{ width: 80 }}>Titullar</th>
                  <th style={{ width: 68 }}>Min</th>
                  <th style={{ width: 60 }}>Gola</th>
                  <th style={{ width: 60 }}>Asiste</th>
                  <th style={{ width: 108 }}>Karton</th>
                  <th style={{ width: 68 }}>Rating</th>
                  <th style={{ minWidth: 140 }}>Koment</th>
                  {hasSavedOnce && <th style={{ width: 44 }}></th>}
                </tr>
              </thead>
              <tbody>
                {sortedRoster.map((p) => {
                  const r       = rows[p.id] || {}
                  const active  = !!r.isCalledUp
                  const locked  = active && hasSavedOnce && !editingIds.has(p.id)
                  const editing = active && (!hasSavedOnce || editingIds.has(p.id))

                  return (
                    <tr key={p.id} style={{
                      opacity: active ? 1 : 0.38,
                      background: editing ? 'rgba(0,48,135,0.04)' : undefined,
                      transition: 'background 0.15s',
                    }}>
                      {/* Thirrur */}
                      <td>
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => onToggle(p.id)}
                          disabled={locked}
                          style={{ width: 18, height: 18, cursor: locked ? 'default' : 'pointer' }}
                        />
                      </td>

                      {/* Emri */}
                      <td style={{ fontWeight: active ? 700 : 400, whiteSpace: 'nowrap' }}>{p.fullName}</td>

                      {/* Titullar */}
                      <td>
                        {locked  && (r.isStarter
                          ? <span className="badge badge-green" style={{ fontSize: '0.68rem' }}>✓ Titullar</span>
                          : <span className="text-muted text-sm">—</span>)}
                        {editing && (
                          <input type="checkbox" checked={!!r.isStarter}
                            onChange={(e) => onUpd(p.id, 'isStarter', e.target.checked)}
                            style={{ width: 18, height: 18, cursor: 'pointer' }} />
                        )}
                      </td>

                      {/* Minuta */}
                      <td>
                        {locked  && <span className="text-sm">{r.minutesPlayed ? `${r.minutesPlayed}'` : '—'}</span>}
                        {editing && (
                          <input className="input" style={{ width: 60, padding: '5px 8px' }}
                            type="number" min="0" max="120"
                            value={r.minutesPlayed || 0}
                            onChange={(e) => onUpd(p.id, 'minutesPlayed', Number(e.target.value))} />
                        )}
                      </td>

                      {/* Gola */}
                      <td>
                        {locked  && (r.goals > 0
                          ? <span className="badge badge-gold">{r.goals} ⚽</span>
                          : <span className="text-muted text-sm">—</span>)}
                        {editing && (
                          <input className="input" style={{ width: 52, padding: '5px 8px' }}
                            type="number" min="0"
                            value={r.goals || 0}
                            onChange={(e) => onUpd(p.id, 'goals', Number(e.target.value))} />
                        )}
                      </td>

                      {/* Asiste */}
                      <td>
                        {locked  && (r.assists > 0
                          ? <span className="badge badge-blue">{r.assists} 🅰</span>
                          : <span className="text-muted text-sm">—</span>)}
                        {editing && (
                          <input className="input" style={{ width: 52, padding: '5px 8px' }}
                            type="number" min="0"
                            value={r.assists || 0}
                            onChange={(e) => onUpd(p.id, 'assists', Number(e.target.value))} />
                        )}
                      </td>

                      {/* Karton */}
                      <td>
                        {locked && (
                          <span className="text-sm">
                            {r.card === 'Yellow'       ? '🟨 I verdhë'
                           : r.card === 'SecondYellow' ? '🟨🟥 II verdhë'
                           : r.card === 'Red'          ? '🟥 I kuq'
                           : <span className="text-muted">—</span>}
                          </span>
                        )}
                        {editing && (
                          <select className="select" style={{ padding: '5px 8px', fontSize: '0.82rem' }}
                            value={r.card || 'None'}
                            onChange={(e) => onUpd(p.id, 'card', e.target.value)}>
                            <option value="None">—</option>
                            <option value="Yellow">🟨 I verdhë</option>
                            <option value="SecondYellow">🟨🟥 II i verdhë</option>
                            <option value="Red">🟥 I kuq</option>
                          </select>
                        )}
                      </td>

                      {/* Rating */}
                      <td>
                        {locked  && (r.coachRating
                          ? <span className="badge badge-gold">{r.coachRating}/10</span>
                          : <span className="text-muted text-sm">—</span>)}
                        {editing && (
                          <input className="input" style={{ width: 60, padding: '5px 8px' }}
                            type="number" min="1" max="10" placeholder="1-10"
                            value={r.coachRating || ''}
                            onChange={(e) => onUpd(p.id, 'coachRating', e.target.value ? Number(e.target.value) : null)} />
                        )}
                      </td>

                      {/* Koment */}
                      <td>
                        {locked  && <span className="text-sm text-muted">{r.notes || '—'}</span>}
                        {editing && (
                          <input className="input" style={{ width: 160, padding: '5px 8px', fontSize: '0.82rem' }}
                            placeholder="Vërejtje..."
                            value={r.notes || ''}
                            onChange={(e) => onUpd(p.id, 'notes', e.target.value)} />
                        )}
                      </td>

                      {/* Pencil toggle — appears only after first save */}
                      {hasSavedOnce && (
                        <td>
                          {active && (
                            <button
                              title={locked ? 'Edito këtë rresht' : 'Mbyll editimin'}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 30,
                                height: 30,
                                borderRadius: 6,
                                border: `1px solid ${editing ? 'var(--primary)' : 'var(--border)'}`,
                                background: editing ? 'var(--primary)' : 'transparent',
                                color: editing ? '#fff' : 'var(--text-muted)',
                                cursor: 'pointer',
                                transition: 'all 0.15s',
                              }}
                              onClick={() => onToggleEdit(p.id)}
                            >
                              <i className={`fa-solid ${editing ? 'fa-lock-open' : 'fa-pencil'}`} style={{ fontSize: '0.7rem' }} />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Save button */}
      <div className="flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
        <button className="btn btn-primary btn-lg" disabled={busy} onClick={onSave} style={{ minWidth: 200 }}>
          {busy
            ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
            : saved
            ? <><i className="fa-solid fa-circle-check" /> U ruajt!</>
            : <><i className="fa-solid fa-floppy-disk" /> Ruaj formacionin</>}
        </button>
        {hasSavedOnce && !saved && (
          <span className="text-xs text-muted">
            <i className="fa-solid fa-circle-info" style={{ marginRight: 4 }} />
            Pas ruajtjes, klikoni <i className="fa-solid fa-pencil" /> për të edituar rreshtat individualisht.
          </span>
        )}
      </div>
    </div>
  )
}

// ── Read-only lineup (after match) for parents ───────────────────────────────

function LineupView({ matchId }) {
  const [lineup, setLineup] = useState(null)
  useEffect(() => { matchesApi.lineup(matchId).then(setLineup) }, [matchId])
  if (!lineup) return <Spinner />
  if (!lineup.length) return <EmptyState icon="fa-list-check" title="Formacioni ende pa publikuar" hint="Trajneri do ta shtojë pas ndeshjes." />
  return (
    <div className="card">
      <h3 className="card-title mb-2">
        <i className="fa-solid fa-list-check" style={{ color: 'var(--primary)', marginRight: 8 }} /> Formacioni &amp; Statistikat
      </h3>
      <div className="table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Lojtari</th>
              <th>Titullar</th>
              <th>Min</th>
              <th>Gola</th>
              <th>Asiste</th>
              <th>Karton</th>
              <th>Rating</th>
              <th>Koment</th>
            </tr>
          </thead>
          <tbody>
            {lineup.map((l) => (
              <tr key={l.id}>
                <td style={{ fontWeight: 600 }}>{l.playerName}</td>
                <td>{l.isStarter ? <span className="badge badge-green">✓</span> : '—'}</td>
                <td>{l.minutesPlayed ? `${l.minutesPlayed}'` : '—'}</td>
                <td>{l.goals > 0 ? <span className="badge badge-gold">{l.goals} ⚽</span> : '—'}</td>
                <td>{l.assists > 0 ? <span className="badge badge-blue">{l.assists} 🅰</span> : '—'}</td>
                <td>
                  {l.card === 'Yellow' ? '🟨' :
                   l.card === 'Red' ? '🟥' :
                   l.card === 'SecondYellow' ? '🟨🟥' : '—'}
                </td>
                <td>{l.coachRating ? <span className="badge badge-gold">{l.coachRating}/10</span> : '—'}</td>
                <td className="text-sm text-muted">{l.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Parent RSVP block (before kickoff only) ───────────────────────────────────

function ParentRsvpBlock({ match, toast }) {
  const [children, setChildren] = useState(null)
  const [statuses, setStatuses] = useState({})
  useEffect(() => { playersApi.myChildren().then(setChildren).catch(() => setChildren([])) }, [])

  const confirm = async (childId, status) => {
    toast.info('RSVP për ndeshje — duke dërguar...')
    setStatuses((s) => ({ ...s, [childId]: status }))
  }

  if (!children) return <Spinner />
  if (!children.length) return <EmptyState icon="fa-child" title="Pa fëmijë të lidhur" />

  return (
    <div className="card">
      <h3 className="card-title mb-2">
        <i className="fa-solid fa-hand-pointer" style={{ color: 'var(--primary)' }} /> Konfirmo pjesëmarrjen
      </h3>
      <p className="text-muted text-sm mb-3">
        <i className="fa-solid fa-circle-info" /> Konfirmimi lejohet vetëm para fillimit të ndeshjes.
      </p>
      {children.map((c) => (
        <div key={c.id} className="flex items-center justify-between" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
          <div>
            <span style={{ fontWeight: 600 }}>{c.firstName} {c.lastName}</span>
            <span className="text-xs text-muted" style={{ marginLeft: 8 }}>{c.ageGroupName}</span>
          </div>
          <div className="flex gap-1 items-center">
            {statuses[c.id] && (
              <span className={`badge ${statuses[c.id] === 'Attending' ? 'badge-green' : 'badge-red'}`}>
                {statuses[c.id] === 'Attending' ? '✓ Luan' : '✗ Nuk luan'}
              </span>
            )}
            <button className={`btn btn-sm ${statuses[c.id] === 'Attending' ? 'btn-primary' : 'btn-outline'}`} onClick={() => confirm(c.id, 'Attending')}>
              <i className="fa-solid fa-check" /> Luan
            </button>
            <button className={`btn btn-sm ${statuses[c.id] === 'NotAttending' ? 'btn-danger' : 'btn-outline'}`} onClick={() => confirm(c.id, 'NotAttending')}>
              <i className="fa-solid fa-xmark" /> Nuk luan
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Result modal ─────────────────────────────────────────────────────────────

function ResultModal({ open, match, onClose, onDone, toast }) {
  const [f, setF] = useState({ result: 'Win', goalsFor: 0, goalsAgainst: 0, summary: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (match) setF({
      result: match.result === 'NotPlayed' ? 'Win' : match.result,
      goalsFor: match.goalsFor || 0,
      goalsAgainst: match.goalsAgainst || 0,
      summary: match.summary || '',
    })
  }, [match])

  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      await matchesApi.updateResult(match.id, { ...f, goalsFor: Number(f.goalsFor), goalsAgainst: Number(f.goalsAgainst) })
      toast.success('Rezultati u ruajt.'); onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  if (!open) return null
  return (
    <Modal open={open} onClose={onClose} title="Rezultati i ndeshjes" width={460}>
      <form onSubmit={submit}>
        <div className="form-row">
          <div className="field"><label className="label">Gola pro</label><input type="number" className="input" min="0" value={f.goalsFor} onChange={(e) => setF((x) => ({ ...x, goalsFor: e.target.value }))} /></div>
          <div className="field"><label className="label">Gola kundër</label><input type="number" className="input" min="0" value={f.goalsAgainst} onChange={(e) => setF((x) => ({ ...x, goalsAgainst: e.target.value }))} /></div>
        </div>
        <div className="field"><label className="label">Rezultati</label>
          <select className="select" value={f.result} onChange={(e) => setF((x) => ({ ...x, result: e.target.value }))}>
            <option value="Win">Fitore</option><option value="Draw">Barazim</option><option value="Loss">Humbje</option>
          </select>
        </div>
        <div className="field">
          <label className="label">Shënimet e trajnerit <span className="text-muted text-xs">(opsionale)</span></label>
          <textarea className="textarea" rows={4} placeholder="Vërejtje, lojtarë të dalluar, çfarë duhet të punojmë..." value={f.summary} onChange={(e) => setF((x) => ({ ...x, summary: e.target.value }))} />
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? '...' : <><i className="fa-solid fa-floppy-disk" /> Ruaj të gjitha</>}</button>
      </form>
    </Modal>
  )
}

const StatChip = ({ icon, color, value, label }) => (
  <div className="card flex items-center gap-2" style={{ padding: '12px 16px' }}>
    <div className="stat-icon" style={{ background: color, width: 38, height: 38, fontSize: '0.9rem' }}>
      <i className={`fa-solid ${icon}`} />
    </div>
    <div>
      <div className="stat-value" style={{ fontSize: '1.4rem' }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  </div>
)
