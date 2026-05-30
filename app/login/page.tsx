'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Box, Card, TextField, Button, Typography, Alert,
  InputAdornment, IconButton, CircularProgress,
} from '@mui/material'
import { Visibility, VisibilityOff, Lock as LockIcon } from '@mui/icons-material'
import { useAuth } from '@/contexts/AuthContext'

export default function LoginPage() {
  const router = useRouter()
  const { login, isAuthenticated, loading } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && isAuthenticated) router.replace('/overview')
  }, [isAuthenticated, loading, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) { setError('Preencha todos os campos.'); return }
    setSubmitting(true)
    setError(null)
    try {
      await login(email, password)
      router.push('/overview')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#0A1929',
        px: 2,
      }}
    >
      <Card
        elevation={0}
        sx={{ width: '100%', maxWidth: 400, p: 4, borderRadius: 3 }}
        component="form"
        onSubmit={handleSubmit}
      >
        {/* Logo */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 4 }}>
          <Box
            sx={{
              width: 40, height: 40, borderRadius: 1.5,
              bgcolor: '#FB8500',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: 20, color: 'white',
            }}
          >
            S
          </Box>
          <Box>
            <Typography fontWeight={700} fontSize={18} lineHeight={1}>Stake Admin</Typography>
            <Typography fontSize={12} color="text.secondary">Painel de administração</Typography>
          </Box>
        </Box>

        <Typography variant="h6" fontWeight={700} mb={0.5}>Entrar</Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          Apenas administradores têm acesso a este painel.
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}

        <TextField
          label="Email"
          type="email"
          fullWidth
          value={email}
          onChange={e => { setEmail(e.target.value); setError(null) }}
          disabled={submitting}
          sx={{ mb: 2 }}
          autoFocus
        />

        <TextField
          label="Senha"
          type={showPassword ? 'text' : 'password'}
          fullWidth
          value={password}
          onChange={e => { setPassword(e.target.value); setError(null) }}
          disabled={submitting}
          sx={{ mb: 3 }}
          onKeyDown={e => { if (e.key === 'Enter') handleSubmit(e as any) }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={() => setShowPassword(v => !v)} edge="end" size="small">
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        <Button
          type="submit"
          variant="contained"
          fullWidth
          size="large"
          disabled={submitting || !email || !password}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <LockIcon />}
          sx={{ fontWeight: 600, py: 1.5, borderRadius: 2, boxShadow: 'none' }}
        >
          {submitting ? 'Autenticando...' : 'Entrar como Admin'}
        </Button>
      </Card>
    </Box>
  )
}
