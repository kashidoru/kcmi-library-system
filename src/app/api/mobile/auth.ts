import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

export interface AuthResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    role: string;
    firstName: string;
    lastName: string;
  };
  error?: string;
}

export async function verifyAuth(request: NextRequest): Promise<AuthResult> {
  try {
    // Get authorization header
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { 
        success: false, 
        error: 'Authorization token is required' 
      };
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    try {
      // Decode the token (in production, verify JWT signature)
      const tokenPayload = JSON.parse(Buffer.from(token, 'base64').toString('utf8'));
      
      if (!tokenPayload.id) {
        return { 
          success: false, 
          error: 'Invalid token format' 
        };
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
          status: true
        }
      });

      if (!user) {
        return { 
          success: false, 
          error: 'User not found' 
        };
      }

      if (user.status !== 'ACTIVE') {
        return { 
          success: false, 
          error: 'User account is not active' 
        };
      }

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName
        }
      };

    } catch (tokenError) {
      console.error('Token decode error:', tokenError);
      return { 
        success: false, 
        error: 'Invalid token' 
      };
    }

  } catch (error) {
    console.error('Auth verification error:', error);
    return { 
      success: false, 
      error: 'Internal server error' 
    };
  }
}
