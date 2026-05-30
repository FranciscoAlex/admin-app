import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const backendUrl = process.env.BACKEND_URL
  if (!backendUrl) return NextResponse.next()

  const url = new URL(
    request.nextUrl.pathname + request.nextUrl.search,
    backendUrl
  )
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: '/api/:path*',
}
