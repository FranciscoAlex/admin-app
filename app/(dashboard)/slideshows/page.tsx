'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  Box, Typography, Card, CardContent, Button, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert,
  Skeleton, Stack, Switch, FormControlLabel, Select, MenuItem, InputLabel, FormControl,
} from '@mui/material'
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Refresh as RefreshIcon, PhotoLibrary as EmptyIcon } from '@mui/icons-material'
import { api, type SlideshowConfig, type SlideshowConfigRequest } from '@/services/api'

const PAGE_KEYS = ['home', 'crowdfunding', 'formation', 'insights', 'events', 'assembleias']
const EMPTY: SlideshowConfigRequest = { pageKey: 'home', title: '', description: '', imageUrl: '', linkUrl: '', order: 0, active: true }

export default function SlideshowsPage() {
  const [pageKey, setPageKey] = useState('home')
  const [slides, setSlides] = useState<SlideshowConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<SlideshowConfig | null>(null)
  const [form, setForm] = useState<SlideshowConfigRequest>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<SlideshowConfig | null>(null)
  const [busy, setBusy] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try { setSlides(await api.getAllSlideshows(pageKey)) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }, [pageKey])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setEditing(null); setForm({ ...EMPTY, pageKey }); setDialogOpen(true) }
  const openEdit = (s: SlideshowConfig) => {
    setEditing(s)
    setForm({ pageKey: s.pageKey, title: s.title, description: s.description ?? '', imageUrl: s.imageUrl ?? '', linkUrl: s.linkUrl ?? '', order: s.order, active: s.active })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.title) return
    setSaving(true); setError(null)
    try {
      if (editing) { await api.updateSlideshow(editing.id, form) } else { await api.createSlideshow(form) }
      setDialogOpen(false); load()
    } catch (e: any) { setError(e.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteConfirm) return
    setBusy(deleteConfirm.id)
    try { await api.deleteSlideshow(deleteConfirm.id); load() }
    catch (e: any) { setError(e.message) }
    finally { setBusy(null); setDeleteConfirm(null) }
  }

  const f = (key: keyof SlideshowConfigRequest, label: string, props: object = {}) => (
    <TextField key={key} label={label} fullWidth size="small" value={form[key] ?? ''} disabled={saving}
      onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} {...props} />
  )

  return (
    <Box p={4}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Box flexGrow={1}>
          <Typography variant="h5" fontWeight={700}>Slideshows</Typography>
          <Typography variant="body2" color="text.secondary">Gerencie os slideshows por página.</Typography>
        </Box>
        <Tooltip title="Atualizar"><IconButton onClick={load} size="small" sx={{ mr: 1 }}><RefreshIcon /></IconButton></Tooltip>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate} sx={{ boxShadow: 'none', fontWeight: 600 }}>
          Novo Slide
        </Button>
      </Box>

      {/* Page key filter */}
      <Box sx={{ display: 'flex', gap: 1, mb: 3, flexWrap: 'wrap' }}>
        {PAGE_KEYS.map(k => (
          <Chip
            key={k} label={k} clickable
            color={pageKey === k ? 'primary' : 'default'}
            variant={pageKey === k ? 'filled' : 'outlined'}
            onClick={() => setPageKey(k)}
            sx={{ textTransform: 'capitalize' }}
          />
        ))}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {loading ? (
        [1, 2, 3].map(i => <Skeleton key={i} variant="rounded" height={90} sx={{ mb: 2, borderRadius: 2 }} />)
      ) : slides.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <EmptyIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary">Nenhum slide para "{pageKey}".</Typography>
        </Box>
      ) : (
        slides
          .sort((a, b) => a.order - b.order)
          .map(s => (
            <Card key={s.id} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, mb: 2 }}>
              <CardContent sx={{ pb: '16px !important' }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                  {s.imageUrl && (
                    <Box component="img" src={s.imageUrl} alt="" sx={{ width: 80, height: 56, objectFit: 'cover', borderRadius: 1.5, flexShrink: 0 }} />
                  )}
                  <Box flexGrow={1} minWidth={0}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
                      <Typography fontWeight={700} fontSize={14}>{s.title}</Typography>
                      <Chip label={`#${s.order}`} size="small" variant="outlined" />
                      <Chip label={s.active ? 'Ativo' : 'Inativo'} size="small" color={s.active ? 'success' : 'default'} />
                    </Box>
                    {s.description && <Typography variant="body2" color="text.secondary">{s.description}</Typography>}
                  </Box>
                  <Stack direction="row" spacing={0.5} flexShrink={0}>
                    <Tooltip title="Editar"><IconButton size="small" onClick={() => openEdit(s)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Eliminar"><IconButton size="small" color="error" onClick={() => setDeleteConfirm(s)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          ))
      )}

      {/* Create/Edit */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>{editing ? 'Editar Slide' : 'Novo Slide'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <FormControl size="small" fullWidth>
              <InputLabel>Página</InputLabel>
              <Select label="Página" value={form.pageKey} disabled={saving}
                onChange={e => setForm(f => ({ ...f, pageKey: e.target.value }))}>
                {PAGE_KEYS.map(k => <MenuItem key={k} value={k} sx={{ textTransform: 'capitalize' }}>{k}</MenuItem>)}
              </Select>
            </FormControl>
            {f('title', 'Título *')}
            {f('description', 'Descrição', { multiline: true, rows: 2 })}
            {f('imageUrl', 'URL da imagem')}
            {f('linkUrl', 'URL do link')}
            <TextField label="Ordem" type="number" fullWidth size="small" value={form.order ?? 0} disabled={saving}
              onChange={e => setForm(f => ({ ...f, order: Number(e.target.value) }))} />
            <FormControlLabel
              control={<Switch checked={!!form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />}
              label="Ativo"
            />
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={saving} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || !form.title}
            sx={{ textTransform: 'none', boxShadow: 'none', fontWeight: 600 }}>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={deleteConfirm !== null} onClose={() => setDeleteConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={700}>Eliminar slide?</DialogTitle>
        <DialogContent>
          <Typography>Tem a certeza que deseja eliminar <strong>{deleteConfirm?.title}</strong>?</Typography>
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
