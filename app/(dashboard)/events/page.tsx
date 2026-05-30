'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  Box, Typography, Card, CardContent, Button, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert,
  Skeleton, Stack, Divider, useMediaQuery, useTheme, CircularProgress,
  InputAdornment, AppBar, Toolbar, Slide,
} from '@mui/material'
import { TransitionProps } from '@mui/material/transitions'
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  Publish as PublishIcon, Visibility as UnpublishIcon,
  Event as EmptyIcon, Refresh as RefreshIcon, Close as CloseIcon,
  Title as TitleIcon, Description as DescIcon, LocationOn as LocationIcon,
  CalendarToday as DateIcon, Image as ImageIcon, Group as GroupIcon,
} from '@mui/icons-material'
import { forwardRef } from 'react'
import { api, type Event, type EventRequest } from '@/services/api'

// Slide-up transition for the mobile full-screen dialog
const SlideUp = forwardRef(function SlideUp(
  props: TransitionProps & { children: React.ReactElement },
  ref: React.Ref<unknown>,
) {
  return <Slide direction="up" ref={ref} {...props} />
})

function toLocalDatetime(iso: string) {
  if (!iso) return ''
  return iso.replace('Z', '').substring(0, 16)
}

// ─── Event Form (shared between mobile and desktop) ──────────────────────────

interface FormProps {
  form: Partial<EventRequest>
  saving: boolean
  error: string | null
  onChange: (key: keyof EventRequest, val: any) => void
}

function EventForm({ form, saving, error, onChange }: FormProps) {
  const f = (
    key: keyof EventRequest,
    label: string,
    icon: React.ReactNode,
    extra: object = {},
  ) => (
    <TextField
      label={label}
      fullWidth
      size="medium"
      value={form[key] ?? ''}
      disabled={saving}
      onChange={e => onChange(key, e.target.value)}
      InputProps={{ startAdornment: <InputAdornment position="start">{icon}</InputAdornment> }}
      {...extra}
    />
  )

  return (
    <Stack spacing={2.5}>
      {f('title', 'Título *', <TitleIcon color="action" fontSize="small" />)}

      <TextField
        label="Descrição *"
        fullWidth
        multiline
        rows={3}
        value={form.description ?? ''}
        disabled={saving}
        onChange={e => onChange('description', e.target.value)}
        InputProps={{ startAdornment: <InputAdornment position="start" sx={{ alignSelf: 'flex-start', mt: 1 }}><DescIcon color="action" fontSize="small" /></InputAdornment> }}
      />

      {f('location', 'Local', <LocationIcon color="action" fontSize="small" />)}

      {/* Date row: side by side on wider screens */}
      <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
        <TextField
          label="Data de início *"
          type="datetime-local"
          fullWidth
          value={form.startDate ?? ''}
          disabled={saving}
          InputLabelProps={{ shrink: true }}
          onChange={e => onChange('startDate', e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><DateIcon color="action" fontSize="small" /></InputAdornment> }}
        />
        <TextField
          label="Data de fim"
          type="datetime-local"
          fullWidth
          value={form.endDate ?? ''}
          disabled={saving}
          InputLabelProps={{ shrink: true }}
          onChange={e => onChange('endDate', e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><DateIcon color="action" fontSize="small" /></InputAdornment> }}
        />
      </Box>

      {f('imageUrl', 'URL da imagem (opcional)', <ImageIcon color="action" fontSize="small" />)}

      <TextField
        label="Máximo de participantes"
        type="number"
        fullWidth
        value={form.maxAttendees ?? ''}
        disabled={saving}
        onChange={e => onChange('maxAttendees', e.target.value ? Number(e.target.value) : undefined)}
        InputProps={{ startAdornment: <InputAdornment position="start"><GroupIcon color="action" fontSize="small" /></InputAdornment> }}
        helperText="Deixe em branco para ilimitado"
      />

      {error && <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>}
    </Stack>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const EMPTY: Partial<EventRequest> = { title: '', description: '', location: '', startDate: '', endDate: '', imageUrl: '', maxAttendees: undefined }

export default function EventsPage() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Event | null>(null)
  const [form, setForm] = useState<Partial<EventRequest>>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<Event | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const res = await api.getAllEvents(0, 50)
      setEvents(res.content)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setEditing(null); setForm(EMPTY); setFormError(null); setDialogOpen(true) }
  const openEdit = (ev: Event) => {
    setEditing(ev)
    setForm({
      title: ev.title, description: ev.description,
      location: ev.location ?? '', startDate: toLocalDatetime(ev.startDate),
      endDate: ev.endDate ? toLocalDatetime(ev.endDate) : '',
      imageUrl: ev.imageUrl ?? '', maxAttendees: ev.maxAttendees,
    })
    setFormError(null)
    setDialogOpen(true)
  }

  const handleChange = (key: keyof EventRequest, val: any) => {
    setForm(f => ({ ...f, [key]: val }))
    setFormError(null)
  }

  const handleSave = async () => {
    if (!form.title?.trim()) { setFormError('O título é obrigatório.'); return }
    if (!form.description?.trim()) { setFormError('A descrição é obrigatória.'); return }
    if (!form.startDate) { setFormError('A data de início é obrigatória.'); return }

    setSaving(true); setFormError(null)
    try {
      const payload: EventRequest = {
        ...form,
        title: form.title!,
        description: form.description!,
        startDate: new Date(form.startDate).toISOString(),
        endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
        maxAttendees: form.maxAttendees || undefined,
      }
      if (editing) { await api.updateEvent(editing.id, payload) } else { await api.createEvent(payload) }
      setDialogOpen(false)
      load()
    } catch (e: any) { setFormError(e.message) }
    finally { setSaving(false) }
  }

  const handleTogglePublish = async (ev: Event) => {
    setBusy(ev.id)
    try {
      if (ev.published) { await api.unpublishEvent(ev.id) } else { await api.publishEvent(ev.id) }
      load()
    } catch (e: any) { setError(e.message) }
    finally { setBusy(null) }
  }

  const handleDelete = async () => {
    if (!deleteConfirm) return
    setBusy(deleteConfirm.id)
    try { await api.deleteEvent(deleteConfirm.id); load() }
    catch (e: any) { setError(e.message) }
    finally { setBusy(null); setDeleteConfirm(null) }
  }

  // ── Dialog — full-screen on mobile, normal on desktop ──────────────────────

  const dialogContent = (
    <EventForm form={form} saving={saving} error={formError} onChange={handleChange} />
  )

  const dialogTitle = editing ? 'Editar Evento' : 'Novo Evento'

  const saveButton = (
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

  return (
    <Box p={{ xs: 2, sm: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 1 }}>
        <Box flexGrow={1}>
          <Typography variant="h5" fontWeight={700}>Eventos</Typography>
          <Typography variant="body2" color="text.secondary">Crie, edite e publique eventos.</Typography>
        </Box>
        <Tooltip title="Atualizar">
          <IconButton onClick={load} size="small"><RefreshIcon /></IconButton>
        </Tooltip>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate} sx={{ boxShadow: 'none', fontWeight: 600 }}>
          {isMobile ? 'Novo' : 'Novo Evento'}
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {loading ? (
        [1, 2, 3].map(i => <Skeleton key={i} variant="rounded" height={110} sx={{ mb: 2, borderRadius: 2 }} />)
      ) : events.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <EmptyIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary">Nenhum evento. Crie o primeiro.</Typography>
        </Box>
      ) : (
        events.map(ev => (
          <Card key={ev.id} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, mb: 2 }}>
            <CardContent sx={{ pb: '16px !important' }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                <Box flexGrow={1} minWidth={0}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
                    <Typography fontWeight={700} fontSize={15}>{ev.title}</Typography>
                    <Chip label={ev.published ? 'Publicado' : 'Rascunho'} size="small" color={ev.published ? 'success' : 'default'} />
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                    {new Date(ev.startDate).toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })}
                    {ev.location && ` · ${ev.location}`}
                  </Typography>
                  <Typography variant="body2" sx={{ maxHeight: 40, overflow: 'hidden' }}>{ev.description}</Typography>
                  <Typography variant="caption" color="text.secondary" mt={0.5} display="block">
                    {ev.currentAttendees}{ev.maxAttendees ? `/${ev.maxAttendees}` : ''} inscritos
                  </Typography>
                </Box>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0.5} flexShrink={0}>
                  <Tooltip title={ev.published ? 'Despublicar' : 'Publicar'}>
                    <IconButton size="small" onClick={() => handleTogglePublish(ev)} disabled={busy === ev.id}>
                      {busy === ev.id
                        ? <CircularProgress size={18} />
                        : ev.published ? <UnpublishIcon fontSize="small" /> : <PublishIcon fontSize="small" />}
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Editar">
                    <IconButton size="small" onClick={() => openEdit(ev)}><EditIcon fontSize="small" /></IconButton>
                  </Tooltip>
                  <Tooltip title="Eliminar">
                    <IconButton size="small" color="error" onClick={() => setDeleteConfirm(ev)}><DeleteIcon fontSize="small" /></IconButton>
                  </Tooltip>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        ))
      )}

      {/* ── Form dialog: full-screen on mobile ─────────────────────────── */}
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
              <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1, ml: 1 }}>
                {dialogTitle}
              </Typography>
              {saveButton}
            </Toolbar>
          </AppBar>
          <Box sx={{ p: 2, overflowY: 'auto' }}>
            {dialogContent}
          </Box>
        </Dialog>
      ) : (
        <Dialog open={dialogOpen} onClose={() => !saving && setDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle fontWeight={700}>{dialogTitle}</DialogTitle>
          <DialogContent dividers>
            <Box pt={1}>{dialogContent}</Box>
          </DialogContent>
          <DialogActions sx={{ p: 2, gap: 1 }}>
            <Button onClick={() => setDialogOpen(false)} disabled={saving} sx={{ textTransform: 'none' }}>
              Cancelar
            </Button>
            {saveButton}
          </DialogActions>
        </Dialog>
      )}

      {/* Delete confirm */}
      <Dialog open={deleteConfirm !== null} onClose={() => setDeleteConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={700}>Eliminar evento?</DialogTitle>
        <DialogContent>
          <Typography>
            Tem a certeza que deseja eliminar <strong>{deleteConfirm?.title}</strong>?
            Esta ação é irreversível.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteConfirm(null)} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button
            variant="contained" color="error" onClick={handleDelete}
            disabled={busy !== null} sx={{ textTransform: 'none', boxShadow: 'none' }}
          >
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
