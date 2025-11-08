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

    // Helper function to normalize headers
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

    // Process roster rows in parallel batches for better performance
    const ROSTER_BATCH_SIZE = 50;
    let upserts = 0;
    const rosterUpserts: Promise<any>[] = [];
    
    for (const row of rows) {
      const rawId = pick(row, ['idNumber','ID','Id','ID Number']).trim();
      const normalizedId = rawId.toUpperCase();
      const rawRole = pick(row, ['role','Role']).trim().toUpperCase();
      const enrollmentStatus = pick(row, ['enrollmentStatus','EnrollmentStatus','Enrollment Status','Status']).trim();
      if (!rawId || !rawRole) continue;
      const role = rawRole === 'STUDENT' || rawRole === 'TEACHER' ? rawRole : null;
      
      rosterUpserts.push(
        prisma.roster_record.upsert({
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
        })
      );
      upserts++;
      
      // Execute in batches to avoid overwhelming the database
      if (rosterUpserts.length >= ROSTER_BATCH_SIZE) {
        await Promise.all(rosterUpserts);
        rosterUpserts.length = 0; // Clear array
      }
    }
    
    // Execute remaining upserts
    if (rosterUpserts.length > 0) {
      await Promise.all(rosterUpserts);
    }

    // Auto-refresh roster match flags for ALL users (not just pending)
    // Optimized to use batch operations to avoid timeout
    console.log('Starting roster matching process...');
    
    // Step 1: Fetch all roster records at once and create a lookup map
    const allRosterRecords = await prisma.roster_record.findMany();
    const rosterMap = new Map<string, typeof allRosterRecords[0]>();
    
    // Create map with both idNumber as key (normalized to uppercase)
    for (const roster of allRosterRecords) {
      const key = roster.idNumber.toUpperCase();
      rosterMap.set(key, roster);
    }
    
    console.log(`Loaded ${allRosterRecords.length} roster records into memory`);
    
    // Step 2: Fetch all users in batches to avoid memory issues
    const BATCH_SIZE = 500;
    let matchedCount = 0;
    let unmatchedCount = 0;
    let offset = 0;
    let hasMore = true;
    
    while (hasMore) {
      const usersBatch = await prisma.user.findMany({
        where: {
          role: { in: ['STUDENT', 'TEACHER'] }
        },
        take: BATCH_SIZE,
        skip: offset,
        select: {
          id: true,
          idNumber: true,
          role: true
        }
      });
      
      if (usersBatch.length === 0) {
        hasMore = false;
        break;
      }
      
      // Step 3: Process batch - collect updates
      const matchedUserIds: string[] = [];
      const matchedUserData: Map<string, { enrollmentStatus: string | null }> = new Map();
      const unmatchedUserIds: string[] = [];
      
      for (const u of usersBatch) {
        const candidateIdNumber = (u.idNumber || '').toString().trim().toUpperCase();
        const candidateId = (u.id || '').toString().trim().toUpperCase();
        
        // Check both idNumber and id fields against roster map
        let roster = null;
        if (candidateIdNumber && rosterMap.has(candidateIdNumber)) {
          roster = rosterMap.get(candidateIdNumber)!;
        } else if (candidateId && rosterMap.has(candidateId)) {
          roster = rosterMap.get(candidateId)!;
        }
        
        if (roster && roster.role === u.role) {
          matchedUserIds.push(u.id);
          matchedUserData.set(u.id, { enrollmentStatus: roster.enrollmentStatus });
          matchedCount++;
        } else {
          unmatchedUserIds.push(u.id);
          unmatchedCount++;
        }
      }
      
      // Step 4: Batch update matched users
      if (matchedUserIds.length > 0) {
        // Use Promise.all for parallel updates in smaller chunks to avoid overwhelming the database
        const UPDATE_CHUNK_SIZE = 100;
        for (let i = 0; i < matchedUserIds.length; i += UPDATE_CHUNK_SIZE) {
          const chunk = matchedUserIds.slice(i, i + UPDATE_CHUNK_SIZE);
          await Promise.all(
            chunk.map(userId => {
              const data = matchedUserData.get(userId);
              return prisma.user.update({
                where: { id: userId },
                data: {
                  rosterMatched: true,
                  rosterEnrollmentStatus: data?.enrollmentStatus || null,
                  rosterLastMatchedAt: new Date(),
                } as any,
              });
            })
          );
        }
      }
      
      // Step 5: Batch update unmatched users using updateMany (more efficient)
      if (unmatchedUserIds.length > 0) {
        // Use updateMany for unmatched users since they all get the same values
        await prisma.user.updateMany({
          where: {
            id: { in: unmatchedUserIds }
          },
          data: {
            rosterMatched: false,
            rosterEnrollmentStatus: null,
            rosterLastMatchedAt: new Date(),
          } as any,
        });
      }
      
      offset += BATCH_SIZE;
      hasMore = usersBatch.length === BATCH_SIZE;
      
      console.log(`Processed batch: ${usersBatch.length} users (${matchedUserIds.length} matched, ${unmatchedUserIds.length} unmatched)`);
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

