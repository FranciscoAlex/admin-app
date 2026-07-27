'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  Box, Typography, Tab, Tabs, Card, CardContent, Button, Alert,
  Skeleton, Stack, Switch, FormControlLabel, TextField, Divider,
  CircularProgress, Chip, Tooltip, Select, MenuItem, InputLabel,
  FormControl, FormHelperText,
} from '@mui/material'
import {
  TextFields as FontIcon, SmartToy as BotIcon,
  PlayArrow as TriggerIcon, Save as SaveIcon,
  CheckCircle as OkIcon, Info as InfoIcon,
} from '@mui/icons-material'
import { api } from '@/services/api'

// ─── Font options ─────────────────────────────────────────────────────────────

const FONTS = [
  { value: 'Inter',              label: 'Inter',              sample: 'Modern & clean — padrão' },
  { value: 'Roboto',             label: 'Roboto',             sample: 'Google Material style' },
  { value: 'Poppins',            label: 'Poppins',            sample: 'Arredondada e amigável' },
  { value: 'DM Sans',            label: 'DM Sans',            sample: 'Elegante e legível' },
  { value: 'Plus Jakarta Sans',  label: 'Plus Jakarta Sans',  sample: 'Contemporânea' },
  { value: 'Nunito',             label: 'Nunito',             sample: 'Suave e acessível' },
  { value: 'Lato',               label: 'Lato',               sample: 'Clássica e versátil' },
  { value: 'Montserrat',         label: 'Montserrat',         sample: 'Bold e impactante' },
]

const GOOGLE_FONTS_URL = (font: string) =>
  `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}:wght@400;500;600;700&display=swap`

// ─── AI models ────────────────────────────────────────────────────────────────

const AI_MODELS = [
  { value: 'google/gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite', desc: 'Rápido · económico · recomendado' },
  { value: 'google/gemini-2.5-flash',      label: 'Gemini 2.5 Flash',      desc: 'Mais capaz que Lite' },
  { value: 'google/gemini-2.0-flash-001',  label: 'Gemini 2.0 Flash',      desc: 'Estável e eficiente' },
  { value: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B',   desc: 'Open source · sem custos OpenRouter' },
  { value: 'openai/gpt-4o-mini',           label: 'GPT-4o Mini',           desc: 'OpenAI · qualidade alta' },
]

// ─── Config key helpers ───────────────────────────────────────────────────────

type Config = Record<string, string>

function cfgVal(config: Config, key: string, fallback = ''): string {
  return config[key] ?? fallback
}

// ─── Tab panel ────────────────────────────────────────────────────────────────

function TabPanel({ value, index, children }: { value: number; index: number; children: React.ReactNode }) {
  return value === index ? <Box pt={3}>{children}</Box> : null
}

// ─── Font tab ─────────────────────────────────────────────────────────────────

function FontTab({ config, onSave, saving }: { config: Config; onSave(vals: Config): Promise<void>; saving: boolean }) {
  const [selected, setSelected] = useState(config.font_family || 'Inter')
  const [dirty, setDirty] = useState(false)

  useEffect(() => { setSelected(config.font_family || 'Inter') }, [config.font_family])

  // Inject Google Font link for the preview
  useEffect(() => {
    const id = 'admin-font-preview-link'
    let link = document.getElementById(id) as HTMLLinkElement | null
    if (!link) {
      link = document.createElement('link')
      link.id = id
      link.rel = 'stylesheet'
      document.head.appendChild(link)
    }
    const allFonts = FONTS.map(f => `family=${encodeURIComponent(f.value)}:wght@400;600;700`).join('&')
    link.href = `https://fonts.googleapis.com/css2?${allFonts}&display=swap`
  }, [])

  const handleSelect = (font: string) => {
    setSelected(font)
    setDirty(font !== (config.font_family || 'Inter'))
  }

  const handleSave = async () => {
    await onSave({ font_family: selected })
    setDirty(false)
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="subtitle1" fontWeight={700} mb={0.5}>Fonte da aplicação</Typography>
        <Typography variant="body2" color="text.secondary">
          A fonte seleccionada é aplicada automaticamente no site principal para todos os utilizadores.
        </Typography>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 1.5 }}>
        {FONTS.map(font => (
          <Card
            key={font.value}
            elevation={0}
            onClick={() => handleSelect(font.value)}
            sx={{
              border: '2px solid',
              borderColor: selected === font.value ? 'primary.main' : 'divider',
              borderRadius: 2,
              cursor: 'pointer',
              transition: 'all 0.15s',
              bgcolor: selected === font.value ? 'primary.50' : 'background.paper',
              '&:hover': { borderColor: 'primary.light', bgcolor: 'action.hover' },
            }}
          >
            <CardContent sx={{ p: 2, pb: '12px !important' }}>
              <Typography
                fontWeight={700}
                fontSize={18}
                sx={{ fontFamily: `"${font.value}", sans-serif`, mb: 0.25 }}
              >
                {font.label}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontFamily: `"${font.value}", sans-serif` }}
              >
                {font.sample}
              </Typography>
              <Box sx={{ mt: 1, fontFamily: `"${font.value}", sans-serif`, fontSize: 12, color: 'text.secondary' }}>
                Aa Bb Cc — 0123 — !@#
              </Box>
              {selected === font.value && (
                <OkIcon color="primary" sx={{ fontSize: 16, float: 'right', mt: -3 }} />
              )}
            </CardContent>
          </Card>
        ))}
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
          disabled={saving || !dirty}
          onClick={handleSave}
          sx={{ textTransform: 'none', boxShadow: 'none', fontWeight: 600 }}
        >
          {saving ? 'Salvando…' : 'Guardar fonte'}
        </Button>
        {!dirty && config.font_family && (
          <Typography variant="caption" color="text.secondary">
            Fonte atual: <strong>{config.font_family}</strong>
          </Typography>
        )}
      </Box>
    </Stack>
  )
}

// ─── Bot tab ──────────────────────────────────────────────────────────────────

function BotTab({ config, onSave, saving }: { config: Config; onSave(vals: Config): Promise<void>; saving: boolean }) {
  const [form, setForm] = useState<Config>({})
  const [triggering, setTriggering] = useState(false)
  const [triggerMsg, setTriggerMsg] = useState<{ ok: boolean; msg: string } | null>(null)
  const [dirty, setDirty] = useState(false)

  useEffect(() => { setForm({ ...config }) }, [config])

  const set = (key: string, val: string) => {
    setForm(f => ({ ...f, [key]: val }))
    setDirty(true)
  }

  const handleSave = async () => {
    await onSave(form)
    setDirty(false)
  }

  const handleTrigger = async () => {
    setTriggering(true); setTriggerMsg(null)
    try {
      const res = await api.triggerBot()
      setTriggerMsg({ ok: res.status === 'ok', msg: res.message })
    } catch (e: any) {
      setTriggerMsg({ ok: false, msg: e.message })
    } finally {
      setTriggering(false)
    }
  }

  const botEnabled = cfgVal(form, 'bot_enabled', 'true') === 'true'
  const botAccounts = cfgVal(form, 'bot_account_email', '')
    .split(/[,;]/)
    .map(e => e.trim())
    .filter(Boolean)

  return (
    <Stack spacing={3}>
      {/* Status + manual trigger */}
      <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Box flexGrow={1}>
              <Typography fontWeight={700} mb={0.25}>Estado do bot</Typography>
              <Typography variant="body2" color="text.secondary">
                O bot scrapa notícias de Expansão Angola e O Telegrama e publica posts com resumo por IA.
              </Typography>
            </Box>
            <FormControlLabel
              control={
                <Switch
                  checked={botEnabled}
                  onChange={e => set('bot_enabled', String(e.target.checked))}
                />
              }
              label={botEnabled ? 'Activo' : 'Inactivo'}
              sx={{ mr: 0 }}
            />
          </Box>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              startIcon={triggering ? <CircularProgress size={16} /> : <TriggerIcon />}
              disabled={triggering}
              onClick={handleTrigger}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              {triggering ? 'A executar…' : 'Executar bot agora'}
            </Button>
            <Typography variant="caption" color="text.secondary">
              Força o scrape e publicação imediatamente, independente do horário.
            </Typography>
          </Box>

          {triggerMsg && (
            <Alert severity={triggerMsg.ok ? 'success' : 'error'} sx={{ mt: 1.5, borderRadius: 2 }}>
              {triggerMsg.msg}
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Schedule & volume */}
      <Box>
        <Typography variant="subtitle1" fontWeight={700} mb={2}>Agendamento e volume</Typography>
        <Stack spacing={2}>
          <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
            <TextField
              label="Artigos por dia"
              type="number"
              size="small"
              sx={{ width: 160 }}
              value={cfgVal(form, 'bot_articles_per_day', '1')}
              onChange={e => set('bot_articles_per_day', e.target.value)}
              inputProps={{ min: 1, max: 10 }}
              helperText="Máx. posts por execução"
            />
            <TextField
              label="Cron schedule"
              size="small"
              sx={{ flexGrow: 1 }}
              value={cfgVal(form, 'bot_cron', '0 0 8 * * *')}
              onChange={e => set('bot_cron', e.target.value)}
              helperText='Exemplo: "0 0 8 * * *" = todos os dias às 08:00 (Angola). Requer reinício do servidor.'
            />
          </Box>

          <Box>
            <TextField
              label="Contas do bot"
              size="small"
              fullWidth
              value={cfgVal(form, 'bot_account_email', '')}
              onChange={e => set('bot_account_email', e.target.value)}
              helperText="Emails dos utilizadores que publicam os posts, separados por vírgula. Cada um deve existir na base de dados. Com mais do que uma conta, o bot alterna entre elas a cada publicação."
            />
            {botAccounts.length > 1 && (
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 1 }}>
                {botAccounts.map(email => (
                  <Chip key={email} label={email} size="small" variant="outlined" />
                ))}
              </Box>
            )}
          </Box>
        </Stack>
      </Box>

      {/* AI settings */}
      <Box>
        <Typography variant="subtitle1" fontWeight={700} mb={2}>Inteligência Artificial (OpenRouter)</Typography>
        <Stack spacing={2}>
          <FormControl size="small" fullWidth>
            <InputLabel>Modelo de IA</InputLabel>
            <Select
              label="Modelo de IA"
              value={cfgVal(form, 'openrouter_model', 'google/gemini-2.5-flash-lite')}
              onChange={e => set('openrouter_model', e.target.value)}
            >
              {AI_MODELS.map(m => (
                <MenuItem key={m.value} value={m.value}>
                  <Box>
                    <Typography fontSize={13} fontWeight={600}>{m.label}</Typography>
                    <Typography variant="caption" color="text.secondary">{m.desc}</Typography>
                  </Box>
                </MenuItem>
              ))}
            </Select>
            <FormHelperText>Usado para resumir artigos e gerar posts</FormHelperText>
          </FormControl>

          <TextField
            label="OpenRouter API Key"
            size="small"
            fullWidth
            type="password"
            value={cfgVal(form, 'openrouter_api_key', '')}
            onChange={e => set('openrouter_api_key', e.target.value)}
            helperText="Obtém a tua chave em openrouter.ai — começa com sk-or-v1-"
          />

          <TextField
            label="Prefixo das publicações (opcional)"
            size="small"
            fullWidth
            multiline
            rows={2}
            value={cfgVal(form, 'bot_post_prefix', '')}
            onChange={e => set('bot_post_prefix', e.target.value)}
            helperText='Texto adicionado ao início de cada post publicado pelo bot. Ex: "📰 Notícia do dia:"'
          />
        </Stack>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
          disabled={saving || !dirty}
          onClick={handleSave}
          sx={{ textTransform: 'none', boxShadow: 'none', fontWeight: 600 }}
        >
          {saving ? 'Salvando…' : 'Guardar configurações'}
        </Button>
        {!dirty && <Typography variant="caption" color="success.main">Configurações guardadas</Typography>}
      </Box>
    </Stack>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [tab, setTab] = useState(0)
  const [config, setConfig] = useState<Config>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState(false)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const rows = await api.getAllConfig()
      const map: Config = {}
      rows.forEach(r => { map[r.configKey] = r.configValue ?? '' })
      setConfig(map)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const handleSave = async (values: Config) => {
    setSaving(true)
    try {
      await api.setAllConfig(values)
      setConfig(prev => ({ ...prev, ...values }))
      setSavedMsg(true)
      setTimeout(() => setSavedMsg(false), 3000)
    } catch (e: any) { setError(e.message) }
    finally { setSaving(false) }
  }

  return (
    <Box p={{ xs: 2, sm: 4 }}>
      <Typography variant="h5" fontWeight={700} mb={0.5}>Configurações</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Fonte da aplicação e configuração do bot de publicação automática.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {savedMsg && <Alert severity="success" sx={{ mb: 2 }}>Configurações guardadas com sucesso.</Alert>}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', mb: 0 }}>
        <Tab icon={<FontIcon fontSize="small" />} iconPosition="start" label="Fonte" sx={{ textTransform: 'none', fontWeight: 600 }} />
        <Tab icon={<BotIcon fontSize="small" />} iconPosition="start" label="Bot de Notícias" sx={{ textTransform: 'none', fontWeight: 600 }} />
      </Tabs>

      {loading ? (
        <Box pt={3}>
          {[1, 2, 3].map(i => <Skeleton key={i} variant="rounded" height={60} sx={{ mb: 1.5, borderRadius: 2 }} />)}
        </Box>
      ) : (
        <>
          <TabPanel value={tab} index={0}>
            <FontTab config={config} onSave={handleSave} saving={saving} />
          </TabPanel>
          <TabPanel value={tab} index={1}>
            <BotTab config={config} onSave={handleSave} saving={saving} />
          </TabPanel>
        </>
      )}
    </Box>
  )
}
