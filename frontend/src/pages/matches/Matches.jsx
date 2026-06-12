import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { matchesApi, ageGroupsApi, seasonsApi, playersApi } from '../../api/endpoints'
import { apiError } from '../../api/client'
import { Spinner, PageHeader, EmptyState, Modal, StatusBadge } from '../../components/ui/Common'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../auth/AuthContext'
import { fmtDateTime, matchTypeLabels, matchResultLabels, positionLabels, toIso } from '../../lib/format'

const resultTone = { Win: 'green', Draw: 'amber', Loss: 'red', NotPlayed: 'gray' }

export default function Matches() {
  const toast = useToast()
  const navigate = useNavigate()
  const { hasRole } = useAuth()
  const isAdmin   = hasRole('Admin')
  const isTrainer = hasRole('Trainer')
  const isParent  = hasRole('Parent', 'Player')
  const staff     = isAdmin || isTrainer

  const [list, setList] = useState(null)
  const [groups, setGroups] = useState([])
  const [seasons, setSeasons] = useState([])
  const [ageGroupId, setAgeGroupId] = useState('')
  const [seasonId, setSeasonId] = useState('')
  const [modal, setModal] = useState(false)

  const load = () => {
    setList(null)
    const sid = seasonId ? Number(seasonId) : undefined
    if (isParent)  return matchesApi.mine(sid).then(setList)
    if (isTrainer) return matchesApi.myGroups(sid).then(setList)
    return matchesApi.list({ ageGroupId: ageGroupId || undefined, seasonId: sid }).then(setList)
  }

  useEffect(() => {
    if (isAdmin)        ageGroupsApi.all().then(setGroups)
    else if (isTrainer) ageGroupsApi.mine().then(setGroups)
    seasonsApi.all().then(setSeasons).catch(() => {})
  }, [])
  useEffect(() => { load() }, [ageGroupId, seasonId])

  const subtitle = isParent
    ? 'Ndeshjet e grupmoshës së fëmijës tuaj'
    : isTrainer
    ? 'Ndeshjet e ekipit tuaj'
    : 'Planifiko dhe regjistro ndeshjet'

  return (
    <div>
      <PageHeader title="Ndeshjet" subtitle={subtitle} icon="fa-futbol"
        actions={staff && <button className="btn btn-primary" onClick={() => setModal(true)}><i className="fa-solid fa-plus" /> Ndeshje e re</button>} />

      {/* Filters */}
      <div className="flex items-center gap-2 mb-3" style={{ flexWrap: 'wrap' }}>
        <select className="select" style={{ minWidth: 160 }} value={seasonId} onChange={(e) => setSeasonId(e.target.value)}>
          <option value="">Të gjitha sezoni</option>
          {seasons.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}{s.isActive ? ' ★' : ''}
            </option>
          ))}
        </select>

        {isAdmin && (
          <select className="select" style={{ minWidth: 190 }} value={ageGroupId} onChange={(e) => setAgeGroupId(e.target.value)}>
            <option value="">Të gjitha grupmoshat</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        )}
      </div>

      {!list ? <Spinner /> : list.length === 0 ? <EmptyState icon="fa-futbol" title="Pa ndeshje" /> : (
        <div className="grid grid-2">
          {list.map((m) => (
            <div key={m.id} className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => navigate(`/app/matches/${m.id}`)}>
              <div className="flex items-center justify-between mb-1">
                <span className="badge badge-blue">{matchTypeLabels[m.type]}</span>
                <StatusBadge label={matchResultLabels[m.result]} tone={resultTone[m.result]} />
              </div>
              <div className="flex items-center justify-between">
                <h3 style={{ fontSize: '1.1rem' }}>{m.isHome ? 'FC Malisheva' : m.opponent} <span className="text-muted">vs</span> {m.isHome ? m.opponent : 'FC Malisheva'}</h3>
                {m.result !== 'NotPlayed' && <span className="font-head" style={{ fontSize: '1.4rem', color: 'var(--primary)' }}>{m.goalsFor}-{m.goalsAgainst}</span>}
              </div>
              <p className="text-sm text-muted mt-1"><i className="fa-solid fa-clock" /> {fmtDateTime(m.kickOff)} · {m.ageGroupName}</p>
              <p className="text-sm text-muted"><i className="fa-solid fa-location-dot" /> {m.location}
                {m.seasonName && <span style={{ marginLeft: 8, color: 'var(--gold)', fontWeight: 600 }}>· {m.seasonName}</span>}
              </p>
            </div>
          ))}
        </div>
      )}
      <MatchModal open={modal} groups={groups} onClose={() => setModal(false)} onDone={() => { setModal(false); load() }} toast={toast} />
    </div>
  )
}

// ── 2-step match creation modal ───────────────────────────────────────────────

function MatchModal({ open, groups, onClose, onDone, toast }) {
  const emptyForm = { opponent: '', kickOff: '', location: 'Stadiumi i qytetit', isHome: true, type: 'League', competition: '', ageGroupId: '' }
  const [step, setStep] = useState(1)
  const [f, setF] = useState(emptyForm)
  const [busy, setBusy] = useState(false)
  const [createdMatch, setCreatedMatch] = useState(null)
  const [players, setPlayers] = useState([])
  const [calledUpIds, setCalledUpIds] = useState(new Set())
  const [loadingPlayers, setLoadingPlayers] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  useEffect(() => {
    if (open) {
      const defaultGroup = groups.length === 1 ? String(groups[0].id) : ''
      setF({ ...emptyForm, ageGroupId: defaultGroup })
      setStep(1)
      setCreatedMatch(null)
      setPlayers([])
      setCalledUpIds(new Set())
    }
  }, [open, groups])

  // Step 1: create the match
  const submitStep1 = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const match = await matchesApi.create({ ...f, kickOff: toIso(f.kickOff), ageGroupId: Number(f.ageGroupId) })
      toast.success('Ndeshja u krijua.')
      setCreatedMatch(match)
      setStep(2)
      // Load players for the age group
      setLoadingPlayers(true)
      try {
        const result = await playersApi.paged({ ageGroupId: Number(f.ageGroupId), pageSize: 200 })
        setPlayers(result.items || [])
      } finally {
        setLoadingPlayers(false)
      }
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  const togglePlayer = (pid) => setCalledUpIds((prev) => {
    const next = new Set(prev)
    if (next.has(pid)) next.delete(pid); else next.add(pid)
    return next
  })

  const selectAll = () => setCalledUpIds(new Set(players.map((p) => p.id)))
  const clearAll  = () => setCalledUpIds(new Set())

  // Step 2: save called-up list + send invitations
  const submitStep2 = async () => {
    if (calledUpIds.size === 0) { onDone(); return }
    setBusy(true)
    try {
      const appearances = [...calledUpIds].map((pid) => ({
        playerId: pid,
        isCalledUp: true,
        isStarter: false,
        minutesPlayed: 0,
        goals: 0,
        assists: 0,
        card: 'None',
        coachRating: null,
        notes: null,
        positionPlayed: null,
      }))
      await matchesApi.saveLineup(createdMatch.id, {
        matchId: createdMatch.id,
        appearances,
        sendInvitations: true,
      })
      toast.success(`${calledUpIds.size} lojtarë u thirrën dhe u njoftuan.`)
      onDone()
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  const onlyOneGroup = groups.length === 1

  if (!open) return null

  // Step 2 title hint
  const step2Title = createdMatch
    ? `Thirr lojtarët — ${createdMatch.opponent}`
    : 'Thirr lojtarët'

  return (
    <Modal
      open={open}
      onClose={step === 2 ? onDone : onClose}
      title={step === 1 ? 'Ndeshje e re' : step2Title}
      width={step === 2 ? 520 : undefined}
    >
      {/* ── Step indicator ── */}
      <div className="flex items-center gap-2 mb-3" style={{ fontSize: '0.78rem' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4,
          color: step === 1 ? 'var(--primary)' : 'var(--text-muted)', fontWeight: step === 1 ? 700 : 400 }}>
          <span style={{ width: 20, height: 20, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: '0.68rem', fontWeight: 800,
            background: step === 1 ? 'var(--primary)' : 'var(--success)', color: '#fff' }}>
            {step === 1 ? '1' : <i className="fa-solid fa-check" style={{ fontSize: '0.6rem' }} />}
          </span>
          Detajet e ndeshjes
        </span>
        <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        <span style={{ display: 'flex', alignItems: 'center', gap: 4,
          color: step === 2 ? 'var(--primary)' : 'var(--text-muted)', fontWeight: step === 2 ? 700 : 400 }}>
          <span style={{ width: 20, height: 20, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: '0.68rem', fontWeight: 800,
            background: step === 2 ? 'var(--primary)' : 'var(--border)', color: step === 2 ? '#fff' : 'var(--text-muted)' }}>
            2
          </span>
          Thirrja e lojtarëve
        </span>
      </div>

      {step === 1 && (
        <form onSubmit={submitStep1}>
          <div className="field">
            <label className="label">Kundërshtari *</label>
            <input className="input" required value={f.opponent} onChange={set('opponent')} />
          </div>
          <div className="form-row">
            <div className="field">
              <label className="label">Data &amp; ora *</label>
              <input type="datetime-local" className="input" required value={f.kickOff} onChange={set('kickOff')} />
            </div>
            <div className="field">
              <label className="label">Grupmosha *</label>
              {onlyOneGroup ? (
                <div className="input" style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface-2)' }}>
                  <i className="fa-solid fa-layer-group" style={{ color: 'var(--primary)' }} />
                  <strong>{groups[0].name}</strong>
                </div>
              ) : (
                <select className="select" required value={f.ageGroupId} onChange={set('ageGroupId')}>
                  <option value="">— Zgjidh —</option>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              )}
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label className="label">Lloji</label>
              <select className="select" value={f.type} onChange={set('type')}>
                {Object.entries(matchTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="label">Vendas / Mysafir</label>
              <select className="select" value={f.isHome} onChange={(e) => setF((x) => ({ ...x, isHome: e.target.value === 'true' }))}>
                <option value="true">Vendas</option>
                <option value="false">Mysafir</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label className="label">Vendndodhja *</label>
            <input className="input" required value={f.location} onChange={set('location')} />
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? '...' : <><i className="fa-solid fa-arrow-right" /> Krijo &amp; zgjidh lojtarët</>}
          </button>
        </form>
      )}

      {step === 2 && (
        <div>
          <p className="text-sm text-muted mb-3">
            <i className="fa-solid fa-bell" style={{ color: 'var(--primary)', marginRight: 4 }} />
            Zgjidh lojtarët e thirrur. Ata dhe prindërit e tyre do të marrin njoftim automatik.
          </p>

          {loadingPlayers ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}><Spinner /></div>
          ) : (
            <>
              {/* Select all / Clear */}
              <div className="flex items-center gap-2 mb-2">
                <button className="btn btn-sm btn-outline" onClick={selectAll}>
                  <i className="fa-solid fa-check-double" /> Të gjithë
                </button>
                <button className="btn btn-sm btn-outline" onClick={clearAll}>
                  <i className="fa-solid fa-xmark" /> Pastro
                </button>
                <span className="text-sm text-muted" style={{ marginLeft: 'auto' }}>
                  {calledUpIds.size} / {players.length} të zgjedhur
                </span>
              </div>

              {/* Player list */}
              <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
                {players.length === 0 ? (
                  <p className="text-muted text-sm" style={{ padding: 16, textAlign: 'center' }}>
                    <i className="fa-solid fa-users-slash" style={{ marginRight: 6 }} />
                    Nuk ka lojtarë të regjistruar në këtë grupmoshë.
                  </p>
                ) : players.map((p, i) => {
                  const checked = calledUpIds.has(p.id)
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3"
                      style={{
                        padding: '9px 14px',
                        borderBottom: i < players.length - 1 ? '1px solid var(--border)' : 'none',
                        cursor: 'pointer',
                        background: checked ? 'rgba(0,48,135,0.04)' : undefined,
                        transition: 'background 0.1s',
                      }}
                      onClick={() => togglePlayer(p.id)}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePlayer(p.id)}
                        style={{ width: 18, height: 18, flexShrink: 0 }}
                      />
                      {p.photoUrl
                        ? <img src={p.photoUrl} style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} alt={p.fullName} />
                        : <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,var(--primary-dark),var(--primary))', display: 'grid', placeItems: 'center', fontSize: '0.65rem', fontWeight: 800, color: '#fff', flexShrink: 0 }}>
                            {p.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>}
                      <span style={{ fontWeight: checked ? 700 : 400, flex: 1 }}>{p.fullName}</span>
                      <span className="text-xs text-muted">
                        {positionLabels[p.position] || p.position}
                        {p.jerseyNumber ? ` · #${p.jerseyNumber}` : ''}
                      </span>
                    </div>
                  )
                })}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 mt-3">
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={busy || calledUpIds.size === 0}
                  onClick={submitStep2}
                >
                  {busy
                    ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                    : <><i className="fa-solid fa-bell" /> Thirr &amp; Njofto ({calledUpIds.size})</>}
                </button>
                <button className="btn btn-outline" onClick={onDone} disabled={busy}>
                  Kalo
                </button>
              </div>
              <p className="text-xs text-muted mt-2" style={{ textAlign: 'center' }}>
                "Kalo" krijon ndeshjen pa thirrur lojtarë — mund t'i shtoni më vonë tek ndeshja.
              </p>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}
