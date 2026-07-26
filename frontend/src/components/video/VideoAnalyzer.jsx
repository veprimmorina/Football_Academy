import { useEffect, useMemo, useRef, useState } from 'react'
import { apiError } from '../../api/client'
import { playersApi, videoAnalysisApi } from '../../api/endpoints'
import { useToast } from '../ui/Toast'

const TAG_OPTIONS = ['Goal', 'Pressing', 'Mistake', 'BuildUp', 'Transition', 'SetPiece']
const SPEED_OPTIONS = [0.5, 1, 2]
const TOOL_TEMPLATES = [
  { key: 'freehand', label: 'Freehand', icon: 'fa-signature' },
  { key: 'arrow', label: 'Arrow', icon: 'fa-arrow-right' },
  { key: 'circle', label: 'Circle', icon: 'fa-circle' },
  { key: 'rectangle', label: 'Rectangle', icon: 'fa-square' },
  { key: 'text', label: 'Text', icon: 'fa-font' },
]

const FRAME_STEP = 1 / 25

const formatTime = (seconds = 0) => {
  const sec = Math.max(0, Math.floor(seconds))
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const getPoint = (evt, canvas) => {
  const rect = canvas.getBoundingClientRect()
  return {
    x: evt.clientX - rect.left,
    y: evt.clientY - rect.top,
  }
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

const isShapeVisibleAt = (shape, time) => {
  if (shape.visibleFrom == null || shape.visibleTo == null) return true
  return time >= shape.visibleFrom && time <= shape.visibleTo
}

const normalizeShapeTime = (shape, fallbackStart, fallbackDuration) => {
  const start = Number.isFinite(shape.visibleFrom) ? Math.max(0, shape.visibleFrom) : Math.max(0, fallbackStart)
  const fallbackEnd = start + Math.max(0.1, fallbackDuration)
  const endRaw = Number.isFinite(shape.visibleTo) ? shape.visibleTo : fallbackEnd
  const end = Math.max(start + 0.05, endRaw)
  return { ...shape, visibleFrom: start, visibleTo: end }
}

const drawArrow = (ctx, from, to, color) => {
  const headLen = 12
  const angle = Math.atan2(to.y - from.y, to.x - from.x)

  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = 3

  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(to.x, to.y)
  ctx.lineTo(to.x - headLen * Math.cos(angle - Math.PI / 6), to.y - headLen * Math.sin(angle - Math.PI / 6))
  ctx.lineTo(to.x - headLen * Math.cos(angle + Math.PI / 6), to.y - headLen * Math.sin(angle + Math.PI / 6))
  ctx.closePath()
  ctx.fill()
}

const drawShape = (ctx, shape) => {
  ctx.strokeStyle = shape.color
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (shape.type === 'freehand') {
    if (!shape.points?.length) return
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(shape.points[0].x, shape.points[0].y)
    shape.points.slice(1).forEach((point) => ctx.lineTo(point.x, point.y))
    ctx.stroke()
    return
  }

  if (shape.type === 'arrow') {
    drawArrow(ctx, shape.from, shape.to, shape.color)
    return
  }

  if (shape.type === 'circle') {
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(shape.center.x, shape.center.y, shape.radius, 0, Math.PI * 2)
    ctx.stroke()
    return
  }

  if (shape.type === 'rectangle') {
    ctx.lineWidth = 3
    ctx.strokeRect(shape.x, shape.y, shape.width, shape.height)
    return
  }

  if (shape.type === 'text') {
    ctx.fillStyle = shape.color
    ctx.font = `${shape.fontWeight || 700} ${shape.fontSize || 20}px Inter, sans-serif`
    ctx.fillText(shape.text || 'Text', shape.x, shape.y)
  }
}

const drawTrackedPoint = (ctx, point, label) => {
  ctx.save()
  ctx.fillStyle = 'rgba(234, 179, 8, 0.18)'
  ctx.beginPath()
  ctx.arc(point.x, point.y, 28, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#eab308'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(point.x, point.y, 12, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#111827'
  ctx.font = '12px Inter, sans-serif'
  ctx.fillText(label, point.x + 16, point.y - 12)
  ctx.restore()
}

const interpolateTrackPoint = (track = [], time) => {
  if (!track.length) return null
  if (time <= track[0].time) return track[0]

  for (let i = 0; i < track.length - 1; i += 1) {
    const a = track[i]
    const b = track[i + 1]
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time
      if (span <= 0.0001) return a
      const t = (time - a.time) / span
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        time,
      }
    }
  }

  return track[track.length - 1]
}

const sortTrack = (track = []) => [...track].sort((a, b) => a.time - b.time)

const pointToSegmentDistance = (p, a, b) => {
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (dx === 0 && dy === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  const projX = a.x + t * dx
  const projY = a.y + t * dy
  return Math.hypot(p.x - projX, p.y - projY)
}

const hitTestShape = (shape, point) => {
  if (shape.type === 'circle') {
    const d = Math.hypot(point.x - shape.center.x, point.y - shape.center.y)
    return Math.abs(d - shape.radius) <= 10 || d <= shape.radius
  }

  if (shape.type === 'rectangle') {
    const minX = Math.min(shape.x, shape.x + shape.width)
    const maxX = Math.max(shape.x, shape.x + shape.width)
    const minY = Math.min(shape.y, shape.y + shape.height)
    const maxY = Math.max(shape.y, shape.y + shape.height)
    return point.x >= minX - 6 && point.x <= maxX + 6 && point.y >= minY - 6 && point.y <= maxY + 6
  }

  if (shape.type === 'arrow') {
    return pointToSegmentDistance(point, shape.from, shape.to) <= 10
  }

  if (shape.type === 'freehand') {
    if (!shape.points?.length) return false
    return shape.points.some((p) => Math.hypot(point.x - p.x, point.y - p.y) <= 8)
  }

  if (shape.type === 'text') {
    const b = getShapeBounds(shape)
    if (!b) return false
    return point.x >= b.left - 6 && point.x <= b.left + b.width + 6 && point.y >= b.top - 6 && point.y <= b.top + b.height + 6
  }

  return false
}

const scaleShape = (shape, factor) => {
  if (shape.type === 'circle') {
    return { ...shape, radius: Math.max(6, shape.radius * factor) }
  }

  if (shape.type === 'rectangle') {
    const cx = shape.x + shape.width / 2
    const cy = shape.y + shape.height / 2
    const w = shape.width * factor
    const h = shape.height * factor
    return { ...shape, x: cx - w / 2, y: cy - h / 2, width: w, height: h }
  }

  if (shape.type === 'arrow') {
    const cx = (shape.from.x + shape.to.x) / 2
    const cy = (shape.from.y + shape.to.y) / 2
    return {
      ...shape,
      from: { x: cx + (shape.from.x - cx) * factor, y: cy + (shape.from.y - cy) * factor },
      to: { x: cx + (shape.to.x - cx) * factor, y: cy + (shape.to.y - cy) * factor },
    }
  }

  if (shape.type === 'freehand' && shape.points?.length) {
    const cx = shape.points.reduce((s, p) => s + p.x, 0) / shape.points.length
    const cy = shape.points.reduce((s, p) => s + p.y, 0) / shape.points.length
    return {
      ...shape,
      points: shape.points.map((p) => ({ x: cx + (p.x - cx) * factor, y: cy + (p.y - cy) * factor })),
    }
  }

  return shape
}

const getShapeBounds = (shape) => {
  if (!shape) return null

  if (shape.type === 'circle') {
    return {
      left: shape.center.x - shape.radius,
      top: shape.center.y - shape.radius,
      width: shape.radius * 2,
      height: shape.radius * 2,
    }
  }

  if (shape.type === 'rectangle') {
    const left = Math.min(shape.x, shape.x + shape.width)
    const right = Math.max(shape.x, shape.x + shape.width)
    const top = Math.min(shape.y, shape.y + shape.height)
    const bottom = Math.max(shape.y, shape.y + shape.height)
    return { left, top, width: right - left, height: bottom - top }
  }

  if (shape.type === 'arrow') {
    const left = Math.min(shape.from.x, shape.to.x)
    const right = Math.max(shape.from.x, shape.to.x)
    const top = Math.min(shape.from.y, shape.to.y)
    const bottom = Math.max(shape.from.y, shape.to.y)
    return { left: left - 6, top: top - 6, width: right - left + 12, height: bottom - top + 12 }
  }

  if (shape.type === 'freehand' && shape.points?.length) {
    const xs = shape.points.map((p) => p.x)
    const ys = shape.points.map((p) => p.y)
    const left = Math.min(...xs)
    const right = Math.max(...xs)
    const top = Math.min(...ys)
    const bottom = Math.max(...ys)
    return { left, top, width: right - left, height: bottom - top }
  }

  if (shape.type === 'text') {
    const size = shape.fontSize || 20
    const text = shape.text || 'Text'
    return {
      left: shape.x,
      top: shape.y - size,
      width: Math.max(30, text.length * size * 0.6),
      height: size * 1.2,
    }
  }

  return null
}

const getResizeHandles = (bounds) => {
  if (!bounds) return []
  const right = bounds.left + bounds.width
  const bottom = bounds.top + bounds.height
  return [
    { key: 'nw', x: bounds.left, y: bounds.top },
    { key: 'ne', x: right, y: bounds.top },
    { key: 'sw', x: bounds.left, y: bottom },
    { key: 'se', x: right, y: bottom },
  ]
}

const hitTestHandle = (bounds, point) => {
  const handles = getResizeHandles(bounds)
  const hit = handles.find((h) => Math.hypot(point.x - h.x, point.y - h.y) <= 10)
  return hit?.key || null
}

const moveShape = (shape, dx, dy) => {
  if (shape.type === 'circle') return { ...shape, center: { x: shape.center.x + dx, y: shape.center.y + dy } }
  if (shape.type === 'rectangle') return { ...shape, x: shape.x + dx, y: shape.y + dy }
  if (shape.type === 'arrow') {
    return {
      ...shape,
      from: { x: shape.from.x + dx, y: shape.from.y + dy },
      to: { x: shape.to.x + dx, y: shape.to.y + dy },
    }
  }
  if (shape.type === 'freehand' && shape.points?.length) {
    return { ...shape, points: shape.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) }
  }
  if (shape.type === 'text') return { ...shape, x: shape.x + dx, y: shape.y + dy }
  return shape
}

const transformShapeByBounds = (shape, fromBounds, toBounds) => {
  const sx = toBounds.width / Math.max(1, fromBounds.width)
  const sy = toBounds.height / Math.max(1, fromBounds.height)
  const mapPoint = (p) => ({
    x: toBounds.left + (p.x - fromBounds.left) * sx,
    y: toBounds.top + (p.y - fromBounds.top) * sy,
  })

  if (shape.type === 'circle') {
    const mappedCenter = mapPoint(shape.center)
    return { ...shape, center: mappedCenter, radius: Math.max(6, shape.radius * ((sx + sy) / 2)) }
  }

  if (shape.type === 'rectangle') {
    const p1 = mapPoint({ x: shape.x, y: shape.y })
    const p2 = mapPoint({ x: shape.x + shape.width, y: shape.y + shape.height })
    return { ...shape, x: p1.x, y: p1.y, width: p2.x - p1.x, height: p2.y - p1.y }
  }

  if (shape.type === 'arrow') {
    return { ...shape, from: mapPoint(shape.from), to: mapPoint(shape.to) }
  }

  if (shape.type === 'freehand' && shape.points?.length) {
    return { ...shape, points: shape.points.map(mapPoint) }
  }

  if (shape.type === 'text') {
    const mapped = mapPoint({ x: shape.x, y: shape.y })
    const size = Math.max(12, (shape.fontSize || 20) * ((sx + sy) / 2))
    return { ...shape, x: mapped.x, y: mapped.y, fontSize: size }
  }

  return shape
}

const resizeBoundsByHandle = (bounds, handle, point) => {
  const minSize = 16
  let left = bounds.left
  let top = bounds.top
  let right = bounds.left + bounds.width
  let bottom = bounds.top + bounds.height

  if (handle.includes('n')) top = Math.min(point.y, bottom - minSize)
  if (handle.includes('s')) bottom = Math.max(point.y, top + minSize)
  if (handle.includes('w')) left = Math.min(point.x, right - minSize)
  if (handle.includes('e')) right = Math.max(point.x, left + minSize)

  return {
    left,
    top,
    width: right - left,
    height: bottom - top,
  }
}

export default function VideoAnalyzer({ videoId }) {
  const toast = useToast()
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const drawingRef = useRef(null)
  const interactionRef = useRef({ mode: null })

  const [timeline, setTimeline] = useState(null)
  const [players, setPlayers] = useState([])

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [mediaDuration, setMediaDuration] = useState(0)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const [scrubTime, setScrubTime] = useState(0)

  const [playerFilter, setPlayerFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('all')

  const [drawingMode, setDrawingMode] = useState(false)
  const [tool, setTool] = useState('freehand')
  const [color, setColor] = useState('#ef4444')
  const [textDraft, setTextDraft] = useState('Pressing Trigger')
  const [defaultShapeDuration, setDefaultShapeDuration] = useState(5)
  const [selectedShapeDuration, setSelectedShapeDuration] = useState(5)
  const [templatePlacementMode, setTemplatePlacementMode] = useState(true)
  const [shapes, setShapes] = useState([])
  const [draftShape, setDraftShape] = useState(null)
  const [selectedShapeIndex, setSelectedShapeIndex] = useState(null)
  const [trackedPlayerId, setTrackedPlayerId] = useState('')
  const [trackingMode, setTrackingMode] = useState(false)
  const [showTrackTrail, setShowTrackTrail] = useState(true)
  const [playerTracks, setPlayerTracks] = useState({})

  const [clipForm, setClipForm] = useState({
    playerId: '',
    tagType: 'Goal',
    timestampStart: 0,
    timestampEnd: 5,
    notes: '',
  })
  const [activeClipId, setActiveClipId] = useState(null)

  const loadTimeline = async () => {
    try {
      const data = await videoAnalysisApi.timeline(videoId)
      setTimeline(data)
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  const loadPlayers = async () => {
    try {
      const res = await playersApi.paged({ page: 1, pageSize: 500 })
      setPlayers((res?.items || []).map((p) => ({ id: p.id, fullName: p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || `Player #${p.id}` })))
    } catch {
      setPlayers([])
    }
  }

  useEffect(() => {
    if (!videoId) return
    loadTimeline()
    loadPlayers()
  }, [videoId])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (selectedShapeIndex == null) return
      const tag = (e.target?.tagName || '').toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        setShapes((prev) => prev.filter((_, idx) => idx !== selectedShapeIndex))
        setSelectedShapeIndex(null)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedShapeIndex])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onTimeUpdate = () => {
      const t = Number(video.currentTime || 0)
      setCurrentTime(t)
    }
    const onDuration = () => {
      const d = Number(video.duration)
      if (Number.isFinite(d) && d > 0) setMediaDuration(d)
    }

    video.addEventListener('play', onPlay)
    video.addEventListener('pause', onPause)
    video.addEventListener('timeupdate', onTimeUpdate)
    video.addEventListener('loadedmetadata', onDuration)
    video.addEventListener('durationchange', onDuration)

    return () => {
      video.removeEventListener('play', onPlay)
      video.removeEventListener('pause', onPause)
      video.removeEventListener('timeupdate', onTimeUpdate)
      video.removeEventListener('loadedmetadata', onDuration)
      video.removeEventListener('durationchange', onDuration)
    }
  }, [])

  useEffect(() => {
    if (!isPlaying) return
    let raf = 0
    const loop = () => {
      const video = videoRef.current
      if (video) setCurrentTime(video.currentTime || 0)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [isPlaying])

  useEffect(() => {
    const timelineDuration = Number(timeline?.duration || 0)
    if (Number.isFinite(timelineDuration) && timelineDuration > 0) {
      setMediaDuration((prev) => Math.max(prev || 0, timelineDuration))
    }
  }, [timeline?.duration])

  useEffect(() => {
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return

    const syncCanvasSize = () => {
      canvas.width = video.clientWidth
      canvas.height = video.clientHeight
    }

    syncCanvasSize()
    window.addEventListener('resize', syncCanvasSize)
    video.addEventListener('loadedmetadata', syncCanvasSize)

    return () => {
      window.removeEventListener('resize', syncCanvasSize)
      video.removeEventListener('loadedmetadata', syncCanvasSize)
    }
  }, [timeline?.videoUrl])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    shapes.forEach((shape) => {
      if (isShapeVisibleAt(shape, currentTime)) drawShape(ctx, shape)
    })
    if (draftShape) drawShape(ctx, draftShape)

    if (selectedShapeIndex != null && shapes[selectedShapeIndex] && isShapeVisibleAt(shapes[selectedShapeIndex], currentTime)) {
      const bounds = getShapeBounds(shapes[selectedShapeIndex])
      if (bounds) {
        ctx.save()
        ctx.strokeStyle = '#60a5fa'
        ctx.setLineDash([6, 4])
        ctx.lineWidth = 1.5
        ctx.strokeRect(bounds.left, bounds.top, bounds.width, bounds.height)
        ctx.setLineDash([])

        getResizeHandles(bounds).forEach((h) => {
          ctx.fillStyle = '#ffffff'
          ctx.strokeStyle = '#2563eb'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.rect(h.x - 5, h.y - 5, 10, 10)
          ctx.fill()
          ctx.stroke()
        })
        ctx.restore()
      }
    }

    if (trackedPlayerId) {
      const track = sortTrack(playerTracks[trackedPlayerId] || [])
      const current = interpolateTrackPoint(track, currentTime)
      const trackedPlayerName = players.find((p) => String(p.id) === String(trackedPlayerId))?.fullName || 'Tracked Player'

      if (showTrackTrail && track.length > 1) {
        const visible = track.filter((p) => p.time <= currentTime)
        if (visible.length > 1) {
          ctx.save()
          ctx.strokeStyle = 'rgba(234, 179, 8, 0.8)'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(visible[0].x, visible[0].y)
          visible.slice(1).forEach((p) => ctx.lineTo(p.x, p.y))
          ctx.stroke()
          ctx.restore()
        }
      }

      if (current) drawTrackedPoint(ctx, current, trackedPlayerName)
    }
  }, [shapes, draftShape, selectedShapeIndex, trackedPlayerId, playerTracks, currentTime, players, showTrackTrail])

  const clips = useMemo(() => {
    const source = timeline?.clips || []
    return source.filter((clip) => {
      const byPlayer = playerFilter === 'all' || clip.playerId === Number(playerFilter)
      const byTag = tagFilter === 'all' || clip.tagType === tagFilter
      return byPlayer && byTag
    })
  }, [timeline?.clips, playerFilter, tagFilter])

  const selectedShape = selectedShapeIndex != null ? shapes[selectedShapeIndex] : null
  const computedDuration = Math.max(1, mediaDuration || 0, Number(timeline?.duration || 0))
  const sliderValue = Math.min(isScrubbing ? scrubTime : currentTime, computedDuration)

  useEffect(() => {
    if (selectedShape?.type === 'text') {
      setTextDraft(selectedShape.text || '')
    }
  }, [selectedShape?.type, selectedShape?.text])

  useEffect(() => {
    if (!selectedShape) return
    const from = Number(selectedShape.visibleFrom ?? 0)
    const to = Number(selectedShape.visibleTo ?? (from + defaultShapeDuration))
    setSelectedShapeDuration(Math.max(0.1, to - from))
  }, [selectedShapeIndex, selectedShape?.visibleFrom, selectedShape?.visibleTo, defaultShapeDuration])

  const jumpToClip = (clip) => {
    const video = videoRef.current
    if (!video) return

    video.currentTime = clip.timestampStart
    video.pause()
    setActiveClipId(clip.id)
    setClipForm((prev) => ({
      ...prev,
      playerId: String(clip.playerId),
      tagType: clip.tagType,
      timestampStart: clip.timestampStart,
      timestampEnd: clip.timestampEnd,
      notes: clip.notes || '',
    }))

    const latestOverlay = clip.overlays?.at(-1)
    if (latestOverlay?.jsonCanvasData) {
      try {
        const payload = JSON.parse(latestOverlay.jsonCanvasData)
        if (Array.isArray(payload?.objects)) {
          setShapes(payload.objects.map((shape) => normalizeShapeTime(shape, clip.timestampStart || 0, defaultShapeDuration)))
        }
        if (payload?.tracking && typeof payload.tracking === 'object') setPlayerTracks(payload.tracking)
      } catch {
        setShapes([])
        setPlayerTracks({})
      }
    } else {
      setShapes([])
      setPlayerTracks({})
    }
  }

  const togglePlay = async () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      try {
        await video.play()
      } catch {
        toast.error('Video nuk mund te luhet per momentin. Provo perseri.')
      }
    } else {
      video.pause()
    }
  }

  const skip = (delta) => {
    const video = videoRef.current
    if (!video) return
    const maxDuration = Number.isFinite(video.duration) && video.duration > 0
      ? video.duration
      : computedDuration
    video.currentTime = Math.min(Math.max(0, video.currentTime + delta), maxDuration)
  }

  const seekTo = (time) => {
    const video = videoRef.current
    if (!video) return
    const maxDuration = Number.isFinite(video.duration) && video.duration > 0
      ? video.duration
      : computedDuration
    video.currentTime = Math.min(Math.max(0, time), maxDuration)
  }

  const changeSpeed = (value) => {
    const video = videoRef.current
    const nextRate = Number(value)
    if (!video) return
    video.playbackRate = nextRate
    setPlaybackRate(nextRate)
  }

  const onCanvasDown = (evt) => {
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return
    if (!drawingMode && !trackingMode && shapes.length === 0) return
    if (!video.paused) video.pause()

    const point = getPoint(evt, canvas)
    const shapeStart = Number(currentTime.toFixed(3))
    const createShapeWithTiming = (shape) => normalizeShapeTime(shape, shapeStart, defaultShapeDuration)

    if (!trackingMode) {
      if (selectedShapeIndex != null && shapes[selectedShapeIndex]) {
        const selectedBounds = getShapeBounds(shapes[selectedShapeIndex])
        const handle = hitTestHandle(selectedBounds, point)
        if (handle) {
          interactionRef.current = {
            mode: 'resize',
            index: selectedShapeIndex,
            handle,
            startPoint: point,
            baseShape: shapes[selectedShapeIndex],
            fromBounds: selectedBounds,
          }
          return
        }
      }

      const hitIndex = [...shapes].reverse().findIndex((shape) => isShapeVisibleAt(shape, currentTime) && hitTestShape(shape, point))
      if (hitIndex >= 0) {
        const realIndex = shapes.length - 1 - hitIndex
        setSelectedShapeIndex(realIndex)
        interactionRef.current = {
          mode: 'move',
          index: realIndex,
          startPoint: point,
          baseShape: shapes[realIndex],
        }
        return
      } else {
        setSelectedShapeIndex(null)
        if (!drawingMode) return
      }
    }

    if (trackingMode && trackedPlayerId) {
      const atTime = Number(currentTime.toFixed(3))
      setPlayerTracks((prev) => {
        const existing = sortTrack(prev[trackedPlayerId] || [])
        const idx = existing.findIndex((p) => Math.abs(p.time - atTime) < 0.04)
        const nextPoint = { time: atTime, x: point.x, y: point.y }
        const next = [...existing]
        if (idx >= 0) next[idx] = nextPoint
        else next.push(nextPoint)
        return { ...prev, [trackedPlayerId]: sortTrack(next) }
      })
      return
    }

    if (tool !== 'freehand' && templatePlacementMode) {
      if (tool === 'arrow') {
        setShapes((prev) => {
          const next = [
          ...prev,
          createShapeWithTiming({
            type: 'arrow',
            color,
            from: { x: point.x - 42, y: point.y },
            to: { x: point.x + 42, y: point.y },
          }),
          ]
          setSelectedShapeIndex(next.length - 1)
          return next
        })
        return
      }

      if (tool === 'circle') {
        setShapes((prev) => {
          const next = [
          ...prev,
          createShapeWithTiming({
            type: 'circle',
            color,
            center: { x: point.x, y: point.y },
            radius: 36,
          }),
          ]
          setSelectedShapeIndex(next.length - 1)
          return next
        })
        return
      }

      if (tool === 'rectangle') {
        setShapes((prev) => {
          const next = [
          ...prev,
          createShapeWithTiming({
            type: 'rectangle',
            color,
            x: point.x - 48,
            y: point.y - 28,
            width: 96,
            height: 56,
          }),
          ]
          setSelectedShapeIndex(next.length - 1)
          return next
        })
        return
      }

      if (tool === 'text') {
        setShapes((prev) => {
          const next = [
            ...prev,
            createShapeWithTiming({
              type: 'text',
              color,
              text: textDraft?.trim() || 'Text',
              x: point.x,
              y: point.y,
              fontSize: 22,
              fontWeight: 700,
            }),
          ]
          setSelectedShapeIndex(next.length - 1)
          return next
        })
        return
      }
    }

    if (tool === 'text') {
      setShapes((prev) => {
        const next = [
          ...prev,
          createShapeWithTiming({
            type: 'text',
            color,
            text: textDraft?.trim() || 'Text',
            x: point.x,
            y: point.y,
            fontSize: 22,
            fontWeight: 700,
          }),
        ]
        setSelectedShapeIndex(next.length - 1)
        return next
      })
      return
    }

    if (tool === 'freehand') {
      drawingRef.current = createShapeWithTiming({ type: 'freehand', color, points: [point] })
      setDraftShape(drawingRef.current)
      return
    }

    if (tool === 'arrow') {
      drawingRef.current = createShapeWithTiming({ type: 'arrow', color, from: point, to: point })
      setDraftShape(drawingRef.current)
      return
    }

    if (tool === 'rectangle') {
      drawingRef.current = createShapeWithTiming({ type: 'rectangle', color, x: point.x, y: point.y, width: 0, height: 0 })
      setDraftShape(drawingRef.current)
      return
    }

    drawingRef.current = createShapeWithTiming({ type: 'circle', color, center: point, radius: 0 })
    setDraftShape(drawingRef.current)
  }

  const onCanvasMove = (evt) => {
    const canvas = canvasRef.current
    const interaction = interactionRef.current
    if (!canvas) return

    if (interaction?.mode === 'move' && interaction.baseShape) {
      const point = getPoint(evt, canvas)
      const dx = point.x - interaction.startPoint.x
      const dy = point.y - interaction.startPoint.y
      setShapes((prev) => prev.map((shape, idx) => idx === interaction.index ? moveShape(interaction.baseShape, dx, dy) : shape))
      return
    }

    if (interaction?.mode === 'resize' && interaction.baseShape && interaction.fromBounds) {
      const point = getPoint(evt, canvas)
      const toBounds = resizeBoundsByHandle(interaction.fromBounds, interaction.handle, point)
      setShapes((prev) => prev.map((shape, idx) => idx === interaction.index ? transformShapeByBounds(interaction.baseShape, interaction.fromBounds, toBounds) : shape))
      return
    }

    const current = drawingRef.current
    if (!canvas || !current) return

    const point = getPoint(evt, canvas)
    if (current.type === 'freehand') {
      current.points.push(point)
      setDraftShape({ ...current, points: [...current.points] })
      return
    }

    if (current.type === 'arrow') {
      current.to = point
      setDraftShape({ ...current })
      return
    }

    if (current.type === 'rectangle') {
      current.width = point.x - current.x
      current.height = point.y - current.y
      setDraftShape({ ...current })
      return
    }

    const dx = point.x - current.center.x
    const dy = point.y - current.center.y
    current.radius = Math.sqrt(dx * dx + dy * dy)
    setDraftShape({ ...current })
  }

  const onCanvasUp = () => {
    interactionRef.current = { mode: null }
    if (!drawingRef.current) return
    setShapes((prev) => {
      const next = [...prev, drawingRef.current]
      setSelectedShapeIndex(next.length - 1)
      return next
    })
    drawingRef.current = null
    setDraftShape(null)
  }

  const onCanvasDoubleClick = (evt) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const point = getPoint(evt, canvas)

    const hitIndex = [...shapes].reverse().findIndex((shape) =>
      shape.type === 'text' && isShapeVisibleAt(shape, currentTime) && hitTestShape(shape, point))

    if (hitIndex < 0) return
    const realIndex = shapes.length - 1 - hitIndex
    const shape = shapes[realIndex]
    const nextText = prompt('Edit text overlay:', shape.text || '')
    if (nextText == null) return

    setShapes((prev) => prev.map((s, idx) => idx === realIndex ? { ...s, text: nextText || 'Text' } : s))
    setSelectedShapeIndex(realIndex)
    setTextDraft(nextText || 'Text')
  }

  const saveClip = async () => {
    try {
      if (!clipForm.playerId) {
        toast.error('Select a player before saving the clip.')
        return
      }

      await videoAnalysisApi.createClip({
        videoId,
        playerId: Number(clipForm.playerId),
        tagType: clipForm.tagType,
        timestampStart: Number(clipForm.timestampStart),
        timestampEnd: Number(clipForm.timestampEnd),
        notes: clipForm.notes || null,
      })

      toast.success('Clip saved successfully.')
      await loadTimeline()
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  const saveOverlay = async () => {
    try {
      let clipIdToUse = activeClipId

      if (!clipIdToUse) {
        const fallbackPlayerId = players[0]?.id || 0
        const playerIdCandidate = Number(clipForm.playerId || trackedPlayerId || fallbackPlayerId || 0)
        if (!playerIdCandidate) {
          toast.error('No players available to create a clip. Add/select a player first.')
          return
        }

        const start = Number.isFinite(Number(clipForm.timestampStart))
          ? Number(clipForm.timestampStart)
          : Number(currentTime.toFixed(2))
        const requestedEnd = Number(clipForm.timestampEnd)
        const end = Number.isFinite(requestedEnd) && requestedEnd > start
          ? requestedEnd
          : Number((start + Math.max(0.5, defaultShapeDuration)).toFixed(2))

        const createdClip = await videoAnalysisApi.createClip({
          videoId,
          playerId: playerIdCandidate,
          tagType: clipForm.tagType || 'BuildUp',
          timestampStart: start,
          timestampEnd: end,
          notes: clipForm.notes || null,
        })

        clipIdToUse = createdClip.id
        setActiveClipId(createdClip.id)
        await loadTimeline()
      }

      const canvas = canvasRef.current
      const payload = {
        version: 1,
        width: canvas?.width || 0,
        height: canvas?.height || 0,
        objects: shapes.map((shape) => normalizeShapeTime(shape, currentTime, defaultShapeDuration)),
        tracking: playerTracks,
      }

      await videoAnalysisApi.createOverlay({
        clipId: clipIdToUse,
        frameTimestamp: currentTime,
        jsonCanvasData: JSON.stringify(payload),
      })

      toast.success('Overlay saved successfully.')
      await loadTimeline()
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  if (!timeline) {
    return (
      <div className="card text-muted text-sm">
        Duke ngarkuar timeline-in e videos...
      </div>
    )
  }

  return (
    <section className="video-analyzer-layout" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', gap: 20 }}>
      <div className="card" style={{ overflow: 'hidden', padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface-2)' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-h)' }}>{timeline.videoTitle}</h2>
          <p className="text-sm text-muted">Kohezgjatja: {formatTime(computedDuration)}</p>
        </div>

        <div style={{ padding: 20 }}>
          <div className="relative overflow-hidden rounded-xl bg-black">
            <video
              ref={videoRef}
              src={timeline.videoUrl}
              className="aspect-video w-full"
              controls={false}
              preload="metadata"
              playsInline
              onClick={() => {
                if (!drawingMode) togglePlay()
              }}
            />
            <canvas
              ref={canvasRef}
              onMouseDown={onCanvasDown}
              onMouseMove={onCanvasMove}
              onMouseUp={onCanvasUp}
              onMouseLeave={onCanvasUp}
              onDoubleClick={onCanvasDoubleClick}
              className={`absolute inset-0 ${(drawingMode || trackingMode || shapes.length > 0) ? 'cursor-crosshair pointer-events-auto' : 'pointer-events-none'}`}
            />
          </div>

          <div className="mt-4 card" style={{ background: 'var(--surface-2)', padding: 12 }}>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={togglePlay} className="btn btn-primary btn-sm">
                <i className={`fa-solid ${isPlaying ? 'fa-pause' : 'fa-play'}`} /> {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button type="button" onClick={() => skip(-5)} className="btn btn-outline btn-sm">-5s</button>
              <button type="button" onClick={() => skip(5)} className="btn btn-outline btn-sm">+5s</button>
              <button type="button" onClick={() => skip(-FRAME_STEP)} className="btn btn-outline btn-sm">-1f</button>
              <button type="button" onClick={() => skip(FRAME_STEP)} className="btn btn-outline btn-sm">+1f</button>
              <select
                value={playbackRate}
                onChange={(e) => changeSpeed(e.target.value)}
                className="select"
                style={{ width: 92, padding: '6px 8px' }}
              >
                {SPEED_OPTIONS.map((speed) => (
                  <option key={speed} value={speed}>{speed}x</option>
                ))}
              </select>
              <div className="ml-auto text-sm" style={{ fontWeight: 700, color: 'var(--text-h)' }}>{formatTime(currentTime)}</div>
            </div>

            <div className="mt-2">
              <input
                type="range"
                min={0}
                max={computedDuration}
                step={0.01}
                value={sliderValue}
                onMouseDown={() => setIsScrubbing(true)}
                onMouseUp={() => setIsScrubbing(false)}
                onTouchStart={() => setIsScrubbing(true)}
                onTouchEnd={() => setIsScrubbing(false)}
                onChange={(e) => {
                  const value = Number(e.target.value)
                  setScrubTime(value)
                  seekTo(value)
                }}
                className="full"
              />
            </div>
          </div>

          <div className="mt-4 card" style={{ borderColor: '#f5d890', background: '#fff7df', padding: 12 }}>
            <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
              <label className="text-sm" style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 8 }}>
              <input type="checkbox" checked={drawingMode} onChange={(e) => setDrawingMode(e.target.checked)} />
              Drawing mode (vetem kur video eshte ne pause)
              </label>

            <label className="text-sm" style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 8 }}>
              <input
                type="checkbox"
                checked={trackingMode}
                onChange={(e) => setTrackingMode(e.target.checked)}
                disabled={!trackedPlayerId}
              />
              Tracking mode
            </label>

            <select value={tool} onChange={(e) => setTool(e.target.value)} className="select" style={{ width: 140, padding: '6px 8px' }}>
              {TOOL_TEMPLATES.map((template) => (
                <option key={template.key} value={template.key}>{template.label}</option>
              ))}
            </select>

            <label className="text-xs text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="checkbox"
                checked={templatePlacementMode}
                onChange={(e) => setTemplatePlacementMode(e.target.checked)}
              />
              Template place mode
            </label>

            <input
              className="input"
              style={{ width: 210, padding: '6px 8px' }}
              value={textDraft}
              onChange={(e) => {
                const next = e.target.value
                setTextDraft(next)
                if (selectedShape?.type === 'text' && selectedShapeIndex != null) {
                  setShapes((prev) => prev.map((shape, idx) => idx === selectedShapeIndex ? { ...shape, text: next || 'Text' } : shape))
                }
              }}
              placeholder="Text overlay..."
            />

            <div className="flex items-center gap-1 text-xs text-muted">
              <span>Duration (sec)</span>
              <input
                type="number"
                min="0.5"
                step="0.5"
                className="input"
                style={{ width: 76, padding: '6px 8px' }}
                value={defaultShapeDuration}
                onChange={(e) => setDefaultShapeDuration(Math.max(0.5, Number(e.target.value) || 0.5))}
              />
              <span>s</span>
            </div>

            <select value={color} onChange={(e) => setColor(e.target.value)} className="select" style={{ width: 110, padding: '6px 8px' }}>
              <option value="#ef4444">Red</option>
              <option value="#eab308">Yellow</option>
            </select>

            <button type="button" onClick={() => setShapes([])} className="btn btn-outline btn-sm">
              Clear overlay
            </button>

            <button type="button" onClick={saveOverlay} className="btn btn-gold btn-sm">
              Save overlay
            </button>
            </div>

            <p className="text-xs text-muted mt-1">
              Paint mode: klik shape per select, terhiq per move, terhiq handles ne qoshe per resize, dhe shtyp Delete per fshirje.
            </p>

            {selectedShape && (
              <div className="mt-1 flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
                <span className="text-xs text-muted">Selected shape duration:</span>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  className="input"
                  style={{ width: 86, padding: '5px 8px' }}
                  value={selectedShapeDuration}
                  onChange={(e) => setSelectedShapeDuration(Math.max(0.1, Number(e.target.value) || 0.1))}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setShapes((prev) => prev.map((shape, idx) => {
                      if (idx !== selectedShapeIndex) return shape
                      const start = Math.max(0, Number(currentTime.toFixed(2)))
                      const dur = Math.max(0.1, Number(selectedShapeDuration) || 0.1)
                      return { ...shape, visibleFrom: start, visibleTo: start + dur }
                    }))
                  }}
                >
                  Set from now
                </button>
              </div>
            )}

            <div className="mt-2 flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
              <select
                className="select"
                style={{ width: 220 }}
                value={trackedPlayerId}
                onChange={(e) => setTrackedPlayerId(e.target.value)}
              >
                <option value="">Select player to track</option>
                {players.map((player) => (
                  <option key={player.id} value={String(player.id)}>{player.fullName}</option>
                ))}
              </select>

              <label className="text-xs text-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={showTrackTrail} onChange={(e) => setShowTrackTrail(e.target.checked)} />
                Show trail
              </label>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={!trackedPlayerId}
                onClick={() => {
                  if (!trackedPlayerId) return
                  setPlayerTracks((prev) => ({ ...prev, [trackedPlayerId]: [] }))
                }}
              >
                Clear track
              </button>

              <span className="text-xs text-muted">
                Keyframes: {(playerTracks[trackedPlayerId] || []).length}
              </span>
            </div>
          </div>

          <div className="card mt-2" style={{ padding: 12 }}>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
            <select
              value={clipForm.playerId}
              onChange={(e) => setClipForm((prev) => ({ ...prev, playerId: e.target.value }))}
              className="select"
            >
              <option value="">Select player</option>
              {players.map((player) => (
                <option key={player.id} value={player.id}>{player.fullName}</option>
              ))}
            </select>

            <select
              value={clipForm.tagType}
              onChange={(e) => setClipForm((prev) => ({ ...prev, tagType: e.target.value }))}
              className="select"
            >
              {TAG_OPTIONS.map((tag) => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>

            <input
              placeholder="Notes"
              value={clipForm.notes}
              onChange={(e) => setClipForm((prev) => ({ ...prev, notes: e.target.value }))}
              className="input"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setClipForm((prev) => ({ ...prev, timestampStart: Number(currentTime.toFixed(2)) }))}
                className="btn btn-outline btn-sm"
              >
                Start @{formatTime(currentTime)}
              </button>
              <span className="text-xs text-slate-500">{clipForm.timestampStart}s</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setClipForm((prev) => ({ ...prev, timestampEnd: Number(currentTime.toFixed(2)) }))}
                className="btn btn-outline btn-sm"
              >
                End @{formatTime(currentTime)}
              </button>
              <span className="text-xs text-slate-500">{clipForm.timestampEnd}s</span>
            </div>

            <button type="button" onClick={saveClip} className="btn btn-primary btn-sm">
              Save clip
            </button>
            </div>
          </div>
        </div>
      </div>

      <aside className="card" style={{ height: 'fit-content', padding: 0 }}>
        <div style={{ borderBottom: '1px solid var(--border)', padding: '12px 14px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-h)' }}>Templates</h3>
          <p className="text-xs text-muted">Zgjidh template-in dhe kliko mbi video per ta vendosur.</p>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
            {TOOL_TEMPLATES.map((template) => (
              <button
                key={template.key}
                type="button"
                className={`btn btn-sm ${tool === template.key ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setTool(template.key)
                  setDrawingMode(true)
                }}
                style={{ justifyContent: 'flex-start' }}
              >
                <i className={`fa-solid ${template.icon}`} /> {template.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 mt-2">
            <button type="button" className={`btn btn-sm ${color === '#ef4444' ? 'btn-danger' : 'btn-outline'}`} onClick={() => setColor('#ef4444')}>Red</button>
            <button type="button" className={`btn btn-sm ${color === '#eab308' ? 'btn-gold' : 'btn-outline'}`} onClick={() => setColor('#eab308')}>Yellow</button>
          </div>
        </div>

        <div style={{ borderBottom: '1px solid var(--border)', padding: '12px 14px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-h)' }}>Clip Timeline</h3>
          <p className="text-xs text-muted">Kliko nje clip per te kaluar direkt ne timestamp.</p>
        </div>

        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 8, borderBottom: '1px solid var(--border)', padding: 12 }}>
          <select value={playerFilter} onChange={(e) => setPlayerFilter(e.target.value)} className="select" style={{ padding: '6px 8px' }}>
            <option value="all">All players</option>
            {players.map((player) => (
              <option key={player.id} value={player.id}>{player.fullName}</option>
            ))}
          </select>
          <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} className="select" style={{ padding: '6px 8px' }}>
            <option value="all">All tags</option>
            {TAG_OPTIONS.map((tag) => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
        </div>

        <ul style={{ maxHeight: 720, overflowY: 'auto', padding: 10, display: 'grid', gap: 8 }}>
          {clips.length === 0 && (
            <li className="text-sm text-muted" style={{ border: '1px dashed var(--border)', borderRadius: 10, padding: 14 }}>
              No clips for the current filters.
            </li>
          )}

          {clips.map((clip) => (
            <li key={clip.id}>
              <button
                onClick={() => jumpToClip(clip)}
                className="full"
                style={{
                  border: `1px solid ${activeClipId === clip.id ? 'var(--primary-light)' : 'var(--border)'}`,
                  background: activeClipId === clip.id ? 'var(--primary-50)' : 'var(--surface)',
                  borderRadius: 12,
                  padding: '10px 12px',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="badge badge-blue" style={{ fontSize: '0.65rem' }}>{clip.tagType}</span>
                  <span className="text-xs text-muted">{formatTime(clip.timestampStart)} - {formatTime(clip.timestampEnd)}</span>
                </div>
                <div className="mt-1" style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-h)' }}>{clip.playerName || `Player #${clip.playerId}`}</div>
                {clip.notes && <p className="mt-1 text-xs text-muted">{clip.notes}</p>}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <style>{`
        @media (max-width: 1200px) {
          .video-analyzer-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  )
}
