import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { chatApi, usersApi } from '../api/endpoints'
import { apiError } from '../api/client'
import { Spinner, PageHeader, EmptyState, Modal } from '../components/ui/Common'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../auth/AuthContext'
import { fmtTime, initials } from '../lib/format'

export default function Chat() {
  const toast = useToast()
  const { user, hasRole } = useAuth()
  const location = useLocation()
  const [convos, setConvos] = useState(null)
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [modal, setModal] = useState(false)
  const endRef = useRef(null)

  const loadConvos = () => chatApi.conversations().then(setConvos)
  useEffect(() => { loadConvos() }, [])

  // Hap automatikisht bisedën kur vjen nga ParentDashboard me openConversationId
  useEffect(() => {
    if (convos && location.state?.openConversationId) {
      const target = convos.find((c) => c.id === location.state.openConversationId)
      if (target) setActive(target)
    }
  }, [convos, location.state])
  useEffect(() => {
    if (!active) return
    let on = true
    const load = () => chatApi.messages(active.id).then((m) => on && setMessages(m))
    load(); const t = setInterval(load, 5000)
    return () => { on = false; clearInterval(t) }
  }, [active])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (e) => {
    e.preventDefault(); if (!text.trim()) return
    const body = text; setText('')
    try { const m = await chatApi.send({ conversationId: active.id, body, attachmentUrl: null }); setMessages((x) => [...x, m]) }
    catch (err) { toast.error(apiError(err)) }
  }

  if (!convos) return <Spinner />

  return (
    <div>
      <PageHeader title="Mesazhet" subtitle="Komunikim me trajnerët dhe prindërit" icon="fa-comments"
        actions={<button className="btn btn-primary btn-sm" onClick={() => setModal(true)}><i className="fa-solid fa-plus" /> Bisedë e re</button>} />

      <div className="chat-shell card" style={{ padding: 0, display: 'grid', gridTemplateColumns: '300px 1fr', height: '70vh', minHeight: 480, overflow: 'hidden' }}>
        <div style={{ borderRight: '1px solid var(--border)', overflowY: 'auto' }}>
          {convos.length === 0 ? <p className="text-muted text-sm" style={{ padding: 16 }}>Pa biseda ende.</p> : convos.map((c) => (
            <div key={c.id} onClick={() => setActive(c)} className="flex items-center gap-1" style={{ padding: '14px 16px', cursor: 'pointer', borderBottom: '1px solid var(--border)', background: active?.id === c.id ? 'var(--primary-50)' : 'transparent' }}>
              {c.type === 'Direct' && c.otherParticipantPhotoUrl
                ? <img src={c.otherParticipantPhotoUrl} className="avatar avatar-sm" style={{ objectFit: 'cover', borderRadius: '50%' }} alt="" />
                : <div className="avatar avatar-sm">{initials(c.type === 'Direct' && c.otherParticipantName ? c.otherParticipantName : (c.title || 'Bisedë'))}</div>
              }
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.type === 'Direct' && c.otherParticipantName ? c.otherParticipantName : (c.title || (c.type === 'Group' ? 'Grup' : 'Bisedë'))}</div>
                <div className="text-xs text-muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.lastMessage || 'Pa mesazhe'}</div>
              </div>
              {c.unreadCount > 0 && <span className="badge badge-gold">{c.unreadCount}</span>}
            </div>
          ))}
        </div>

        <div className="flex-col" style={{ minWidth: 0, minHeight: 0, height: '100%' }}>
          {!active ? <div className="flex items-center" style={{ flex: 1, justifyContent: 'center', color: 'var(--text-muted)' }}>Zgjidh një bisedë</div> : (
            <>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>
                {active.type === 'Direct' && active.otherParticipantName ? active.otherParticipantName : (active.title || 'Bisedë')}
              </div>
              <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 18, background: 'var(--surface-2)' }}>
                {messages.map((m, i) => {
                  const mine = m.senderUserId === user.id
                  // Shfaq emrin + titullin vetëm herën e parë kur ndryshon dërguesi
                  const showHeader = !mine && m.senderName &&
                    m.senderUserId !== messages[i - 1]?.senderUserId
                  return (
                    <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start', marginBottom: 6 }}>
                      {showHeader && (
                        <div style={{ marginBottom: 4, paddingLeft: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                          {m.senderPhotoUrl
                            ? <img src={m.senderPhotoUrl} alt={m.senderName} style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border)' }} />
                            : <div className="avatar avatar-sm">{initials(m.senderName)}</div>}
                          <div>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)' }}>
                              {m.senderName}
                            </span>
                            {m.senderTitle && (
                              <span style={{ fontSize: '0.70rem', color: 'var(--text-muted)', marginLeft: 6 }}>
                                {m.senderTitle}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                      <div style={{
                        maxWidth: '70%', padding: '9px 14px',
                        borderRadius: mine ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                        background: mine ? 'var(--primary)' : '#fff',
                        color: mine ? '#fff' : 'var(--text-h)',
                        boxShadow: 'var(--shadow-sm)'
                      }}>
                        <div style={{ fontSize: '0.92rem' }}>{m.body}</div>
                        <div style={{ fontSize: '0.66rem', opacity: 0.7, textAlign: 'right', marginTop: 2 }}>
                          {fmtTime(m.sentAt)}
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={endRef} />
              </div>
              <form onSubmit={send} className="flex gap-1" style={{ padding: 14, borderTop: '1px solid var(--border)' }}>
                <input className="input" placeholder="Shkruaj një mesazh..." value={text} onChange={(e) => setText(e.target.value)} />
                <button className="btn btn-primary"><i className="fa-solid fa-paper-plane" /></button>
              </form>
            </>
          )}
        </div>
      </div>

      <NewConvoModal open={modal} canPickRole={hasRole('Admin', 'Trainer')} onClose={() => setModal(false)} onDone={(c) => { setModal(false); loadConvos(); setActive(c) }} toast={toast} />
    </div>
  )
}

function NewConvoModal({ open, canPickRole, onClose, onDone, toast }) {
  const [people, setPeople] = useState([])
  const [role, setRole] = useState('Trainer')
  const [sel, setSel] = useState([])
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) usersApi.byRole(role).then(setPeople).catch(() => setPeople([])) }, [open, role])
  const toggle = (id) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id])
  const submit = async (e) => {
    e.preventDefault(); if (!sel.length) return; setBusy(true)
    try { const c = await chatApi.start({ type: sel.length > 1 ? 'Group' : 'Direct', title: title || null, ageGroupId: null, participantUserIds: sel }); toast.success('Biseda u krijua.'); onDone(c) }
    catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title="Bisedë e re">
      <form onSubmit={submit}>
        {canPickRole && <div className="field"><label className="label">Kërko</label>
          <select className="select" value={role} onChange={(e) => { setRole(e.target.value); setSel([]) }}>
            <option value="Trainer">Trajnerë</option><option value="Parent">Prindër</option><option value="Admin">Administratorë</option>
          </select></div>}
        <div className="field"><label className="label">Titulli (opsional)</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="field"><label className="label">Pjesëmarrësit</label>
          <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
            {people.length === 0 ? <p className="text-muted text-sm" style={{ padding: 12 }}>Pa përdorues.</p> : people.map((u) => (
              <label key={u.id} className="flex items-center gap-1" style={{ padding: '9px 12px', borderBottom: '1px solid var(--border)', cursor: 'pointer' }}>
                <input type="checkbox" checked={sel.includes(u.id)} onChange={() => toggle(u.id)} />
                <span>{u.fullName}</span><span className="text-xs text-muted">{u.email}</span>
              </label>
            ))}
          </div>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy || !sel.length}>{busy ? '...' : 'Fillo bisedën'}</button>
      </form>
    </Modal>
  )
}
