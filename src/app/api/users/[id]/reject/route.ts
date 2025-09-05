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
    
    // Get rejection reason from request body
    const body = await request.json().catch(() => ({}));
    const { rejectionReason } = body;
    
    // First check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
    });
    
    if (!existingUser) {
      console.error('User not found:', params.id);
      return new Response(JSON.stringify({ error: 'User not found' }), { 
        status: 404, 
        headers: { 
          'Content-Type': 'application/json', 
          ...(corsHeaders(request) as Record<string, string>) 
        } 
      });
    }
    
    console.log('User found, current status:', existingUser.status);
    
    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        status: 'INACTIVE',
        rejectionReason: rejectionReason || 'No reason provided',
        rejectionDate: new Date().toISOString(),
      },
    })
    
    // Send rejection email notification
    try {
      const { sendUserApprovalEmail } = await import('@/lib/email-service');
      await sendUserApprovalEmail(
        user.email,
        user.firstName,
        user.lastName,
        'account',
        'rejected',
        rejectionReason || 'No reason provided'
      );
      console.log(`Rejection email sent successfully to ${user.email}`);
    } catch (emailError) {
      console.error('Failed to send rejection email:', emailError);
      // Don't fail the rejection if email fails
    }
    
    console.log('User rejected successfully:', user.id, 'new status:', user.status);
    return new Response(JSON.stringify(user), { 
      status: 200, 
      headers: { 
        'Content-Type': 'application/json', 
        ...(corsHeaders(request) as Record<string, string>) 
      } 
    })
  } catch (error) {
    console.error('Failed to reject user:', error);
    return new Response(JSON.stringify({ 
      error: `Failed to reject user: ${error instanceof Error ? error.message : 'Unknown error'}` 
    }), { 
      status: 500, 
      headers: { 
        'Content-Type': 'application/json', 
        ...(corsHeaders(request) as Record<string, string>) 
      } 
    })
  }
}
