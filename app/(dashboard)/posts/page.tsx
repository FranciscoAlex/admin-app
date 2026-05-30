'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  Box, Typography, Card, CardContent, Avatar, Chip, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Skeleton, Alert, IconButton, Tooltip, Divider, CircularProgress,
} from '@mui/material'
import {
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
  Refresh as RefreshIcon,
  Article as EmptyIcon,
  ChevronLeft, ChevronRight,
} from '@mui/icons-material'
import { api, type Post } from '@/services/api'

const PAGE_SIZE = 10

function PostItem({ post, onApprove, onReject, busy }: {
  post: Post
  onApprove: () => void
  onReject: () => void
  busy: boolean
}) {
  const author = post.author.firstName
    ? `${post.author.firstName} ${post.author.lastName ?? ''}`.trim()
    : post.author.email

  const age = (() => {
    const diff = Date.now() - new Date(post.createdAt).getTime()
    const m = Math.floor(diff / 60000)
    if (m < 60) return `${m}min atrás`
    const h = Math.floor(m / 60)
    if (h < 24) return `${h}h atrás`
    return `${Math.floor(h / 24)}d atrás`
  })()

  return (
    <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, mb: 2 }}>
      <CardContent sx={{ pb: '16px !important' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
          <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: 14 }}>
            {author.charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flexGrow: 1 }}>
            <Typography fontWeight={600} fontSize={14}>{author}</Typography>
            <Typography fontSize={12} color="text.secondary">{age}</Typography>
          </Box>
          <Chip label="Pendente" size="small" color="warning" />
        </Box>

        <Typography fontSize={14} sx={{ mb: 1.5, whiteSpace: 'pre-wrap', maxHeight: 120, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {post.content}
        </Typography>

        {post.imageUrls && post.imageUrls.length > 0 && (
          <Box
            component="img"
            src={post.imageUrls[0]}
            alt=""
            sx={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 1.5, mb: 1.5 }}
          />
        )}

        <Divider sx={{ mb: 1.5 }} />

        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            color="success"
            startIcon={busy ? <CircularProgress size={14} color="inherit" /> : <ApproveIcon />}
            onClick={onApprove}
            disabled={busy}
            size="small"
            sx={{ flex: 1, boxShadow: 'none', borderRadius: 1.5, fontWeight: 600 }}
          >
            Aprovar
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<RejectIcon />}
            onClick={onReject}
            disabled={busy}
            size="small"
            sx={{ flex: 1, borderRadius: 1.5, fontWeight: 600 }}
          >
            Rejeitar
          </Button>
        </Box>
      </CardContent>
    </Card>
  )
}

export default function PostsPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [rejectId, setRejectId] = useState<number | null>(null)
  const [reason, setReason] = useState('')

  const load = useCallback(async (p: number) => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getPendingPosts(p, PAGE_SIZE)
      setPosts(res.content)
      setTotal(res.totalElements)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load(page) }, [load, page])

  const handleApprove = async (id: number) => {
    setBusy(id)
    try {
      await api.approvePost(id)
      setPosts(p => p.filter(x => x.id !== id))
      setTotal(t => t - 1)
    } catch (e: any) { setError(e.message) }
    finally { setBusy(null) }
  }

  const handleRejectConfirm = async () => {
    if (!rejectId) return
    setBusy(rejectId)
    try {
      await api.rejectPost(rejectId, reason || undefined)
      setPosts(p => p.filter(x => x.id !== rejectId))
      setTotal(t => t - 1)
    } catch (e: any) { setError(e.message) }
    finally { setBusy(null); setRejectId(null); setReason('') }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <Box p={4}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
        <Typography variant="h5" fontWeight={700} flexGrow={1}>Moderação de Posts</Typography>
        <Chip label={`${total} pendentes`} color="warning" size="small" sx={{ mr: 1 }} />
        <Tooltip title="Atualizar">
          <IconButton onClick={() => load(page)} size="small"><RefreshIcon /></IconButton>
        </Tooltip>
      </Box>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Revise e aprove ou rejeite publicações pendentes.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        [1, 2, 3].map(i => (
          <Skeleton key={i} variant="rounded" height={160} sx={{ mb: 2, borderRadius: 2 }} />
        ))
      ) : posts.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <EmptyIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary">Nenhum post pendente.</Typography>
        </Box>
      ) : (
        posts.map(post => (
          <PostItem
            key={post.id}
            post={post}
            onApprove={() => handleApprove(post.id)}
            onReject={() => { setRejectId(post.id); setReason('') }}
            busy={busy === post.id}
          />
        ))
      )}

      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 2, mt: 2 }}>
          <IconButton disabled={page === 0} onClick={() => setPage(p => p - 1)}><ChevronLeft /></IconButton>
          <Typography variant="body2">{page + 1} / {totalPages}</Typography>
          <IconButton disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}><ChevronRight /></IconButton>
        </Box>
      )}

      {/* Reject dialog */}
      <Dialog open={rejectId !== null} onClose={() => setRejectId(null)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Rejeitar publicação</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Indique o motivo da rejeição (opcional). O autor será notificado.
          </Typography>
          <TextField
            autoFocus fullWidth multiline rows={3} label="Motivo"
            value={reason} onChange={e => setReason(e.target.value)}
            placeholder="Ex: Conteúdo não segue as diretrizes da comunidade..."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setRejectId(null)} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button
            variant="contained" color="error"
            onClick={handleRejectConfirm}
            disabled={busy !== null}
            sx={{ textTransform: 'none', boxShadow: 'none' }}
          >
            Rejeitar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
