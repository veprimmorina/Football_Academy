import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { mediaApi, ageGroupsApi } from '../api/endpoints'
import { apiError } from '../api/client'
import { Modal } from '../components/ui/Common'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../auth/AuthContext'
import { fmtDate } from '../lib/format'

// ─── Main page ───────────────────────────────────────────────────────────────

export default function Media() {
  const toast = useToast()
  const { hasRole } = useAuth()
  const staff = hasRole('Admin', 'Trainer')

  // Navigation state
  const [folderId, setFolderId] = useState(null)       // null = root
  const [breadcrumb, setBreadcrumb] = useState([])     // [{id,name},...]
  const [folders, setFolders] = useState([])
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  // Modals
  const [folderModal, setFolderModal] = useState(false)
  const [uploadModal, setUploadModal] = useState(false)
  const [preview, setPreview] = useState(null)
  const [groups, setGroups] = useState([])

  const loadLevel = async (pid) => {
    setLoading(true)
    try {
      const [flist, ilist] = await Promise.all([
        mediaApi.folders(pid),
        mediaApi.list(pid != null ? { folderId: pid } : { noFolder: true }),
      ])
      setFolders(flist)
      setItems(ilist)
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setLoading(false)
    }
  }

  const loadBreadcrumb = async (pid) => {
    if (pid == null) { setBreadcrumb([]); return }
    try { setBreadcrumb(await mediaApi.breadcrumb(pid)) } catch { setBreadcrumb([]) }
  }

  const navigate = (pid) => {
    setFolderId(pid)
    loadLevel(pid)
    loadBreadcrumb(pid)
  }

  useEffect(() => {
    navigate(null)
    ageGroupsApi.all().then(setGroups).catch(() => {})
  }, [])

  const handleDeleteFolder = async (f) => {
    if (f.subFolderCount > 0 || f.itemCount > 0) {
      toast.error('Fshi së pari gjithçka brenda folderit.')
      return
    }
    if (!confirm(`Fshi folderit "${f.name}"?`)) return
    try {
      await mediaApi.deleteFolder(f.id)
      toast.success('Folderi u fshi.')
      loadLevel(folderId)
    } catch (err) { toast.error(apiError(err)) }
  }

  const handleDeleteItem = async (m) => {
    if (!confirm('Fshi këtë foto/video?')) return
    try {
      await mediaApi.remove(m.id)
      toast.success('U fshi.')
      loadLevel(folderId)
    } catch (err) { toast.error(apiError(err)) }
  }

  return (
    <div>
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center" style={{ marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-h)', margin: 0 }}>
            <i className="fa-solid fa-photo-film" style={{ marginRight: 8, color: 'var(--primary)' }} />
            Galeria
          </h1>
          <p className="text-muted" style={{ marginTop: 2 }}>Foto dhe video nga akademia, të organizuara në foldera</p>
        </div>
        {staff && (
          <div className="flex items-center gap-2">
            <button className="btn btn-outline btn-sm" onClick={() => setFolderModal(true)}>
              <i className="fa-solid fa-folder-plus" /> Folder i ri
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setUploadModal(true)}>
              <i className="fa-solid fa-upload" /> Ngarko
            </button>
          </div>
        )}
      </div>

      {/* ── Breadcrumb ──────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        <button
          className="btn btn-ghost btn-sm"
          style={{ color: folderId == null ? 'var(--primary)' : undefined, fontWeight: folderId == null ? 700 : undefined }}
          onClick={() => navigate(null)}
        >
          <i className="fa-solid fa-house" /> Rrënjë
        </button>
        {breadcrumb.map((b, i) => (
          <span key={b.id} className="flex items-center gap-1">
            <i className="fa-solid fa-chevron-right text-xs text-muted" />
            <button
              className="btn btn-ghost btn-sm"
              style={{ color: i === breadcrumb.length - 1 ? 'var(--primary)' : undefined, fontWeight: i === breadcrumb.length - 1 ? 700 : undefined }}
              onClick={() => navigate(b.id)}
            >
              <i className="fa-solid fa-folder" /> {b.name}
            </button>
          </span>
        ))}
      </nav>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: 'var(--primary)' }} />
        </div>
      ) : (
        <>
          {/* ── Sub-folders ───────────────────────────────────────────── */}
          {folders.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <h3 className="text-sm text-muted" style={{ marginBottom: 10, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Foldera</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
                <AnimatePresence>
                  {folders.map((f) => (
                    <motion.div
                      key={f.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="card card-hover"
                      style={{ padding: '14px 16px', cursor: 'pointer', position: 'relative' }}
                      onClick={() => navigate(f.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <i className="fa-solid fa-folder" style={{ fontSize: '1.6rem', color: 'var(--gold)' }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</div>
                        </div>
                      </div>
                      <div className="text-xs text-muted">
                        {f.subFolderCount > 0 && <span>{f.subFolderCount} folder · </span>}
                        {f.itemCount} {f.itemCount === 1 ? 'foto' : 'foto/video'}
                      </div>
                      {staff && (
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ position: 'absolute', top: 6, right: 6, color: 'var(--danger)', padding: '4px 6px' }}
                          onClick={(e) => { e.stopPropagation(); handleDeleteFolder(f) }}
                          title="Fshi folderit"
                        >
                          <i className="fa-solid fa-trash" />
                        </button>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* ── Media items ─────────────────────────────────────────────── */}
          {items.length > 0 ? (
            <div>
              <h3 className="text-sm text-muted" style={{ marginBottom: 10, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Foto &amp; Video ({items.length})
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                <AnimatePresence>
                  {items.map((m) => (
                    <motion.div
                      key={m.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="card"
                      style={{ padding: 0, overflow: 'hidden' }}
                    >
                      <div
                        style={{ aspectRatio: '4/3', background: '#0a1628', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}
                        onClick={() => setPreview(m)}
                      >
                        {m.type === 'Video'
                          ? <div style={{ display: 'grid', placeItems: 'center', height: '100%', color: '#fff' }}>
                              <i className="fa-solid fa-circle-play" style={{ fontSize: '2.8rem' }} />
                            </div>
                          : <img src={m.thumbnailUrl || m.url} alt={m.title} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.25s' }}
                              onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.04)')}
                              onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')} />}
                        {/* Hover overlay */}
                        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0)', transition: 'background 0.2s' }}
                          onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.18)')}
                          onMouseOut={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0)')} />
                      </div>
                      <div style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.title}</div>
                          <div className="text-xs text-muted">{fmtDate(m.createdAt)}</div>
                        </div>
                        {staff && (
                          <button className="btn btn-ghost btn-sm" style={{ flexShrink: 0 }} onClick={() => handleDeleteItem(m)}>
                            <i className="fa-solid fa-trash" style={{ color: 'var(--danger)' }} />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ) : folders.length === 0 ? (
            <div className="card" style={{ padding: 52, textAlign: 'center' }}>
              <i className="fa-solid fa-images" style={{ fontSize: '2.8rem', color: 'var(--text-muted)', marginBottom: 12 }} />
              <p className="text-muted">Ky folder është bosh.</p>
              {staff && (
                <div className="flex items-center justify-center gap-2 mt-3">
                  <button className="btn btn-outline btn-sm" onClick={() => setFolderModal(true)}>
                    <i className="fa-solid fa-folder-plus" /> Folder i ri
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={() => setUploadModal(true)}>
                    <i className="fa-solid fa-upload" /> Ngarko foto
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </>
      )}

      {/* ── Modals ──────────────────────────────────────────────────── */}
      <FolderModal
        open={folderModal}
        parentFolderId={folderId}
        onClose={() => setFolderModal(false)}
        onDone={() => { setFolderModal(false); loadLevel(folderId) }}
        toast={toast}
      />

      <UploadModal
        open={uploadModal}
        currentFolderId={folderId}
        groups={groups}
        onClose={() => setUploadModal(false)}
        onDone={() => { setUploadModal(false); loadLevel(folderId) }}
        toast={toast}
      />

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.title} width={860}>
        {preview && (
          preview.type === 'Video'
            ? <video src={preview.url} controls style={{ width: '100%', borderRadius: 8 }} />
            : <img src={preview.url} alt={preview?.title} style={{ width: '100%', borderRadius: 8, display: 'block' }} />
        )}
        {preview?.description && <p className="text-muted mt-2">{preview.description}</p>}
      </Modal>
    </div>
  )
}

// ─── Create Folder Modal ─────────────────────────────────────────────────────

function FolderModal({ open, parentFolderId, onClose, onDone, toast }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (open) { setName(''); setDesc('') } }, [open])

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    try {
      await mediaApi.createFolder({ name: name.trim(), description: desc || null, parentFolderId: parentFolderId ?? null })
      toast.success('Folderi u krijua!')
      onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title="Folder i ri" width={400}>
      <form onSubmit={submit}>
        <div className="field">
          <label className="label">Emri i folderit *</label>
          <input
            className="input"
            placeholder="p.sh. Trajnim Janar 2026"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            required
          />
        </div>
        <div className="field">
          <label className="label">Përshkrimi <span className="text-muted">(opsional)</span></label>
          <input
            className="input"
            placeholder="Përshkrim i shkurtër..."
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </div>
        {parentFolderId != null && (
          <p className="text-xs text-muted mb-3">
            <i className="fa-solid fa-folder-tree" style={{ marginRight: 4, color: 'var(--primary)' }} />
            Do të krijohet brenda folderit aktual.
          </p>
        )}
        <button className="btn btn-primary btn-block" disabled={busy || !name.trim()}>
          {busy ? 'Duke krijuar...' : <><i className="fa-solid fa-folder-plus" /> Krijo folder</>}
        </button>
      </form>
    </Modal>
  )
}

// ─── Upload Modal ────────────────────────────────────────────────────────────

function UploadModal({ open, currentFolderId, groups, onClose, onDone, toast }) {
  const emptyForm = { title: '', description: '', type: 'Photo', season: '', ageGroupId: '', file: null, url: '' }
  const [f, setF] = useState(emptyForm)
  const [mode, setMode] = useState('file')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)
  const fileRef = useRef(null)

  useEffect(() => { if (open) { setF(emptyForm); setPreview(null); setMode('file') } }, [open])

  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setF((x) => ({ ...x, file, title: x.title || file.name.replace(/\.[^.]+$/, '') }))
    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (ev) => setPreview(ev.target.result)
      reader.readAsDataURL(file)
    } else {
      setPreview(null)
    }
  }

  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      if (mode === 'file') {
        if (!f.file) { toast.error('Zgjidh një skedar.'); setBusy(false); return }
        await mediaApi.upload({
          File: f.file, Title: f.title, Description: f.description || undefined,
          Type: f.type, Season: f.season || undefined,
          AgeGroupId: f.ageGroupId || undefined,
          FolderId: currentFolderId ?? undefined,
        })
      } else {
        await mediaApi.create({
          title: f.title, description: f.description || null, type: f.type,
          url: f.url, thumbnailUrl: null, season: f.season || null,
          ageGroupId: f.ageGroupId ? Number(f.ageGroupId) : null,
          playerId: null, matchId: null,
          folderId: currentFolderId ?? null,
        })
      }
      toast.success('U ngarkua.'); onDone()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title="Ngarko media" width={520}>
      {/* Mode tabs */}
      <div className="flex gap-1 mb-3">
        <button className={`btn btn-sm ${mode === 'file' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setMode('file')}>
          <i className="fa-solid fa-file-image" /> Skedar
        </button>
        <button className={`btn btn-sm ${mode === 'url' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setMode('url')}>
          <i className="fa-brands fa-youtube" /> Link (YouTube)
        </button>
      </div>

      <form onSubmit={submit}>
        {/* File picker or URL */}
        {mode === 'file' ? (
          <div className="field">
            <label className="label">Skedari *</label>
            {!f.file ? (
              <div
                onClick={() => fileRef.current?.click()}
                style={{ border: '2px dashed var(--border)', borderRadius: 'var(--radius)', padding: '28px 16px', textAlign: 'center', cursor: 'pointer', transition: 'border-color 0.2s' }}
                onMouseOver={(e) => (e.currentTarget.style.borderColor = 'var(--primary)')}
                onMouseOut={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
              >
                <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: 8 }} />
                <p className="text-sm text-muted">Kliko ose zvarrit një foto / video</p>
                <p className="text-xs text-muted">JPG, PNG, WEBP, MP4 — max 200 MB</p>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {preview
                  ? <img src={preview} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} />
                  : <div style={{ width: 64, height: 64, background: 'var(--bg-alt)', borderRadius: 8, display: 'grid', placeItems: 'center' }}><i className="fa-solid fa-video" style={{ fontSize: '1.5rem', color: 'var(--primary)' }} /></div>}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{f.file.name}</div>
                  <div className="text-xs text-muted">{(f.file.size / 1024 / 1024).toFixed(2)} MB</div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setF((x) => ({ ...x, file: null })); setPreview(null) }}>
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>
            )}
            <input ref={fileRef} type="file" hidden accept="image/*,video/*" onChange={handleFile} />
          </div>
        ) : (
          <div className="field">
            <label className="label">URL *</label>
            <input className="input" required value={f.url} onChange={(e) => setF((x) => ({ ...x, url: e.target.value }))} placeholder="https://youtube.com/watch?v=..." />
          </div>
        )}

        <div className="field">
          <label className="label">Titulli *</label>
          <input className="input" required value={f.title} onChange={(e) => setF((x) => ({ ...x, title: e.target.value }))} placeholder="p.sh. Trajnimi i Mërkurës" />
        </div>

        <div className="form-row">
          <div className="field">
            <label className="label">Lloji</label>
            <select className="select" value={f.type} onChange={(e) => setF((x) => ({ ...x, type: e.target.value }))}>
              <option value="Photo">Foto</option>
              <option value="Video">Video</option>
              <option value="Highlight">Highlight</option>
            </select>
          </div>
          <div className="field">
            <label className="label">Grupmosha</label>
            <select className="select" value={f.ageGroupId} onChange={(e) => setF((x) => ({ ...x, ageGroupId: e.target.value }))}>
              <option value="">— Të gjitha —</option>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
        </div>

        <div className="field">
          <label className="label">Përshkrimi <span className="text-muted">(opsional)</span></label>
          <textarea className="textarea" rows={2} value={f.description} onChange={(e) => setF((x) => ({ ...x, description: e.target.value }))} />
        </div>

        {currentFolderId != null && (
          <p className="text-xs text-muted mb-3">
            <i className="fa-solid fa-folder-open" style={{ color: 'var(--gold)', marginRight: 4 }} />
            Do të ngarkohet brenda folderit aktual.
          </p>
        )}

        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Duke ngarkuar...</> : <><i className="fa-solid fa-upload" /> Ngarko</>}
        </button>
      </form>
    </Modal>
  )
}
