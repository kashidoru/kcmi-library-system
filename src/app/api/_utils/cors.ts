import type { NextRequest } from 'next/server'

export const allowedOrigins = [
  'http://localhost:8081',
  'http://localhost:8082',
  'http://localhost:19006',
  'http://localhost:3000',
  'https://kcmi-library-system.vercel.app',
]

export function corsHeaders(req: NextRequest): HeadersInit {
  const origin = req.headers.get('origin') ?? ''
  // Allow our Vercel production and preview URLs:
  // - https://kcmi-library-system.vercel.app
  // - https://kcmi-library-system-<preview>*.vercel.app
  // - https://kcmi-library-system-<preview>*-projects.vercel.app
  const isOurVercel = /^https:\/\/kcmi-library-system[\w-]*\.vercel\.app$/i.test(origin)
    || /^https:\/\/kcmi-library-system[\w-]*-projects\.vercel\.app$/i.test(origin)
  const allowOrigin = (allowedOrigins.includes(origin) || isOurVercel) ? origin : allowedOrigins[0]
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
    'Access-Control-Allow-Credentials': 'true',
    'Vary': 'Origin',
  }
}

export function withCors(req: NextRequest, init: ResponseInit = {}) {
  const headers = { ...(init.headers || {}), ...corsHeaders(req) }
  return (body: BodyInit | null, status = 200) =>
    new Response(body, { ...init, status, headers })
}


