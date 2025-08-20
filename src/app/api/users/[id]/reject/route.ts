import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corsHeaders } from '../../../_utils/cors'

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
      },
    })
    
    console.log('User rejected successfully:', user.id, 'new status:', user.status);
    return NextResponse.json(user)
  } catch (error) {
    console.error('Failed to reject user:', error);
    return NextResponse.json({ 
      error: `Failed to reject user: ${error instanceof Error ? error.message : 'Unknown error'}` 
    }, { status: 500 })
  }
}
