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
      const rawId = String(row.idNumber || row.ID || row.Id || row["ID Number"] || '').trim();
      const rawRole = String(row.role || row.Role || '').trim().toUpperCase();
      const enrollmentStatus = String(row.enrollmentStatus || row.Status || row["Enrollment Status"] || '').trim();
      if (!rawId || !rawRole) continue;
      const role = rawRole === 'STUDENT' || rawRole === 'TEACHER' ? rawRole : null;
      if (!role) continue;
      await prisma.roster_record.upsert({
        where: { idNumber: rawId },
        update: {
          role: role as any,
          enrollmentStatus,
          firstName: row.firstName || row.FirstName || null,
          lastName: row.lastName || row.LastName || null,
          department: row.department || row.Department || null,
          course: row.course || row.Course || null,
          gradeLevel: row.gradeLevel || row.GradeLevel || null,
          uploadedAt: new Date(),
        },
        create: {
          idNumber: rawId,
          role: role as any,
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

    // Optionally auto-refresh roster match flags for pending users
    const pendingUsers = await prisma.user.findMany({ where: { status: 'PENDING' as any } });
    for (const u of pendingUsers) {
      if (!u.idNumber || !(u.role === 'STUDENT' || u.role === 'TEACHER')) continue;
      const roster = await prisma.roster_record.findUnique({ where: { idNumber: u.idNumber } });
      if (roster && roster.role === u.role) {
        await prisma.user.update({
          where: { id: u.id },
          data: {
            rosterMatched: true,
            rosterEnrollmentStatus: roster.enrollmentStatus,
            rosterLastMatchedAt: new Date(),
          } as any,
        });
      } else {
        await prisma.user.update({
          where: { id: u.id },
          data: {
            rosterMatched: false,
            rosterEnrollmentStatus: null,
            rosterLastMatchedAt: new Date(),
          } as any,
        });
      }
    }

    return new Response(JSON.stringify({ processed: rows.length, upserts }), {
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

