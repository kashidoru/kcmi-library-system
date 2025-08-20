import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corsHeaders } from '@/app/api/_utils/cors'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        status: 'ACTIVE',
      },
    })
    return new Response(JSON.stringify(user), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to approve user' }), { status: 500, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await prisma.user.update({
      where: { id: params.id },
      data: { status: 'ACTIVE' },
    })
    return new Response(JSON.stringify(user), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to approve user' }), { status: 500, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })
  }
}
