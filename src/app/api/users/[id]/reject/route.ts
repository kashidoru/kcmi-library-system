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
    console.log('Rejecting user:', params.id);
    
    // First check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
    });
    
    if (!existingUser) {
      console.error('User not found:', params.id);
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    console.log('User found, current status:', existingUser.status);
    
    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        status: 'INACTIVE',
        // Temporarily comment out these fields to test if they're causing the issue
        // deactivationReason: 'Registration rejected',
        // deactivationDate: new Date(),
      },
    })
    
    console.log('User rejected successfully:', user.id, 'new status:', user.status);
    return new Response(JSON.stringify(user), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })
  } catch (error) {
    console.error('Failed to reject user:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : 'No stack trace',
      name: error instanceof Error ? error.name : 'Unknown error type'
    });
    return new Response(JSON.stringify({ 
      error: `Failed to reject user: ${error instanceof Error ? error.message : 'Unknown error'}` 
    }), { status: 500, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await prisma.user.update({
      where: { id: params.id },
      data: { status: 'INACTIVE' },
    })
    return new Response(JSON.stringify(user), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to reject user' }), { status: 500, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })
  }
}
