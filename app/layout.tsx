'use client'
import { AuthProvider } from '@/contexts/AuthContext'
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material'
import { useMemo } from 'react'

function Providers({ children }: { children: React.ReactNode }) {
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: 'light',
          primary: { main: '#0A2463' },
          secondary: { main: '#FB8500' },
          background: { default: '#F5F7FA', paper: '#ffffff' },
        },
        typography: {
          fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
          button: { textTransform: 'none' },
        },
        shape: { borderRadius: 8 },
      }),
    []
  )

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  )
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt">
      <head>
        <title>Stake Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
