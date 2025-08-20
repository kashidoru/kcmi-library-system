import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "../../_utils/cors";

export const runtime = 'nodejs';

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

function json(request: NextRequest, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
  });
}

export async function GET(request: NextRequest) {
  try {
    // Get authorization header
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return json(request, { 
        success: false, 
        error: { code: 'MISSING_TOKEN', message: 'Authorization token is required' } 
      }, 401);
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    try {
      // Decode the token (in production, verify JWT signature)
      const tokenPayload = JSON.parse(Buffer.from(token, 'base64').toString('utf8'));
      
      if (!tokenPayload.id) {
        return json(request, { 
          success: false, 
          error: { code: 'INVALID_TOKEN', message: 'Invalid token format' } 
        }, 401);
      }

      // Find user in database
      const user = await prisma.user.findUnique({
        where: { id: tokenPayload.id },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          status: true,
          lastLogin: true
        }
      });

      if (!user) {
        return json(request, { 
          success: false, 
          error: { code: 'USER_NOT_FOUND', message: 'User not found' } 
        }, 404);
      }

      if (user.status !== 'ACTIVE') {
        return json(request, { 
          success: false, 
          error: { code: 'USER_INACTIVE', message: 'User account is not active' } 
        }, 403);
      }

      return json(request, {
        success: true,
        data: {
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: `${user.firstName} ${user.lastName}`,
          status: user.status,
          lastLogin: user.lastLogin,
          maxBorrows: 3, // Default value since field doesn't exist in schema
          currentBorrows: 0 // Default value since field doesn't exist in schema
        }
      });

    } catch (tokenError) {
      console.error('Token decode error:', tokenError);
      return json(request, { 
        success: false, 
        error: { code: 'INVALID_TOKEN', message: 'Invalid token' } 
      }, 401);
    }

  } catch (error) {
    console.error("Auth/me error:", error);
    return json(request, { 
      success: false, 
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } 
    }, 500);
  }
}
