import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { corsHeaders } from '../_utils/cors';
import * as XLSX from 'xlsx';

export const runtime = 'nodejs';

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return new Response(JSON.stringify({ error: 'Expected multipart/form-data with file' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return new Response(JSON.stringify({ error: 'Missing file field' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

    let upserts = 0;
    for (const row of rows) {
      // Normalize headers (case-insensitive, common aliases)
      const pick = (obj: any, keys: string[]): string => {
        for (const k of keys) {
          if (obj[k] !== undefined && obj[k] !== null) return String(obj[k]);
        }
        // try case-insensitive
        const lower = Object.fromEntries(Object.keys(obj).map(k => [k.toLowerCase(), obj[k]]));
        for (const k of keys) {
          const v = lower[k.toLowerCase()];
          if (v !== undefined && v !== null) return String(v);
        }
        return '';
      };

      const rawId = pick(row, ['idNumber','ID','Id','ID Number']).trim();
      const normalizedId = rawId.toUpperCase();
      const rawRole = pick(row, ['role','Role']).trim().toUpperCase();
      const enrollmentStatus = pick(row, ['enrollmentStatus','EnrollmentStatus','Enrollment Status','Status']).trim();
      if (!rawId || !rawRole) continue;
      const role = rawRole === 'STUDENT' || rawRole === 'TEACHER' ? rawRole : null;
      await prisma.roster_record.upsert({
        where: { idNumber: normalizedId },
        update: {
          role: (role || 'STUDENT') as any,
          enrollmentStatus,
          firstName: row.firstName || row.FirstName || null,
          lastName: row.lastName || row.LastName || null,
          department: row.department || row.Department || null,
          course: row.course || row.Course || null,
          gradeLevel: row.gradeLevel || row.GradeLevel || null,
          uploadedAt: new Date(),
        },
        create: {
          idNumber: normalizedId,
          role: (role || 'STUDENT') as any,
          enrollmentStatus,
          firstName: row.firstName || row.FirstName || null,
          lastName: row.lastName || row.LastName || null,
          department: row.department || row.Department || null,
          course: row.course || row.Course || null,
          gradeLevel: row.gradeLevel || row.GradeLevel || null,
        },
      });
      upserts++;
    }

    // Auto-refresh roster match flags for ALL users (not just pending)
    // This ensures that when roster is uploaded, all existing users are re-checked
    const allUsers = await prisma.user.findMany({
      where: {
        role: { in: ['STUDENT', 'TEACHER'] }
      }
    });
    
    let matchedCount = 0;
    let unmatchedCount = 0;
    
    for (const u of allUsers) {
      // Try multiple ID fields: idNumber, id, and check if id starts with S/T followed by numbers
      const candidateIdNumber = (u.idNumber || '').toString().trim().toUpperCase();
      const candidateId = (u.id || '').toString().trim().toUpperCase();
      
      // Check both idNumber and id fields against roster
      let roster = null;
      if (candidateIdNumber) {
        roster = await prisma.roster_record.findUnique({ where: { idNumber: candidateIdNumber } });
      }
      if (!roster && candidateId) {
        roster = await prisma.roster_record.findUnique({ where: { idNumber: candidateId } });
      }
      
      if (roster && roster.role === u.role) {
        // Match found - update user
        await prisma.user.update({
          where: { id: u.id },
          data: {
            rosterMatched: true,
            rosterEnrollmentStatus: roster.enrollmentStatus,
            rosterLastMatchedAt: new Date(),
          } as any,
        });
        matchedCount++;
      } else {
        // No match found - mark as not matched
        await prisma.user.update({
          where: { id: u.id },
          data: {
            rosterMatched: false,
            rosterEnrollmentStatus: null,
            rosterLastMatchedAt: new Date(),
          } as any,
        });
        unmatchedCount++;
      }
    }
    
    console.log(`Roster matching complete: ${matchedCount} matched, ${unmatchedCount} unmatched`);

    return new Response(JSON.stringify({ 
      processed: rows.length, 
      upserts,
      matched: matchedCount,
      unmatched: unmatchedCount
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
    });
  } catch (error) {
    console.error('Roster upload failed:', error);
    return new Response(JSON.stringify({ error: 'Failed to process roster file' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
    });
  }
}

