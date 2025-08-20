import type { NextRequest } from 'next/server'

export const allowedOrigins = [
  'http://localhost:8081',
  'http://localhost:8082',
  'http://localhost:19006',
  'https://kcmi-library-system.vercel.app',
]

export function corsHeaders(req: NextRequest): HeadersInit {
  const origin = req.headers.get('origin') ?? ''
  const allowOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0]
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Credentials': 'true',
    'Vary': 'Origin',
  }
}

export function withCors(req: NextRequest, init: ResponseInit = {}) {
  const headers = { ...(init.headers || {}), ...corsHeaders(req) }
  return (body: BodyInit | null, status = 200) =>
    new Response(body, { ...init, status, headers })
}


