import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corsHeaders } from '../../../_utils/cors'
import { sendUserApprovalEmail } from '@/lib/email-service'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // First get the user to get their email
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
    });

    if (!existingUser) {
      return new Response(JSON.stringify({ error: 'User not found' }), { 
        status: 404, 
        headers: { 
          'Content-Type': 'application/json', 
          ...(corsHeaders(request) as Record<string, string>) 
        } 
      })
    }

    // Update user status; if roster matched and enrolled, approve, otherwise still allow manual approve
    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        status: 'ACTIVE',
      },
    })

    // Send approval email via shared email service
    try {
      const sent = await sendUserApprovalEmail(
        user.email,
        user.firstName,
        user.lastName,
        'account',
        'approved'
      )
      if (!sent) {
        console.error('Account approval email not sent (email-service returned false)')
      }
    } catch (emailError) {
      console.error('Failed to send approval email:', emailError)
      // Do not fail the approval if email fails
    }

    return new Response(JSON.stringify(user), { 
      status: 200, 
      headers: { 
        'Content-Type': 'application/json', 
        ...(corsHeaders(request) as Record<string, string>) 
      } 
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to approve user' }), { 
      status: 500, 
      headers: { 
        'Content-Type': 'application/json', 
        ...(corsHeaders(request) as Record<string, string>) 
      } 
    })
  }
}
