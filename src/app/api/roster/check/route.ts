import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { corsHeaders } from '../../_utils/cors';

export const runtime = 'nodejs';

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const idNumber = searchParams.get('idNumber');
    
    if (!idNumber) {
      return new Response(JSON.stringify({ error: 'idNumber parameter required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }

    const normalizedId = idNumber.toUpperCase().trim();
    const roster = await (prisma as any).roster_record.findUnique({ 
      where: { idNumber: normalizedId } 
    });

    return new Response(JSON.stringify({ 
      found: !!roster,
      enrollmentStatus: roster?.enrollmentStatus || null,
      role: roster?.role || null
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
    });
  } catch (error) {
    console.error('Roster check failed:', error);
    return new Response(JSON.stringify({ error: 'Failed to check roster' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
    });
  }
}
