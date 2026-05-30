'use client'
import { Box, Card, Typography, type SvgIconComponent } from '@mui/material'

interface Props {
  label: string
  value: number | string
  icon: SvgIconComponent
  color: string
  sub?: string
}

export function StatCard({ label, value, icon: Icon, color, sub }: Props) {
  return (
    <Card
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Box
        sx={{
          width: 48, height: 48, borderRadius: 2,
          bgcolor: `${color}18`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon sx={{ fontSize: 24, color }} />
      </Box>
      <Box>
        <Typography variant="h5" fontWeight={700} lineHeight={1}>
          {typeof value === 'number' ? value.toLocaleString('pt-BR') : value}
        </Typography>
        <Typography variant="body2" color="text.secondary" mt={0.25}>
          {label}
        </Typography>
        {sub && (
          <Typography variant="caption" color="text.secondary">
            {sub}
          </Typography>
        )}
      </Box>
    </Card>
  )
}
