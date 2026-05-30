'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  Box, Typography, Card, CardContent, Button, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert,
  Skeleton, Stack, Switch, FormControlLabel, Divider, InputAdornment,
} from '@mui/material'
import {
  Edit as EditIcon, Refresh as RefreshIcon,
  Star as StarIcon, CheckCircle as CheckIcon,
  Payments as PlansIcon, InfoOutlined as InfoIcon,
} from '@mui/icons-material'
import { api, type PlanConfig } from '@/services/api'

const PLAN_ORDER = ['weekly', 'monthly', 'annual']
const PLAN_COLORS: Record<string, string> = {
  weekly: '#2196f3',
  monthly: '#FB8500',
  annual: '#0A2463',
}

function fmt(n: number) {
  return n.toLocaleString('pt-AO')
}

function PlanCard({ plan, onEdit }: { plan: PlanConfig; onEdit: () => void }) {
  const color = PLAN_COLORS[plan.planId] ?? '#607d8b'

  return (
    <Card
      elevation={0}
      sx={{
        border: '2px solid',
        borderColor: plan.popular ? color : 'divider',
        borderRadius: 3,
        position: 'relative',
        overflow: 'visible',
      }}
    >
      {plan.popular && (
        <Chip
          label="Popular"
          size="small"
          icon={<StarIcon sx={{ fontSize: 14 }} />}
          sx={{
            position: 'absolute',
            top: -12,
            left: '50%',
            transform: 'translateX(-50%)',
            bgcolor: color,
            color: 'white',
            fontWeight: 700,
            fontSize: 11,
            '& .MuiChip-icon': { color: 'white' },
          }}
        />
      )}

      <CardContent sx={{ p: 3 }}>
        {/* Header row */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="overline" sx={{ color, fontWeight: 700, letterSpacing: 1.5 }}>
              {plan.name}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mt: 0.25 }}>
              <Typography variant="h4" fontWeight={800}>
                {fmt(plan.displayPrice)}
              </Typography>
              <Typography variant="body2" color="text.secondary" fontWeight={500}>
                Kz{plan.period}
              </Typography>
            </Box>
            {plan.originalPrice && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                <Typography
                  variant="body2"
                  sx={{ textDecoration: 'line-through', color: 'text.disabled' }}
                >
                  {fmt(plan.originalPrice)} Kz
                </Typography>
                {plan.discount && (
                  <Chip label={plan.discount} size="small" color="success" sx={{ height: 18, fontSize: 10, fontWeight: 700 }} />
                )}
              </Box>
            )}
          </Box>
          <Tooltip title="Editar plano">
            <IconButton size="small" onClick={onEdit} sx={{ border: '1px solid', borderColor: 'divider' }}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        <Divider sx={{ my: 1.5 }} />

        {/* Stripe info */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
            Stripe Price ID
          </Typography>
          <Typography
            variant="body2"
            sx={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all', color: plan.stripePriceId?.startsWith('price_') ? 'success.main' : 'error.main' }}
          >
            {plan.stripePriceId || '— não configurado —'}
          </Typography>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
            Taxa de câmbio
          </Typography>
          <Typography variant="body2">
            1 EUR = {plan.exchangeRate} Kz
          </Typography>
        </Box>

        {/* Features */}
        <Stack spacing={0.5}>
          {plan.features.map((f, i) => (
            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CheckIcon sx={{ fontSize: 14, color }} />
              <Typography variant="caption">{f}</Typography>
            </Box>
          ))}
        </Stack>

        {plan.updatedAt && (
          <Typography variant="caption" color="text.disabled" display="block" mt={1.5}>
            Atualizado: {new Date(plan.updatedAt).toLocaleString('pt-AO')}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

interface EditDialogProps {
  plan: PlanConfig | null
  onClose: () => void
  onSave: (planId: string, data: Partial<PlanConfig>) => Promise<void>
  saving: boolean
  error: string | null
}

function EditDialog({ plan, onClose, onSave, saving, error }: EditDialogProps) {
  const [form, setForm] = useState<Partial<PlanConfig>>({})

  useEffect(() => {
    if (plan) setForm({ ...plan })
  }, [plan])

  if (!plan) return null

  const set = (key: keyof PlanConfig, val: any) =>
    setForm(f => ({ ...f, [key]: val }))

  const numField = (key: keyof PlanConfig, label: string, helpText?: string, endAdornment?: string) => (
    <TextField
      key={key}
      label={label}
      type="number"
      fullWidth
      size="small"
      value={form[key] ?? ''}
      disabled={saving}
      helperText={helpText}
      onChange={e => set(key, e.target.value === '' ? undefined : Number(e.target.value))}
      InputProps={endAdornment ? { endAdornment: <InputAdornment position="end">{endAdornment}</InputAdornment> } : undefined}
    />
  )

  const textField = (key: keyof PlanConfig, label: string, helpText?: string) => (
    <TextField
      key={key}
      label={label}
      fullWidth
      size="small"
      value={(form[key] as string) ?? ''}
      disabled={saving}
      helperText={helpText}
      onChange={e => set(key, e.target.value)}
    />
  )

  const handleFeaturesChange = (val: string) => {
    const lines = val.split('\n').map(l => l.trim()).filter(Boolean)
    set('features', lines)
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle fontWeight={700}>
        Editar plano — {plan.name}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={1}>
          <Alert severity="info" icon={<InfoIcon />} sx={{ fontSize: 12 }}>
            Alterar o <strong>Stripe Price ID</strong> aplica-se imediatamente aos novos checkouts.
            Para mudar o valor cobrado, crie um novo price no Stripe Dashboard e cole o ID aqui.
          </Alert>

          {textField('name', 'Nome do plano')}

          {textField('stripePriceId', 'Stripe Price ID', 'Começa com price_  — obtido no Stripe Dashboard')}

          {numField('exchangeRate', 'Taxa EUR → AOA', 'Usada para calcular o preço equivalente automaticamente', 'Kz/€')}

          {numField('displayPrice', 'Preço de exibição', 'Valor em Kwanza mostrado ao utilizador', 'Kz')}

          {numField('originalPrice', 'Preço original (riscado)', 'Deixe em branco para não mostrar desconto', 'Kz')}

          {textField('discount', 'Label de desconto', 'Ex: "25% OFF" — deixe em branco para não mostrar')}

          {textField('period', 'Período', 'Ex: /semana, /mês, /ano')}

          <FormControlLabel
            control={
              <Switch
                checked={!!form.popular}
                disabled={saving}
                onChange={e => set('popular', e.target.checked)}
              />
            }
            label="Marcar como plano popular"
          />

          <TextField
            label="Funcionalidades (uma por linha)"
            fullWidth
            multiline
            rows={5}
            size="small"
            disabled={saving}
            value={(form.features ?? []).join('\n')}
            onChange={e => handleFeaturesChange(e.target.value)}
            helperText="Cada linha torna-se um item de funcionalidade"
          />

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} disabled={saving} sx={{ textTransform: 'none' }}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          disabled={saving || !form.stripePriceId || !form.displayPrice}
          onClick={() => onSave(plan.planId, form)}
          sx={{ textTransform: 'none', boxShadow: 'none', fontWeight: 600 }}
        >
          {saving ? 'Salvando...' : 'Salvar alterações'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default function PlansPage() {
  const [plans, setPlans] = useState<PlanConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<PlanConfig | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getAllPlans()
      // Ensure consistent order
      const ordered = PLAN_ORDER.map(id => data.find(p => p.planId === id)).filter(Boolean) as PlanConfig[]
      setPlans(ordered)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleSave = async (planId: string, data: Partial<PlanConfig>) => {
    setSaving(true)
    setSaveError(null)
    try {
      const updated = await api.updatePlan(planId, data)
      setPlans(prev => prev.map(p => p.planId === planId ? updated : p))
      setEditing(null)
      setSuccessMsg(`Plano "${updated.name}" atualizado com sucesso.`)
      setTimeout(() => setSuccessMsg(null), 4000)
    } catch (e: any) {
      setSaveError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box p={4}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
        <PlansIcon sx={{ mr: 1.5, color: 'primary.main', fontSize: 28 }} />
        <Typography variant="h5" fontWeight={700} flexGrow={1}>Planos & Preços</Typography>
        <Tooltip title="Atualizar">
          <IconButton onClick={load} size="small"><RefreshIcon /></IconButton>
        </Tooltip>
      </Box>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Gerencie os planos de subscrição premium. Alterações entram em vigor imediatamente para novos checkouts.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {successMsg && <Alert severity="success" sx={{ mb: 2 }}>{successMsg}</Alert>}

      {loading ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 3 }}>
          {[1, 2, 3].map(i => <Skeleton key={i} variant="rounded" height={320} sx={{ borderRadius: 3 }} />)}
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 3 }}>
          {plans.map(plan => (
            <PlanCard key={plan.planId} plan={plan} onEdit={() => { setSaveError(null); setEditing(plan) }} />
          ))}
        </Box>
      )}

      <EditDialog
        plan={editing}
        onClose={() => setEditing(null)}
        onSave={handleSave}
        saving={saving}
        error={saveError}
      />
    </Box>
  )
}
