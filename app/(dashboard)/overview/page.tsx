'use client'
import { useEffect, useState } from 'react'
import { Box, Grid, Typography, Card, CardContent, Divider, Skeleton } from '@mui/material'
import {
  People as PeopleIcon,
  PersonAdd as PersonAddIcon,
  Article as ArticleIcon,
  Visibility as ViewsIcon,
  ThumbUp as LikesIcon,
  Comment as CommentsIcon,
  HourglassEmpty as PendingIcon,
  CheckCircle as ApprovedIcon,
  TrendingUp as TrendingIcon,
  Groups as ActiveIcon,
} from '@mui/icons-material'
import { api, type UserStatistics, type ContentStatistics } from '@/services/api'
import { StatCard } from '@/components/StatCard'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box mb={4}>
      <Typography variant="overline" color="text.secondary" fontWeight={700} letterSpacing={1}>
        {title}
      </Typography>
      <Divider sx={{ mt: 0.5, mb: 2 }} />
      {children}
    </Box>
  )
}

export default function OverviewPage() {
  const [users, setUsers] = useState<UserStatistics | null>(null)
  const [content, setContent] = useState<ContentStatistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.getUserStatistics(), api.getContentStatistics()])
      .then(([u, c]) => { setUsers(u); setContent(c) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const sk = <Skeleton variant="rounded" height={96} sx={{ borderRadius: 2 }} />

  return (
    <Box p={4}>
      <Typography variant="h5" fontWeight={700} mb={0.5}>Visão Geral</Typography>
      <Typography variant="body2" color="text.secondary" mb={4}>
        Métricas em tempo real da plataforma Stake.
      </Typography>

      {error && (
        <Card sx={{ mb: 3, bgcolor: 'error.light', color: 'error.contrastText' }}>
          <CardContent>Erro ao carregar estatísticas: {error}</CardContent>
        </Card>
      )}

      <Section title="Utilizadores">
        <Grid container spacing={2}>
          {[
            { label: 'Total', value: users?.totalUsers, icon: PeopleIcon, color: '#0A2463' },
            { label: 'Novos este mês', value: users?.newUsersThisMonth, icon: PersonAddIcon, color: '#2196f3' },
            { label: 'Novos esta semana', value: users?.newUsersThisWeek, icon: TrendingIcon, color: '#00bcd4' },
            { label: 'Ativos (30 dias)', value: users?.activeUsersLast30Days, icon: ActiveIcon, color: '#4caf50' },
            { label: 'Ativos (7 dias)', value: users?.activeUsersLast7Days, icon: ActiveIcon, color: '#8bc34a' },
            { label: 'Administradores', value: users?.adminUsers, icon: PeopleIcon, color: '#ff5722' },
          ].map(({ label, value, icon, color }) => (
            <Grid item xs={12} sm={6} md={4} key={label}>
              {loading ? sk : <StatCard label={label} value={value ?? 0} icon={icon} color={color} />}
            </Grid>
          ))}
        </Grid>
      </Section>

      <Section title="Publicações">
        <Grid container spacing={2}>
          {[
            { label: 'Total', value: content?.totalPosts, icon: ArticleIcon, color: '#0A2463' },
            { label: 'Aprovadas', value: content?.approvedPosts, icon: ApprovedIcon, color: '#4caf50' },
            { label: 'Pendentes', value: content?.pendingPosts, icon: PendingIcon, color: '#ff9800' },
            { label: 'Hoje', value: content?.postsToday, icon: ArticleIcon, color: '#2196f3' },
            { label: 'Esta semana', value: content?.postsThisWeek, icon: ArticleIcon, color: '#9c27b0' },
            { label: 'Este mês', value: content?.postsThisMonth, icon: ArticleIcon, color: '#607d8b' },
          ].map(({ label, value, icon, color }) => (
            <Grid item xs={12} sm={6} md={4} key={label}>
              {loading ? sk : <StatCard label={label} value={value ?? 0} icon={icon} color={color} />}
            </Grid>
          ))}
        </Grid>
      </Section>

      <Section title="Engajamento">
        <Grid container spacing={2}>
          {[
            { label: 'Visualizações', value: content?.totalViews, icon: ViewsIcon, color: '#2196f3' },
            { label: 'Curtidas', value: content?.totalLikes, icon: LikesIcon, color: '#e91e63' },
            { label: 'Comentários', value: content?.totalComments, icon: CommentsIcon, color: '#ff9800' },
          ].map(({ label, value, icon, color }) => (
            <Grid item xs={12} sm={4} key={label}>
              {loading ? sk : <StatCard label={label} value={value ?? 0} icon={icon} color={color} />}
            </Grid>
          ))}
        </Grid>
      </Section>
    </Box>
  )
}
