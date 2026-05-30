'use client'
import { Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Typography, Divider, Avatar, Tooltip } from '@mui/material'
import {
  Dashboard as DashboardIcon,
  Article as PostsIcon,
  Event as EventIcon,
  ViewCarousel as BannerIcon,
  PhotoLibrary as SlideshowIcon,
  Payments as PlansIcon,
  VideoLibrary as VideosIcon,
  BusinessCenter as AssembleiasIcon,
  Settings as SettingsIcon,
  Logout as LogoutIcon,
  RssFeed as SourcesIcon,
} from '@mui/icons-material'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

const WIDTH = 240

const NAV = [
  { label: 'Visão Geral', icon: DashboardIcon, href: '/overview' },
  { label: 'Posts', icon: PostsIcon, href: '/posts' },
  { label: 'Eventos', icon: EventIcon, href: '/events' },
  { label: 'Banners', icon: BannerIcon, href: '/banners' },
  { label: 'Slideshows', icon: SlideshowIcon, href: '/slideshows' },
  { label: 'Planos & Preços', icon: PlansIcon, href: '/plans' },
  { label: 'Vídeos Curtos', icon: VideosIcon, href: '/videos' },
  { label: 'Assembleias', icon: AssembleiasIcon, href: '/assembleias' },
  { label: 'Fontes de Notícias', icon: SourcesIcon, href: '/sources' },
  { label: 'Configurações', icon: SettingsIcon, href: '/settings' },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()

  const displayName = user?.firstName
    ? `${user.firstName}${user.lastName ? ' ' + user.lastName : ''}`
    : user?.email?.split('@')[0] ?? 'Admin'

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: WIDTH,
          boxSizing: 'border-box',
          bgcolor: '#0A1929',
          color: 'white',
          borderRight: 'none',
        },
      }}
    >
      {/* Logo */}
      <Box sx={{ px: 3, py: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 32, height: 32, borderRadius: 1,
            bgcolor: '#FB8500',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 16, color: 'white',
          }}
        >
          S
        </Box>
        <Box>
          <Typography fontWeight={700} fontSize={15} color="white" lineHeight={1}>
            Stake Admin
          </Typography>
          <Typography fontSize={11} sx={{ color: 'rgba(255,255,255,0.4)' }}>
            Painel de controlo
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

      {/* Nav */}
      <List sx={{ px: 1.5, pt: 1.5, flexGrow: 1 }}>
        {NAV.map(({ label, icon: Icon, href }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <ListItemButton
              key={href}
              onClick={() => router.push(href)}
              sx={{
                borderRadius: 1.5,
                mb: 0.5,
                px: 1.5,
                py: 1,
                bgcolor: active ? 'rgba(251,133,0,0.15)' : 'transparent',
                color: active ? '#FB8500' : 'rgba(255,255,255,0.65)',
                '&:hover': {
                  bgcolor: active ? 'rgba(251,133,0,0.2)' : 'rgba(255,255,255,0.07)',
                  color: active ? '#FB8500' : 'white',
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                <Icon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary={label}
                primaryTypographyProps={{ fontSize: 13.5, fontWeight: active ? 600 : 400 }}
              />
            </ListItemButton>
          )
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

      {/* User */}
      <Box sx={{ px: 2, py: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Avatar sx={{ width: 32, height: 32, bgcolor: '#FB8500', fontSize: 13, fontWeight: 700 }}>
          {displayName.charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography fontSize={13} fontWeight={600} color="white" noWrap>
            {displayName}
          </Typography>
          <Typography fontSize={11} sx={{ color: 'rgba(255,255,255,0.4)' }} noWrap>
            Administrador
          </Typography>
        </Box>
        <Tooltip title="Sair">
          <ListItemButton
            onClick={handleLogout}
            sx={{ p: 0.75, borderRadius: 1, minWidth: 0, color: 'rgba(255,255,255,0.4)', '&:hover': { color: '#ff4444', bgcolor: 'rgba(255,68,68,0.1)' } }}
          >
            <LogoutIcon fontSize="small" />
          </ListItemButton>
        </Tooltip>
      </Box>
    </Drawer>
  )
}
