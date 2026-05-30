'use client'
import { useEffect, useState, useCallback, useRef } from 'react'
import {
  Box, Typography, Card, CardContent, Button, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert,
  Skeleton, Stack, Switch, FormControlLabel, Divider, InputAdornment,
  LinearProgress, CircularProgress,
} from '@mui/material'
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  Refresh as RefreshIcon, VideoLibrary as EmptyIcon,
  YouTube as YouTubeIcon, Link as LinkIcon,
  Visibility as VisibleIcon, VisibilityOff as HiddenIcon,
  PlayArrow as PlayIcon, CloudUpload as UploadIcon,
  CheckCircle as CheckIcon, Image as ImageIcon,
} from '@mui/icons-material'
import { api, type ShortVideo } from '@/services/api'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function detectType(url: string): string {
  const u = url.toLowerCase()
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'YOUTUBE'
  if (u.includes('tiktok.com'))                            return 'TIKTOK'
  if (u.includes('instagram.com'))                         return 'INSTAGRAM'
  return 'DIRECT'
}

function extractYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  return m?.[1] ?? null
}

function youTubeThumbnail(url: string): string | null {
  const id = extractYouTubeId(url)
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null
}

/** Fetch thumbnail URL for a TikTok/YouTube link via our backend oEmbed proxy */
async function fetchOembedThumbnail(videoUrl: string): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE}/oembed?url=${encodeURIComponent(videoUrl)}`)
    if (!res.ok) return null
    const data = await res.json()
    return data.thumbnail_url ?? null
  } catch {
    return null
  }
}

function typeLabel(t?: string) {
  const map: Record<string, { label: string; color: string }> = {
    YOUTUBE:   { label: 'YouTube',   color: '#FF0000' },
    TIKTOK:    { label: 'TikTok',    color: '#010101' },
    INSTAGRAM: { label: 'Instagram', color: '#E1306C' },
    DIRECT:    { label: 'Vídeo',     color: '#607d8b' },
  }
  return map[t ?? 'DIRECT'] ?? map['DIRECT']
}

function getCardThumb(v: ShortVideo): string | null {
  if (v.thumbnailUrl) return v.thumbnailUrl
  if (v.sourceType === 'YOUTUBE') return youTubeThumbnail(v.videoUrl)
  return null
}

const EMPTY: Partial<ShortVideo> = {
  pageKey: 'formation', title: '', description: '',
  videoUrl: '', thumbnailUrl: '', displayOrder: 0, enabled: true,
}

// ─── Upload helpers ───────────────────────────────────────────────────────────

/** Upload a video file to the backend, returns the hosted URL */
async function uploadVideoFile(
  file: File,
  token: string | null,
  onProgress: (pct: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const formData = new FormData()
    formData.append('file', file)

    const xhr = new XMLHttpRequest()
    xhr.upload.addEventListener('progress', e => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    })
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const data = JSON.parse(xhr.responseText)
        resolve(data.url)
      } else {
        try {
          const err = JSON.parse(xhr.responseText)
          reject(new Error(err.error || `Upload failed (${xhr.status})`))
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`))
        }
      }
    })
    xhr.addEventListener('error', () => reject(new Error('Network error during upload')))
    xhr.open('POST', `${API_BASE}/upload/video`)
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.send(formData)
  })
}

/** Upload a thumbnail image to ImgBB and return the URL */
async function uploadThumbnailToImgBB(file: File): Promise<string> {
  const IMGBB_KEY = '831019474590e53521909ab35fac3fbd'
  const fd = new FormData()
  fd.append('key', IMGBB_KEY)
  fd.append('image', file)
  const res = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: fd })
  const json = await res.json()
  if (!json.success) throw new Error(json.error?.message || 'ImgBB upload failed')
  return json.data.url
}

// ─── VideoCard ────────────────────────────────────────────────────────────────

function VideoCard({ video, onEdit, onDelete, onToggle, busy }: {
  video: ShortVideo; onEdit(): void; onDelete(): void; onToggle(): void; busy: boolean
}) {
  const { label, color } = typeLabel(video.sourceType)
  const thumb = getCardThumb(video)

  return (
    <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, opacity: video.enabled ? 1 : 0.5 }}>
      <CardContent sx={{ p: 0, pb: '0 !important' }}>
        <Box sx={{ position: 'relative', width: '100%', aspectRatio: '9/16', bgcolor: '#111', borderRadius: '8px 8px 0 0', overflow: 'hidden' }}>
          {thumb
            ? <Box component="img" src={thumb} alt={video.title} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <PlayIcon sx={{ fontSize: 48, color: 'rgba(255,255,255,0.2)' }} />
              </Box>
          }
          <Chip label={label} size="small"
            sx={{ position: 'absolute', top: 8, left: 8, bgcolor: color, color: 'white', fontWeight: 700, fontSize: 10 }} />
          <Chip label={`#${video.displayOrder}`} size="small"
            sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(0,0,0,0.6)', color: 'white', fontSize: 10 }} />
        </Box>
        <Box sx={{ p: 1.5 }}>
          <Typography fontWeight={700} fontSize={13} noWrap title={video.title}>{video.title}</Typography>
          <Typography variant="caption" sx={{ fontFamily: 'monospace', fontSize: 10, color: 'text.disabled', display: 'block', mt: 0.25, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {video.videoUrl}
          </Typography>
          <Box sx={{ display: 'flex', gap: 0.5, mt: 1, justifyContent: 'flex-end' }}>
            <Tooltip title={video.enabled ? 'Ocultar' : 'Mostrar'}>
              <IconButton size="small" onClick={onToggle} disabled={busy}>
                {video.enabled ? <VisibleIcon fontSize="small" /> : <HiddenIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
            <Tooltip title="Editar"><IconButton size="small" onClick={onEdit}><EditIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Eliminar"><IconButton size="small" color="error" onClick={onDelete} disabled={busy}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
          </Box>
        </Box>
      </CardContent>
    </Card>
  )
}

// ─── EditDialog ───────────────────────────────────────────────────────────────

function EditDialog({ video, onClose, onSave, saving, error }: {
  video: Partial<ShortVideo> | null
  onClose(): void
  onSave(data: Partial<ShortVideo>): Promise<void>
  saving: boolean
  error: string | null
}) {
  const [form, setForm] = useState<Partial<ShortVideo>>(EMPTY)
  const [detectedType, setDetectedType] = useState('')
  const [thumbLoading, setThumbLoading] = useState(false)

  // Video file upload state
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadDone, setUploadDone] = useState(false)
  const videoFileRef = useRef<HTMLInputElement>(null)

  // Thumbnail image upload state
  const [thumbUploading, setThumbUploading] = useState(false)
  const thumbFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (video) { setForm({ ...EMPTY, ...video }); setUploadDone(false); setUploadError(null); setUploadProgress(null) }
  }, [video])

  // Auto-fetch thumbnail when URL changes
  useEffect(() => {
    const url = form.videoUrl?.trim() ?? ''
    if (!url) { setDetectedType(''); return }

    const type = detectType(url)
    setDetectedType(type)

    // Only auto-fill thumbnail if field is empty
    if (form.thumbnailUrl) return

    if (type === 'YOUTUBE') {
      const thumb = youTubeThumbnail(url)
      if (thumb) set('thumbnailUrl', thumb)
      return
    }

    // TikTok / Instagram → call oEmbed proxy
    if (type === 'TIKTOK' || type === 'INSTAGRAM') {
      setThumbLoading(true)
      fetchOembedThumbnail(url)
        .then(thumb => { if (thumb) set('thumbnailUrl', thumb) })
        .finally(() => setThumbLoading(false))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.videoUrl])

  if (video === null) return null

  const set = (key: keyof ShortVideo, val: any) => setForm(f => ({ ...f, [key]: val }))
  const isNew = !video.id
  const token = typeof window !== 'undefined' ? localStorage.getItem('adminAccessToken') : null

  // ── Video file upload ──────────────────────────────────────────────────────
  const handleVideoFile = async (file: File) => {
    setUploadError(null)
    setUploadDone(false)
    setUploadProgress(0)
    try {
      const url = await uploadVideoFile(file, token, pct => setUploadProgress(pct))
      set('videoUrl', url)
      set('thumbnailUrl', form.thumbnailUrl || '') // keep existing thumb
      setUploadDone(true)
    } catch (e: any) {
      setUploadError(e.message)
    } finally {
      setUploadProgress(null)
    }
  }

  // ── Thumbnail image upload ─────────────────────────────────────────────────
  const handleThumbFile = async (file: File) => {
    setThumbUploading(true)
    try {
      const url = await uploadThumbnailToImgBB(file)
      set('thumbnailUrl', url)
    } catch (e: any) {
      setUploadError(`Thumbnail: ${e.message}`)
    } finally {
      setThumbUploading(false)
    }
  }

  const PLATFORM_HINTS = [
    'YouTube / Shorts — https://www.youtube.com/watch?v=...',
    'TikTok — https://www.tiktok.com/@user/video/...',
    'Instagram Reel — https://www.instagram.com/reel/.../',
    'Vídeo direto — https://exemplo.com/video.mp4',
  ]

  const thumbPreview = form.thumbnailUrl

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle fontWeight={700}>{isNew ? 'Adicionar vídeo curto' : 'Editar vídeo'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} mt={1}>

          {/* ── Option A: Paste a URL ─────────────────────────────────── */}
          <Box>
            <Typography variant="subtitle2" fontWeight={700} mb={1}>Opção A — Link do vídeo</Typography>
            <TextField
              label="URL do vídeo"
              fullWidth size="small"
              value={form.videoUrl ?? ''}
              disabled={saving || uploadProgress !== null}
              onChange={e => { set('videoUrl', e.target.value); set('thumbnailUrl', '') }}
              placeholder="Cole o link do TikTok, Instagram, YouTube ou .mp4"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    {detectedType === 'YOUTUBE' ? <YouTubeIcon sx={{ color: '#FF0000' }} fontSize="small" /> : <LinkIcon color="action" fontSize="small" />}
                  </InputAdornment>
                ),
                endAdornment: detectedType && (
                  <InputAdornment position="end">
                    <Chip label={typeLabel(detectedType).label} size="small"
                      sx={{ bgcolor: typeLabel(detectedType).color, color: 'white', fontSize: 10, fontWeight: 700 }} />
                  </InputAdornment>
                ),
              }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
              {PLATFORM_HINTS.map((h, i) => <span key={i} style={{ display: 'block' }}>• {h}</span>)}
            </Typography>
          </Box>

          <Divider>ou</Divider>

          {/* ── Option B: Upload a video file ────────────────────────── */}
          <Box>
            <Typography variant="subtitle2" fontWeight={700} mb={1}>Opção B — Carregar ficheiro de vídeo</Typography>

            <input
              ref={videoFileRef}
              type="file"
              accept="video/*"
              style={{ display: 'none' }}
              onChange={e => { const f = e.target.files?.[0]; if (f) handleVideoFile(f) }}
            />

            <Button
              variant="outlined"
              fullWidth
              startIcon={uploadDone ? <CheckIcon color="success" /> : <UploadIcon />}
              disabled={saving || uploadProgress !== null}
              onClick={() => videoFileRef.current?.click()}
              sx={{
                py: 1.5, borderRadius: 2, textTransform: 'none',
                borderColor: uploadDone ? 'success.main' : 'divider',
                color: uploadDone ? 'success.main' : 'text.primary',
              }}
            >
              {uploadProgress !== null
                ? `A carregar… ${uploadProgress}%`
                : uploadDone
                  ? 'Vídeo carregado com sucesso!'
                  : 'Selecionar ficheiro de vídeo (máx. 200 MB)'}
            </Button>

            {uploadProgress !== null && (
              <LinearProgress variant="determinate" value={uploadProgress} sx={{ mt: 1, borderRadius: 1 }} />
            )}

            {uploadError && <Alert severity="error" sx={{ mt: 1 }}>{uploadError}</Alert>}

            {form.videoUrl?.includes('localhost') || form.videoUrl?.includes('/uploads/') ? (
              <Typography variant="caption" color="success.main" sx={{ mt: 0.5, display: 'block' }}>
                ✓ Alojado no servidor: {form.videoUrl}
              </Typography>
            ) : null}
          </Box>

          <Divider />

          {/* ── Thumbnail ─────────────────────────────────────────────── */}
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Typography variant="subtitle2" fontWeight={700} flexGrow={1}>
                Thumbnail
                {thumbLoading && <CircularProgress size={12} sx={{ ml: 1 }} />}
              </Typography>
              <input
                ref={thumbFileRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={e => { const f = e.target.files?.[0]; if (f) handleThumbFile(f) }}
              />
              <Button
                size="small"
                startIcon={thumbUploading ? <CircularProgress size={12} /> : <ImageIcon />}
                onClick={() => thumbFileRef.current?.click()}
                disabled={thumbUploading || saving}
                sx={{ textTransform: 'none', fontSize: 12 }}
              >
                {thumbUploading ? 'A carregar…' : 'Carregar imagem'}
              </Button>
            </Box>

            {thumbPreview && (
              <Box
                component="img"
                src={thumbPreview}
                alt="thumbnail"
                sx={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 2, mb: 1, border: '1px solid', borderColor: 'divider' }}
                onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            )}

            <TextField
              label="URL da thumbnail"
              fullWidth size="small"
              value={form.thumbnailUrl ?? ''}
              disabled={saving || thumbUploading}
              onChange={e => set('thumbnailUrl', e.target.value)}
              helperText={thumbLoading ? 'A buscar thumbnail automaticamente…' : 'Auto-preenchido a partir do link · pode editar manualmente · ou carregar uma imagem'}
            />
          </Box>

          <Divider />

          {/* ── Metadata ──────────────────────────────────────────────── */}
          <TextField label="Título *" fullWidth size="small" value={form.title ?? ''} disabled={saving}
            onChange={e => set('title', e.target.value)} />

          <TextField label="Descrição" fullWidth size="small" multiline rows={2}
            value={form.description ?? ''} disabled={saving}
            onChange={e => set('description', e.target.value)} />

          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField
              label="Ordem" type="number" size="small" sx={{ width: 120 }}
              value={form.displayOrder ?? 0} disabled={saving}
              onChange={e => set('displayOrder', Number(e.target.value))}
              helperText="Menor = primeiro"
            />
            <FormControlLabel
              control={<Switch checked={!!form.enabled} disabled={saving} onChange={e => set('enabled', e.target.checked)} />}
              label="Visível no site"
              sx={{ ml: 1 }}
            />
          </Box>

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} disabled={saving} sx={{ textTransform: 'none' }}>Cancelar</Button>
        <Button
          variant="contained"
          disabled={saving || (!form.videoUrl) || !form.title}
          onClick={() => onSave(form)}
          sx={{ textTransform: 'none', boxShadow: 'none', fontWeight: 600 }}
        >
          {saving ? 'Salvando…' : isNew ? 'Adicionar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function VideosPage() {
  const [videos, setVideos] = useState<ShortVideo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Partial<ShortVideo> | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<ShortVideo | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const pageKey = 'formation'

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try { setVideos(await api.getAllVideos(pageKey)) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const toast = (msg: string) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(null), 3500) }

  const handleSave = async (data: Partial<ShortVideo>) => {
    setSaving(true); setSaveError(null)
    try {
      if (data.id) {
        const updated = await api.updateVideo(data.id, data)
        setVideos(v => v.map(x => x.id === updated.id ? updated : x))
        toast(`"${updated.title}" atualizado.`)
      } else {
        const created = await api.createVideo({ ...data, pageKey } as ShortVideo)
        setVideos(v => [...v, created].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)))
        toast(`"${created.title}" adicionado.`)
      }
      setEditing(null)
    } catch (e: any) { setSaveError(e.message) }
    finally { setSaving(false) }
  }

  const handleToggle = async (v: ShortVideo) => {
    if (!v.id) return; setBusyId(v.id)
    try { const u = await api.updateVideo(v.id, { enabled: !v.enabled }); setVideos(p => p.map(x => x.id === u.id ? u : x)) }
    catch (e: any) { setError(e.message) }
    finally { setBusyId(null) }
  }

  const handleDelete = async () => {
    if (!deleteConfirm?.id) return; setBusyId(deleteConfirm.id)
    try { await api.deleteVideo(deleteConfirm.id); setVideos(v => v.filter(x => x.id !== deleteConfirm.id)); toast(`"${deleteConfirm.title}" eliminado.`) }
    catch (e: any) { setError(e.message) }
    finally { setBusyId(null); setDeleteConfirm(null) }
  }

  return (
    <Box p={4}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
        <Typography variant="h5" fontWeight={700} flexGrow={1}>Vídeos Curtos — Formação</Typography>
        <Tooltip title="Atualizar"><IconButton onClick={load} size="small" sx={{ mr: 1 }}><RefreshIcon /></IconButton></Tooltip>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setSaveError(null); setEditing({ ...EMPTY }) }} sx={{ boxShadow: 'none', fontWeight: 600 }}>
          Adicionar vídeo
        </Button>
      </Box>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Cole um link do TikTok / Instagram / YouTube, ou carregue um ficheiro .mp4 directamente. A thumbnail é detectada automaticamente.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {successMsg && <Alert severity="success" sx={{ mb: 2 }}>{successMsg}</Alert>}

      {loading ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 2 }}>
          {[1, 2, 3, 4].map(i => <Skeleton key={i} variant="rounded" sx={{ aspectRatio: '9/16', borderRadius: 2 }} />)}
        </Box>
      ) : videos.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <EmptyIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary" mb={2}>Nenhum vídeo adicionado.</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing({ ...EMPTY })} sx={{ boxShadow: 'none' }}>
            Adicionar primeiro vídeo
          </Button>
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 2 }}>
          {videos.map(v => (
            <VideoCard key={v.id} video={v}
              onEdit={() => { setSaveError(null); setEditing(v) }}
              onDelete={() => setDeleteConfirm(v)}
              onToggle={() => handleToggle(v)}
              busy={busyId === v.id}
            />
          ))}
        </Box>
      )}

      <EditDialog video={editing} onClose={() => setEditing(null)} onSave={handleSave} saving={saving} error={saveError} />

      <Dialog open={deleteConfirm !== null} onClose={() => setDeleteConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={700}>Eliminar vídeo?</DialogTitle>
        <DialogContent>
          <Typography>Tem a certeza que deseja eliminar <strong>{deleteConfirm?.title}</strong>? Irreversível.</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteConfirm(null)} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDelete} disabled={busyId !== null} sx={{ textTransform: 'none', boxShadow: 'none' }}>Eliminar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
