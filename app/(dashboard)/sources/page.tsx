'use client'
import { useEffect, useState } from 'react'
import {
  Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, FormControlLabel, IconButton, Paper, Switch,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, Tooltip, Typography, Alert, LinearProgress,
} from '@mui/material'
import {
  Add as AddIcon, Delete as DeleteIcon, Edit as EditIcon,
  Psychology as AiIcon, Refresh as RefreshIcon, CheckCircle, Error, HelpOutline,
} from '@mui/icons-material'
import { api, NewsSource } from '@/services/api'

const EMPTY: NewsSource = {
  name: '',
  baseUrl: '',
  listUrl: '',
  enabled: true,
  articlesPerRun: 2,
  selectorsJson: '',
  legacy: false,
}

type EditSelectors = {
  articleLinks: string
  title: string
  body: string
  image: string
}

function parseSelectors(json?: string): EditSelectors {
  try {
    if (!json) return { articleLinks: '', title: '', body: '', image: '' }
    const parsed = JSON.parse(json)
    return {
      articleLinks: parsed.articleLinks ?? '',
      title: parsed.title ?? '',
      body: parsed.body ?? '',
      image: parsed.image ?? '',
    }
  } catch {
    return { articleLinks: '', title: '', body: '', image: '' }
  }
}

function buildSelectorsJson(sel: EditSelectors): string {
  return JSON.stringify({
    articleLinks: sel.articleLinks || null,
    title: sel.title || null,
    body: sel.body || null,
    image: sel.image || null,
  })
}

function StatusChip({ status }: { status?: string }) {
  if (status === 'ACTIVE') return <Chip label="Activo" color="success" size="small" icon={<CheckCircle />} />
  if (status === 'ERROR') return <Chip label="Erro" color="error" size="small" icon={<Error />} />
  return <Chip label="Config. necessária" color="warning" size="small" icon={<HelpOutline />} />
}

export default function SourcesPage() {
  const [sources, setSources] = useState<NewsSource[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<NewsSource | null>(null)
  const [form, setForm] = useState<NewsSource>(EMPTY)
  const [selectors, setSelectors] = useState<EditSelectors>({ articleLinks: '', title: '', body: '', image: '' })
  const [analyzing, setAnalyzing] = useState(false)
  const [analyzeMsg, setAnalyzeMsg] = useState('')
  const [previewTitles, setPreviewTitles] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      setSources(await api.getAllSources())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const openAdd = () => {
    setEditTarget(null)
    setForm(EMPTY)
    setSelectors({ articleLinks: '', title: '', body: '', image: '' })
    setAnalyzeMsg('')
    setPreviewTitles([])
    setError('')
    setDialogOpen(true)
  }

  const openEdit = (s: NewsSource) => {
    setEditTarget(s)
    setForm({ ...s })
    setSelectors(parseSelectors(s.selectorsJson))
    setAnalyzeMsg('')
    setPreviewTitles([])
    setError('')
    setDialogOpen(true)
  }

  const closeDialog = () => {
    if (saving || analyzing) return
    setDialogOpen(false)
  }

  const handleAnalyze = async () => {
    if (!form.listUrl) { setError('Introduza o URL da lista de artigos.'); return }
    setAnalyzing(true)
    setAnalyzeMsg('')
    setPreviewTitles([])
    setError('')
    try {
      const result = await api.analyzeSource(form.listUrl, editTarget?.id)
      if (result.selectorsJson) setSelectors(parseSelectors(result.selectorsJson))
      setAnalyzeMsg(result.analyzeMessage ?? '')
      setPreviewTitles(result.previewTitles ?? [])
    } catch (e: unknown) {
      setError((e as Error).message ?? 'Análise falhou.')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleSave = async () => {
    if (!form.name || !form.listUrl) { setError('Nome e URL da lista são obrigatórios.'); return }
    setSaving(true)
    setError('')
    try {
      const payload: NewsSource = {
        ...form,
        selectorsJson: buildSelectorsJson(selectors),
      }
      if (editTarget?.id) {
        await api.updateSource(editTarget.id, payload)
      } else {
        await api.createSource(payload)
      }
      setDialogOpen(false)
      await load()
    } catch (e: unknown) {
      setError((e as Error).message ?? 'Erro ao guardar.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Eliminar esta fonte de notícias?')) return
    await api.deleteSource(id)
    await load()
  }

  const handleToggle = async (s: NewsSource) => {
    if (!s.id) return
    await api.updateSource(s.id, { ...s, enabled: !s.enabled })
    await load()
  }

  return (
    <Box p={{ xs: 2, sm: 3, md: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h5" fontWeight={700}>Fontes de Notícias</Typography>
          <Typography variant="body2" color="text.secondary">
            Gerencie as fontes de notícias raspadas diariamente pelo bot
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
          Nova Fonte
        </Button>
        <Tooltip title="Actualizar">
          <IconButton onClick={load}><RefreshIcon /></IconButton>
        </Tooltip>
      </Box>

      {loading ? (
        <LinearProgress />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow sx={{ '& th': { fontWeight: 600 } }}>
                <TableCell>Nome</TableCell>
                <TableCell>URL da Lista</TableCell>
                <TableCell>Artigos/Dia</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Activo</TableCell>
                <TableCell align="right">Acções</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sources.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    Nenhuma fonte configurada
                  </TableCell>
                </TableRow>
              )}
              {sources.map(s => (
                <TableRow key={s.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>{s.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{s.baseUrl}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>{s.listUrl}</Typography>
                  </TableCell>
                  <TableCell>{s.articlesPerRun}</TableCell>
                  <TableCell>
                    <Chip label={s.legacy ? 'Legacy' : 'Genérico'} size="small" variant="outlined"
                      color={s.legacy ? 'secondary' : 'primary'} />
                  </TableCell>
                  <TableCell>
                    <StatusChip status={s.status} />
                    {s.lastError && (
                      <Tooltip title={s.lastError}>
                        <Typography variant="caption" color="error" display="block" noWrap sx={{ maxWidth: 160 }}>
                          {s.lastError}
                        </Typography>
                      </Tooltip>
                    )}
                  </TableCell>
                  <TableCell>
                    <Switch size="small" checked={s.enabled} onChange={() => handleToggle(s)} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Editar">
                      <IconButton size="small" onClick={() => openEdit(s)}><EditIcon fontSize="small" /></IconButton>
                    </Tooltip>
                    {!s.legacy && (
                      <Tooltip title="Eliminar">
                        <IconButton size="small" color="error" onClick={() => s.id && handleDelete(s.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="md" fullWidth>
        <DialogTitle>{editTarget ? 'Editar Fonte' : 'Nova Fonte de Notícias'}</DialogTitle>
        <DialogContent dividers>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
            <TextField
              label="Nome *"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              disabled={editTarget?.legacy}
              fullWidth
            />
            <TextField
              label="URL Base (domínio)"
              value={form.baseUrl}
              onChange={e => setForm(f => ({ ...f, baseUrl: e.target.value }))}
              placeholder="https://exemplo.com"
              disabled={editTarget?.legacy}
              fullWidth
            />
          </Box>

          <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
            <TextField
              label="URL da lista de artigos *"
              value={form.listUrl}
              onChange={e => setForm(f => ({ ...f, listUrl: e.target.value }))}
              placeholder="https://exemplo.com/economia/"
              disabled={editTarget?.legacy}
              fullWidth
            />
            <TextField
              label="Art./Dia"
              type="number"
              value={form.articlesPerRun}
              onChange={e => setForm(f => ({ ...f, articlesPerRun: Number(e.target.value) }))}
              sx={{ width: 100 }}
              inputProps={{ min: 1, max: 10 }}
            />
          </Box>

          <FormControlLabel
            control={<Switch checked={form.enabled} onChange={e => setForm(f => ({ ...f, enabled: e.target.checked }))} />}
            label="Activa"
            sx={{ mb: 2 }}
          />

          {!editTarget?.legacy && (
            <>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="subtitle2" fontWeight={600}>
                  Selectores CSS
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={analyzing ? <CircularProgress size={14} /> : <AiIcon />}
                  onClick={handleAnalyze}
                  disabled={analyzing || !form.listUrl}
                >
                  {analyzing ? 'A analisar…' : 'Detectar com IA'}
                </Button>
              </Box>

              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                Clique em "Detectar com IA" para que o OpenRouter analise a página e sugira os selectores.
                Revise e ajuste antes de guardar.
              </Typography>

              {analyzeMsg && (
                <Alert severity={previewTitles.length > 0 ? 'success' : 'warning'} sx={{ mb: 2 }}>
                  {analyzeMsg}
                  {previewTitles.length > 0 && (
                    <Box component="ul" sx={{ mt: 1, mb: 0, pl: 2 }}>
                      {previewTitles.map((t, i) => <li key={i}><Typography variant="caption">{t}</Typography></li>)}
                    </Box>
                  )}
                </Alert>
              )}

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                <TextField
                  label="articleLinks — links para artigos"
                  value={selectors.articleLinks}
                  onChange={e => setSelectors(s => ({ ...s, articleLinks: e.target.value }))}
                  placeholder="a.article-link, h2 a"
                  helperText="Selector de <a> na página de lista"
                  fullWidth size="small"
                />
                <TextField
                  label="title — título do artigo"
                  value={selectors.title}
                  onChange={e => setSelectors(s => ({ ...s, title: e.target.value }))}
                  placeholder="h1, .article-title"
                  helperText="Selector na página de detalhe"
                  fullWidth size="small"
                />
                <TextField
                  label="body — corpo do artigo"
                  value={selectors.body}
                  onChange={e => setSelectors(s => ({ ...s, body: e.target.value }))}
                  placeholder=".article-content, article"
                  helperText="Selector do texto principal"
                  fullWidth size="small"
                />
                <TextField
                  label="image — imagem principal"
                  value={selectors.image}
                  onChange={e => setSelectors(s => ({ ...s, image: e.target.value }))}
                  placeholder="img.featured-image"
                  helperText="Selector da imagem (opcional)"
                  fullWidth size="small"
                />
              </Box>
            </>
          )}

          {editTarget?.legacy && (
            <Alert severity="info" sx={{ mt: 2 }}>
              Esta é uma fonte legacy com scraper dedicado. Apenas o nome, URL e artigos/dia podem ser editados.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog} disabled={saving || analyzing}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving || analyzing}
            startIcon={saving ? <CircularProgress size={14} /> : null}
          >
            {saving ? 'A guardar…' : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
