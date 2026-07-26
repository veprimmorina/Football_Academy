import { useEffect, useMemo, useState } from 'react'
import { apiError } from '../api/client'
import { videoAnalysisApi } from '../api/endpoints'
import VideoAnalyzer from '../components/video/VideoAnalyzer'
import { EmptyState, PageHeader, Spinner } from '../components/ui/Common'
import { useToast } from '../components/ui/Toast'

const fmtDateTime = (iso) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString()
}

export default function VideoAnalysis() {
  const toast = useToast()

  const [videos, setVideos] = useState(null)
  const [selectedVideoId, setSelectedVideoId] = useState(0)

  const [uploading, setUploading] = useState(false)
  const [uploadForm, setUploadForm] = useState({
    title: '',
    duration: '',
    file: null,
  })

  const loadVideos = async (preferId = null) => {
    try {
      const list = await videoAnalysisApi.listVideos()
      setVideos(list)

      if (preferId && list.some((v) => v.id === preferId)) {
        setSelectedVideoId(preferId)
        return
      }

      if (selectedVideoId > 0 && list.some((v) => v.id === selectedVideoId)) return
      setSelectedVideoId(list[0]?.id || 0)
    } catch (err) {
      setVideos([])
      toast.error(apiError(err))
    }
  }

  useEffect(() => {
    loadVideos()
  }, [])

  const selectedVideo = useMemo(
    () => (videos || []).find((v) => v.id === selectedVideoId) || null,
    [videos, selectedVideoId]
  )

  const uploadVideo = async (evt) => {
    evt.preventDefault()
    if (!uploadForm.file) {
      toast.error('Zgjidh nje video per ngarkim.')
      return
    }

    setUploading(true)
    try {
      const created = await videoAnalysisApi.uploadVideo({
        file: uploadForm.file,
        title: uploadForm.title,
        duration: Number(uploadForm.duration || 0),
      })

      toast.success('Video u ngarkua me sukses.')
      setUploadForm({ title: '', duration: '', file: null })
      await loadVideos(created.id)
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setUploading(false)
    }
  }

  if (!videos) return <Spinner />

  return (
    <div>
      <PageHeader
        title="Video Analysis"
        subtitle="Tagim i klipeve dhe analiza vizuale mbi video"
        icon="fa-magnifying-glass-chart"
      />

      <div className="card mb-3">
        <form onSubmit={uploadVideo} className="grid" style={{ gridTemplateColumns: '2fr 1fr 2fr auto', gap: 12 }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label">Titulli *</label>
            <input
              className="input"
              placeholder="p.sh. Analiza taktike U17 - Java 3"
              required
              value={uploadForm.title}
              onChange={(e) => setUploadForm((prev) => ({ ...prev, title: e.target.value }))}
            />
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label">Kohezgjatja (sek)</label>
            <input
              className="input"
              type="number"
              min="0"
              step="0.01"
              value={uploadForm.duration}
              onChange={(e) => setUploadForm((prev) => ({ ...prev, duration: e.target.value }))}
            />
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label">Video file *</label>
            <input
              className="input"
              type="file"
              accept="video/*"
              required
              onChange={(e) => setUploadForm((prev) => ({ ...prev, file: e.target.files?.[0] || null }))}
            />
          </div>

          <div className="field" style={{ marginBottom: 0, alignSelf: 'end' }}>
            <button className="btn btn-primary" disabled={uploading}>
              <i className="fa-solid fa-cloud-arrow-up" /> {uploading ? 'Duke ngarkuar...' : 'Ngarko video'}
            </button>
          </div>
        </form>
      </div>

      <div className="card mb-3">
        <div className="field" style={{ marginBottom: 0 }}>
          <label className="label">Video aktive</label>
          <select
            className="select"
            value={selectedVideoId || ''}
            onChange={(e) => setSelectedVideoId(Number(e.target.value) || 0)}
          >
            {videos.length === 0 && <option value="">Nuk ka video te ngarkuara</option>}
            {videos.map((video) => (
              <option key={video.id} value={video.id}>
                {video.title} • {video.duration?.toFixed?.(1) ?? video.duration}s • {fmtDateTime(video.createdAt)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedVideo ? (
        <VideoAnalyzer videoId={selectedVideo.id} />
      ) : (
        <EmptyState
          icon="fa-video-slash"
          title="Nuk ka video per analizim"
          hint="Ngarko videon e pare me formularin me siper."
        />
      )}

      <style>{`
        @media (max-width: 1080px) {
          .card form.grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}
