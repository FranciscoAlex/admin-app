'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  Box, Typography, Card, CardContent, Button, Avatar, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert,
  Skeleton, Stack, Divider, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, useTheme, useMediaQuery, AppBar, Toolbar,
  Slide, CircularProgress, InputAdornment, Chip,
} from '@mui/material'
import { TransitionProps } from '@mui/material/transitions'
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  Refresh as RefreshIcon, BusinessCenter as EmptyIcon, Close as CloseIcon,
  Business as BusinessIcon, Category as TypeIcon, CalendarToday as DateIcon,
  AccessTime as TimeIcon, LocationOn as LocalIcon, Image as ImageIcon,
  Notes as NotesIcon, CloudUpload as UploadIcon,
} from '@mui/icons-material'
import { forwardRef, useRef } from 'react'
import { api, type Assembleia } from '@/services/api'

async function uploadToImgBB(file: File): Promise<string> {
  const fd = new FormData()
  fd.append('key', '831019474590e53521909ab35fac3fbd')
  fd.append('image', file)
  const res = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: fd })
  const json = await res.json()
  if (!json.success) throw new Error(json.error?.message || 'ImgBB upload failed')
  return json.data.url
}

// Slide-up for mobile full-screen dialog
const SlideUp = forwardRef(function SlideUp(
  props: TransitionProps & { children: React.ReactElement },
  ref: React.Ref<unknown>,
) {
  return <Slide direction="up" ref={ref} {...props} />
})

// ─── Empty form ────────────────────────────────────────────────────────────────

const EMPTY: Assembleia = {
  empresa: '', tipoEmpresa: '', dataAssembleia: '',
  hora: '', local: '', logoUrl: '', notas: '',
}

// ─── Form component ────────────────────────────────────────────────────────────

interface FormProps {
  form: Assembleia
  saving: boolean
  error: string | null
  onChange: (key: keyof Assembleia, val: string) => void
}

function AssembleiaForm({ form, saving, error, onChange }: FormProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const f = (key: keyof Assembleia, label: string, icon: React.ReactNode, extra: object = {}) => (
    <TextField
      label={label} fullWidth size="medium"
      value={form[key] ?? ''} disabled={saving}
      onChange={e => onChange(key, e.target.value)}
      InputProps={{ startAdornment: <InputAdornment position="start">{icon}</InputAdornment> }}
      {...extra}
    />
  )

  const handleLogoUpload = async (file: File) => {
    setUploading(true); setUploadError(null)
    try {
      const url = await uploadToImgBB(file)
      onChange('logoUrl', url)
    } catch (e: any) {
      setUploadError(e.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <Stack spacing={2.5}>
      {f('empresa', 'Empresa *', <BusinessIcon color="action" fontSize="small" />)}
      {f('tipoEmpresa', 'Tipo de empresa', <TypeIcon color="action" fontSize="small" />)}

      <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
        {f('dataAssembleia', 'Data *', <DateIcon color="action" fontSize="small" />, {
          type: 'date', InputLabelProps: { shrink: true }, sx: { flex: 1 },
        })}
        {f('hora', 'Hora *', <TimeIcon color="action" fontSize="small" />, {
          type: 'time', InputLabelProps: { shrink: true }, sx: { flex: 1 },
        })}
      </Box>

      {f('local', 'Local', <LocalIcon color="action" fontSize="small" />)}

      {/* Logo field with upload button */}
      <Box>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={e => { const file = e.target.files?.[0]; if (file) handleLogoUpload(file); e.target.value = '' }}
        />

        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          {/* Preview avatar */}
          {form.logoUrl
            ? <Avatar src={form.logoUrl} alt="logo" sx={{ width: 48, height: 48, flexShrink: 0, border: '1px solid', borderColor: 'divider' }} />
            : <Avatar sx={{ width: 48, height: 48, flexShrink: 0, bgcolor: 'action.hover' }}>
                <ImageIcon color="disabled" />
              </Avatar>
          }

          <Box sx={{ flexGrow: 1 }}>
            <TextField
              label="URL do logótipo"
              fullWidth size="medium"
              value={form.logoUrl ?? ''}
              disabled={saving || uploading}
              onChange={e => onChange('logoUrl', e.target.value)}
              placeholder="Cole um URL ou carregue uma imagem →"
              InputProps={{
                startAdornment: <InputAdornment position="start"><ImageIcon color="action" fontSize="small" /></InputAdornment>,
              }}
            />
          </Box>

          <Tooltip title="Carregar imagem">
            <span>
              <IconButton
                onClick={() => fileRef.current?.click()}
                disabled={saving || uploading}
                sx={{
                  mt: 1, border: '1px solid', borderColor: 'divider',
                  borderRadius: 2, bgcolor: 'action.hover',
                  '&:hover': { bgcolor: 'primary.main', color: 'white', borderColor: 'primary.main' },
                }}
              >
                {uploading
                  ? <CircularProgress size={20} />
                  : <UploadIcon fontSize="small" />
                }
              </IconButton>
            </span>
          </Tooltip>
        </Box>

        {uploadError && <Alert severity="error" sx={{ mt: 1, borderRadius: 2 }}>{uploadError}</Alert>}
        {uploading && <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>A carregar imagem…</Typography>}
      </Box>

      <TextField
        label="Notas" fullWidth multiline rows={3}
        value={form.notas ?? ''} disabled={saving}
        onChange={e => onChange('notas', e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start" sx={{ alignSelf: 'flex-start', mt: 1 }}>
              <NotesIcon color="action" fontSize="small" />
            </InputAdornment>
          ),
        }}
      />

      {error && <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>}
    </Stack>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function AssembleiasPage() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))

  const [items, setItems] = useState<Assembleia[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Assembleia | null>(null)
  const [form, setForm] = useState<Assembleia>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<Assembleia | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try { setItems(await api.getAllAssembleias()) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const toast = (msg: string) => {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(null), 3500)
  }

  const openCreate = () => {
    setEditing(null); setForm({ ...EMPTY }); setFormError(null); setDialogOpen(true)
  }

  const openEdit = (item: Assembleia) => {
    setEditing(item); setForm({ ...item }); setFormError(null); setDialogOpen(true)
  }

  const handleChange = (key: keyof Assembleia, val: string) => {
    setForm(f => ({ ...f, [key]: val }))
    setFormError(null)
  }

  const handleSave = async () => {
    if (!form.empresa.trim()) { setFormError('O nome da empresa é obrigatório.'); return }
    if (!form.dataAssembleia)  { setFormError('A data é obrigatória.'); return }
    if (!form.hora)            { setFormError('A hora é obrigatória.'); return }

    setSaving(true); setFormError(null)
    try {
      if (editing?.id) {
        await api.updateAssembleia(editing.id, form)
        toast(`"${form.empresa}" atualizada.`)
      } else {
        await api.createAssembleia(form)
        toast(`"${form.empresa}" criada.`)
      }
      setDialogOpen(false)
      load()
    } catch (e: any) { setFormError(e.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteConfirm?.id) return
    setBusyId(deleteConfirm.id)
    try {
      await api.deleteAssembleia(deleteConfirm.id)
      toast(`"${deleteConfirm.empresa}" eliminada.`)
      load()
    } catch (e: any) { setError(e.message) }
    finally { setBusyId(null); setDeleteConfirm(null) }
  }

  // ── Dialog ──────────────────────────────────────────────────────────────────

  const dialogTitle = editing ? 'Editar Assembleia' : 'Nova Assembleia'

  const saveBtn = (
    <Button
      variant="contained"
      onClick={handleSave}
      disabled={saving}
      startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}
      sx={{ textTransform: 'none', boxShadow: 'none', fontWeight: 600, minWidth: 100 }}
    >
      {saving ? 'Salvando...' : 'Salvar'}
    </Button>
  )

  const formContent = (
    <AssembleiaForm form={form} saving={saving} error={formError} onChange={handleChange} />
  )

  return (
    <Box p={{ xs: 2, sm: 3, md: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 1 }}>
        <Box flexGrow={1}>
          <Typography variant="h5" fontWeight={700}>Assembleias</Typography>
          <Typography variant="body2" color="text.secondary">
            Gerencie as assembleias de empresas listadas na plataforma.
          </Typography>
        </Box>
        <Tooltip title="Atualizar">
          <IconButton onClick={load} size="small"><RefreshIcon /></IconButton>
        </Tooltip>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={openCreate}
          sx={{ boxShadow: 'none', fontWeight: 600 }}
        >
          {isMobile ? 'Nova' : 'Nova Assembleia'}
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {successMsg && <Alert severity="success" sx={{ mb: 2 }}>{successMsg}</Alert>}

      {/* Content */}
      {loading ? (
        [1, 2, 3, 4].map(i => <Skeleton key={i} variant="rounded" height={72} sx={{ mb: 1.5, borderRadius: 2 }} />)
      ) : items.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <EmptyIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary" mb={2}>Nenhuma assembleia registada.</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate} sx={{ boxShadow: 'none' }}>
            Adicionar primeira assembleia
          </Button>
        </Box>
      ) : isMobile ? (
        /* Mobile: cards */
        items.map(item => (
          <Card key={item.id} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, mb: 1.5 }}>
            <CardContent sx={{ pb: '12px !important', pt: 1.5, px: 2 }}>
              <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                {item.logoUrl
                  ? <Avatar src={item.logoUrl} alt={item.empresa} sx={{ width: 42, height: 42, flexShrink: 0 }} />
                  : <Avatar sx={{ width: 42, height: 42, flexShrink: 0, bgcolor: 'primary.main', fontSize: 16, fontWeight: 700 }}>
                      {item.empresa.charAt(0).toUpperCase()}
                    </Avatar>
                }
                <Box flexGrow={1} minWidth={0}>
                  <Typography fontWeight={700} fontSize={14} noWrap>{item.empresa}</Typography>
                  {item.tipoEmpresa && (
                    <Chip label={item.tipoEmpresa} size="small" sx={{ height: 18, fontSize: 10, mb: 0.25 }} />
                  )}
                  <Typography variant="caption" color="text.secondary" display="block">
                    {item.dataAssembleia} às {item.hora}
                  </Typography>
                  {item.local && (
                    <Typography variant="caption" color="text.secondary" display="block" noWrap>
                      📍 {item.local}
                    </Typography>
                  )}
                  {item.notas && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {item.notas}
                    </Typography>
                  )}
                </Box>
                <Stack direction="row" spacing={0.25} flexShrink={0}>
                  <IconButton size="small" onClick={() => openEdit(item)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => setDeleteConfirm(item)} disabled={busyId === item.id}>
                    {busyId === item.id ? <CircularProgress size={16} /> : <DeleteIcon fontSize="small" />}
                  </IconButton>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        ))
      ) : (
        /* Desktop: table */
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell sx={{ fontWeight: 700, width: 48 }}></TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Empresa</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Tipo</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Data</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Hora</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Local</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Notas</TableCell>
                <TableCell sx={{ fontWeight: 700, width: 90 }}>Ações</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map(item => (
                <TableRow key={item.id} hover>
                  <TableCell>
                    {item.logoUrl
                      ? <Avatar src={item.logoUrl} alt={item.empresa} sx={{ width: 32, height: 32 }} />
                      : <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 13, fontWeight: 700 }}>
                          {item.empresa.charAt(0).toUpperCase()}
                        </Avatar>
                    }
                  </TableCell>
                  <TableCell>
                    <Typography fontWeight={600} fontSize={13}>{item.empresa}</Typography>
                  </TableCell>
                  <TableCell>
                    {item.tipoEmpresa
                      ? <Chip label={item.tipoEmpresa} size="small" sx={{ fontSize: 11 }} />
                      : <Typography variant="caption" color="text.disabled">—</Typography>
                    }
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{item.dataAssembleia || '—'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{item.hora || '—'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" noWrap sx={{ maxWidth: 160 }}>{item.local || '—'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', maxWidth: 200 }}>
                      {item.notas || '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 0.25 }}>
                      <Tooltip title="Editar">
                        <IconButton size="small" onClick={() => openEdit(item)}>
                          <EditIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Eliminar">
                        <IconButton size="small" color="error" onClick={() => setDeleteConfirm(item)} disabled={busyId === item.id}>
                          {busyId === item.id ? <CircularProgress size={14} /> : <DeleteIcon sx={{ fontSize: 16 }} />}
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* ── Form dialog ──────────────────────────────────────────────────────── */}
      {isMobile ? (
        <Dialog
          open={dialogOpen}
          onClose={() => !saving && setDialogOpen(false)}
          fullScreen
          TransitionComponent={SlideUp}
        >
          <AppBar sx={{ position: 'relative', boxShadow: 'none', borderBottom: '1px solid', borderColor: 'divider' }} color="inherit">
            <Toolbar>
              <IconButton edge="start" onClick={() => !saving && setDialogOpen(false)} disabled={saving}>
                <CloseIcon />
              </IconButton>
              <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1, ml: 1 }}>{dialogTitle}</Typography>
              {saveBtn}
            </Toolbar>
          </AppBar>
          <Box sx={{ p: 2, overflowY: 'auto' }}>{formContent}</Box>
        </Dialog>
      ) : (
        <Dialog open={dialogOpen} onClose={() => !saving && setDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle fontWeight={700}>{dialogTitle}</DialogTitle>
          <DialogContent dividers>
            <Box pt={1}>{formContent}</Box>
          </DialogContent>
          <DialogActions sx={{ p: 2, gap: 1 }}>
            <Button onClick={() => setDialogOpen(false)} disabled={saving} sx={{ textTransform: 'none' }}>
              Cancelar
            </Button>
            {saveBtn}
          </DialogActions>
        </Dialog>
      )}

      {/* ── Delete confirm ───────────────────────────────────────────────────── */}
      <Dialog open={deleteConfirm !== null} onClose={() => setDeleteConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={700}>Eliminar assembleia?</DialogTitle>
        <DialogContent>
          <Typography>
            Tem a certeza que deseja eliminar a assembleia de{' '}
            <strong>{deleteConfirm?.empresa}</strong>? Esta ação é irreversível.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteConfirm(null)} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button
            variant="contained" color="error"
            onClick={handleDelete}
            disabled={busyId !== null}
            sx={{ textTransform: 'none', boxShadow: 'none' }}
          >
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
