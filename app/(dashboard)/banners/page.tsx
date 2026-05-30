'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  Box, Typography, Card, CardContent, Button, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert,
  Skeleton, Stack, Switch, FormControlLabel,
} from '@mui/material'
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Refresh as RefreshIcon, ViewCarousel as EmptyIcon } from '@mui/icons-material'
import { api, type BannerConfig, type BannerConfigRequest } from '@/services/api'

const EMPTY: BannerConfigRequest = { pageKey: '', title: '', subtitle: '', imageUrl: '', linkUrl: '', active: true }

export default function BannersPage() {
  const [banners, setBanners] = useState<BannerConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<BannerConfig | null>(null)
  const [form, setForm] = useState<BannerConfigRequest>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<BannerConfig | null>(null)
  const [busy, setBusy] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try { setBanners(await api.getAllBanners()) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setEditing(null); setForm(EMPTY); setDialogOpen(true) }
  const openEdit = (b: BannerConfig) => {
    setEditing(b)
    setForm({ pageKey: b.pageKey, title: b.title, subtitle: b.subtitle ?? '', imageUrl: b.imageUrl ?? '', linkUrl: b.linkUrl ?? '', active: b.active })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.pageKey || !form.title) return
    setSaving(true); setError(null)
    try { await api.createOrUpdateBanner(form); setDialogOpen(false); load() }
    catch (e: any) { setError(e.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteConfirm) return
    setBusy(deleteConfirm.id)
    try { await api.deleteBanner(deleteConfirm.id); load() }
    catch (e: any) { setError(e.message) }
    finally { setBusy(null); setDeleteConfirm(null) }
  }

  const f = (key: keyof BannerConfigRequest, label: string, props: object = {}) => (
    <TextField key={key} label={label} fullWidth size="small" value={form[key] ?? ''} disabled={saving}
      onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} {...props} />
  )

  return (
    <Box p={4}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Box flexGrow={1}>
          <Typography variant="h5" fontWeight={700}>Banners</Typography>
          <Typography variant="body2" color="text.secondary">Gerencie os banners por página da plataforma.</Typography>
        </Box>
        <Tooltip title="Atualizar"><IconButton onClick={load} size="small" sx={{ mr: 1 }}><RefreshIcon /></IconButton></Tooltip>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate} sx={{ boxShadow: 'none', fontWeight: 600 }}>
          Novo Banner
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {loading ? (
        [1, 2, 3].map(i => <Skeleton key={i} variant="rounded" height={90} sx={{ mb: 2, borderRadius: 2 }} />)
      ) : banners.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <EmptyIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary">Nenhum banner encontrado.</Typography>
        </Box>
      ) : (
        banners.map(b => (
          <Card key={b.id} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, mb: 2 }}>
            <CardContent sx={{ pb: '16px !important' }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                {b.imageUrl && (
                  <Box component="img" src={b.imageUrl} alt="" sx={{ width: 80, height: 56, objectFit: 'cover', borderRadius: 1.5, flexShrink: 0 }} />
                )}
                <Box flexGrow={1} minWidth={0}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
                    <Typography fontWeight={700} fontSize={14}>{b.title}</Typography>
                    <Chip label={b.active ? 'Ativo' : 'Inativo'} size="small" color={b.active ? 'success' : 'default'} />
                  </Box>
                  {b.subtitle && <Typography variant="body2" color="text.secondary">{b.subtitle}</Typography>}
                  <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                    pageKey: {b.pageKey}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={0.5} flexShrink={0}>
                  <Tooltip title="Editar"><IconButton size="small" onClick={() => openEdit(b)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                  <Tooltip title="Eliminar"><IconButton size="small" color="error" onClick={() => setDeleteConfirm(b)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        ))
      )}

      {/* Create/Edit */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>{editing ? 'Editar Banner' : 'Novo Banner'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            {f('pageKey', 'Page Key * (ex: home, crowdfunding)')}
            {f('title', 'Título *')}
            {f('subtitle', 'Subtítulo')}
            {f('imageUrl', 'URL da imagem')}
            {f('linkUrl', 'URL do link')}
            <FormControlLabel
              control={<Switch checked={!!form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />}
              label="Ativo"
            />
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={saving} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || !form.pageKey || !form.title}
            sx={{ textTransform: 'none', boxShadow: 'none', fontWeight: 600 }}>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={deleteConfirm !== null} onClose={() => setDeleteConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={700}>Eliminar banner?</DialogTitle>
        <DialogContent>
          <Typography>Tem a certeza que deseja eliminar o banner <strong>{deleteConfirm?.title}</strong>?</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteConfirm(null)} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDelete} disabled={busy !== null}
            sx={{ textTransform: 'none', boxShadow: 'none' }}>Eliminar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
