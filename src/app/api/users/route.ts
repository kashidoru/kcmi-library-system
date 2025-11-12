import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import { corsHeaders } from "../_utils/cors";
import { NotificationService } from "@/lib/notification-service";
import { isEmailVerified, markEmailAsUsed } from "../otp/verify/route";

export const runtime = 'nodejs';

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

export async function GET(request: NextRequest) {
  try {
    console.log("Users API: Starting request...");
    console.log("Users API: Testing database connection...");
    const userCount = await prisma.user.count();
    console.log("Users API: User count:", userCount);

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const status = searchParams.get("status");

    console.log("Users API: Search params:", { type, status });

    let whereClause: any = {};

    if (type && type !== "all") {
      whereClause.role = type.toUpperCase();
    }

    if (status) {
      whereClause.status = status.toUpperCase();
    }

    console.log("Users API: Where clause:", whereClause);

    const users = (await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        firstName: true,
        middleInitial: true,
        lastName: true,
        email: true,
        role: true,
        status: true,
        dateCreated: true,
        lastLogin: true,
        academicLevelType: true,
        gradeLevel: true,
        course: true,
        department: true,
        librarianRole: true,
        studentPhoto: true,
        idPhoto: true,
        // Roster matching fields
        idNumber: true,
        rosterMatched: true,
        rosterEnrollmentStatus: true,
        rosterLastMatchedAt: true,
        // Photo approval fields
        studentPhotoApproved: true,
        idPhotoApproved: true,
        studentPhotoRejected: true,
        idPhotoRejected: true,
        studentPhotoRejectionReason: true,
        idPhotoRejectionReason: true,
        studentPhotoApprovedBy: true,
        idPhotoApprovedBy: true,
        studentPhotoApprovedAt: true,
        idPhotoApprovedAt: true,
        deactivationReason: true,
        deactivationDate: true,
        _count: {
          select: {
            borrowtransaction: {
              where: {
                returnDate: null // Count only transactions that haven't been returned
              }
            }
          }
        },
        borrowtransaction: {
          where: {
            returnDate: null // Get only transactions that haven't been returned
          },
          select: {
            dueDate: true,
            status: true
          }
        },
        fine: {
          where: {
            status: 'UNPAID'
          },
          select: {
            amount: true
          }
        }
      } as any,
      orderBy: {
        dateCreated: "desc",
      },
    })) as any[];

    // Transform the data to include borrowing and fine information
    const transformedUsers = (users as any[]).map((user: any) => {
      const currentBorrows = user._count.borrowtransaction;
      const totalFines = (user.fine as any[]).reduce((sum: number, fine: any) => sum + (fine?.amount || 0), 0);
      const hasFines = totalFines > 0;
      
      // Check for overdue books (only for transactions that haven't been returned)
      const hasOverdue = (user.borrowtransaction as any[]).some((txn: { dueDate: Date }) => {
        const dueDate = new Date(txn.dueDate);
        return dueDate < new Date();
      });

      return {
        id: user.id,
        firstName: user.firstName,
        middleInitial: user.middleInitial,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        status: user.status,
        dateCreated: user.dateCreated,
        lastLogin: user.lastLogin,
        academicLevelType: user.academicLevelType,
        gradeLevel: user.gradeLevel,
        course: user.course,
        department: user.department,
        librarianRole: user.librarianRole,
        idNumber: (user as any).idNumber,
        rosterMatched: (user as any).rosterMatched,
        rosterEnrollmentStatus: (user as any).rosterEnrollmentStatus,
        rosterLastMatchedAt: (user as any).rosterLastMatchedAt,
        studentPhoto: user.studentPhoto,
        idPhoto: user.idPhoto,
        deactivationReason: user.deactivationReason,
        deactivationDate: user.deactivationDate,
        currentBorrows,
        maxBorrows: user.role === 'STUDENT' ? 3 : user.role === 'TEACHER' ? 10 : 20,
        hasOverdue,
        hasFines,
        fineAmount: totalFines
      };
    });

    console.log("Users API: Found users:", transformedUsers.length);
    console.log(
      "Users API: Sample user:",
      transformedUsers[0]
        ? {
            id: transformedUsers[0].id,
            firstName: transformedUsers[0].firstName,
            lastName: transformedUsers[0].lastName,
            email: transformedUsers[0].email,
            role: transformedUsers[0].role,
            status: transformedUsers[0].status,
            currentBorrows: transformedUsers[0].currentBorrows,
            hasOverdue: transformedUsers[0].hasOverdue,
            hasFines: transformedUsers[0].hasFines,
          }
        : "No users found"
    );

    return new Response(JSON.stringify(transformedUsers), {
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      status: 200,
    });
  } catch (error) {
    console.error("Users API: Error details:", error);
    console.error(
      "Users API: Error stack:",
      error instanceof Error ? error.stack : "No stack trace"
    );
    return new Response(JSON.stringify({
      error: "Failed to fetch users",
      details: error instanceof Error ? error.message : "Unknown error",
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';

    let firstName: string | null = null;
    let middleInitial: string | null = null;
    let lastName: string | null = null;
    let email: string | null = null;
    let password: string | null = null;
    let role: string | null = null;
    let status: string | null = null;
    let academicLevelType: string | null = null;
    let gradeLevel: string | null = null;
    let course: string | null = null;
    let department: string | null = null;
    let librarianRole: string | null = null;
    let studentPhotoFile: File | null = null;
    let idPhotoFile: File | null = null;
    let studentPhotoBase64: string | null = null;
    let idPhotoBase64: string | null = null;
    let studentPhotoDirect: string | null = null; // cloudinary url or public_id
    let idPhotoDirect: string | null = null; // cloudinary url or public_id
    let idNumber: string | null = null;
    let rosterStatus: string | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      firstName = (formData.get('firstName') as string) || null;
      middleInitial = (formData.get('middleInitial') as string) || null;
      lastName = (formData.get('lastName') as string) || null;
      email = (formData.get('email') as string) || null;
      password = (formData.get('password') as string) || null;
      role = (formData.get('role') as string) || null;
      status = (formData.get('status') as string) || null;
      academicLevelType = (formData.get('academicLevelType') as string) || null;
      gradeLevel = (formData.get('gradeLevel') as string) || null;
      course = (formData.get('course') as string) || null;
      department = (formData.get('department') as string) || null;
      librarianRole = (formData.get('librarianRole') as string) || null;
      idNumber = (formData.get('idNumber') as string) || null;
      rosterStatus = (formData.get('rosterStatus') as string) || null;
      
      // Accept either profilePhoto or studentPhoto for the student profile image
      const maybeProfilePhoto = formData.get('profilePhoto');
      const maybeStudentPhoto = formData.get('studentPhoto');
      studentPhotoFile = (maybeProfilePhoto as File) || (maybeStudentPhoto as File) || null;
      idPhotoFile = (formData.get('idPhoto') as File) || null;
    } else {
      // Assume JSON
      const json = await request.json();
      firstName = json.firstName ?? null;
      middleInitial = json.middleInitial ?? null;
      lastName = json.lastName ?? null;
      email = json.email ?? null;
      password = json.password ?? null;
      role = json.role ?? null;
      status = json.status ?? null;
      academicLevelType = json.academicLevelType ?? null;
      gradeLevel = json.gradeLevel ?? null;
      course = json.course ?? null;
      department = json.department ?? null;
      librarianRole = json.librarianRole ?? null;
      idNumber = json.idNumber ?? null;
      // Accept base64 strings (with or without data URI prefix)
      // Also accept direct Cloudinary URL or public_id for both photos
      const sp = json.studentPhoto ?? json.profilePhoto ?? null;
      const ip = json.idPhoto ?? null;
      function looksLikeBase64Image(value: string): boolean {
        if (!value) return false;
        if (value.startsWith('data:image/')) return true;
        // naive base64 check (lots of A-Z a-z 0-9 + / and ends with =)
        return /^[A-Za-z0-9+/=\n\r]+$/.test(value) && value.length > 100;
      }
      if (typeof sp === 'string') {
        if (looksLikeBase64Image(sp)) studentPhotoBase64 = sp; else studentPhotoDirect = sp;
      }
      if (typeof ip === 'string') {
        if (looksLikeBase64Image(ip)) idPhotoBase64 = ip; else idPhotoDirect = ip;
      }
    }

    // Validate required fields
    if (!firstName || !lastName || !email || !role) {
      return new Response(JSON.stringify({ error: "Missing required fields: firstName, lastName, email, role" }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }

    // Gmail-aware email validation (prevent obvious fake gmail typos)
    function validateEmailStrict(value: string): { valid: boolean; reason?: string } {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) return { valid: false, reason: 'Invalid email format' };
      const [, domain] = value.split('@');
      const lowerDomain = (domain || '').toLowerCase();
      const isGmail = lowerDomain === 'gmail.com' || lowerDomain === 'googlemail.com';
      const looksLikeMisspelledGmail = /g.?m.?a.?i.?l\./i.test(lowerDomain) && !isGmail;
      if (looksLikeMisspelledGmail) return { valid: false, reason: 'Please use a valid Gmail domain (gmail.com)' };
      // Allow other domains; for real gmail addresses we already accept gmail.com/googlemail.com
      return { valid: true };
    }

    const emailCheck = validateEmailStrict(email);
    if (!emailCheck.valid) {
      return new Response(JSON.stringify({ error: emailCheck.reason || 'Invalid email' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }

    // Check if email is verified via OTP (required for new registrations)
    // Skip OTP check if user already exists (admin updating existing user)
    const existingUserCheck = await prisma.user.findUnique({ where: { email } });
    if (!existingUserCheck) {
      // New user registration - require OTP verification
      if (!(await isEmailVerified(email))) {
        return new Response(JSON.stringify({ 
          error: "Email not verified. Please verify your email with OTP before registering.",
          requiresOtpVerification: true
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
        });
      }
    }

    // Enhanced Gmail validation using the same logic as email probe API
    async function validateGmailStrict(toEmail: string): Promise<{ valid: boolean; error?: string }> {
      try {
        const [, domain] = toEmail.split('@');
        const lowerDomain = (domain || '').toLowerCase();
        
        // Only validate Gmail addresses
        if (!(lowerDomain === 'gmail.com' || lowerDomain === 'googlemail.com')) {
          return { valid: true }; // Skip non-Gmail addresses
        }
        
        // Check for Gmail typos
        const gmailTypos = ['gmaiI.com', 'gma1l.com', 'gmial.com', 'gamil.com', 'gmal.com', 'gmai.com', 'gmaill.com'];
        if (gmailTypos.some(typo => lowerDomain.includes(typo))) {
          return { valid: false, error: 'Possible Gmail typo detected' };
        }
        
        const [localPart] = toEmail.split('@');
        
        // Only check for obviously fake patterns (very strict)
        const obviouslyFakePatterns = [
          /^[0-9]{10,}$/,  // Only numbers (10+ digits)
          /^[a-z]{1,2}[0-9]{10,}$/,  // Very short letters + very long numbers
        ];
        
        if (obviouslyFakePatterns.some(pattern => pattern.test(localPart))) {
          return { valid: false, error: 'This appears to be a fake Gmail address' };
        }
        
        // Only check for obviously fake keywords (very strict)
        const obviouslyFakeKeywords = [
          'fake', 'dummy', 'temp', 'temporary', 'sample', 'example',
          'asdf', 'qwerty', 'random', 'generated'
        ];
        
        if (obviouslyFakeKeywords.some(keyword => localPart.toLowerCase().includes(keyword))) {
          return { valid: false, error: 'This appears to be a fake Gmail address' };
        }
        
        // Length validation
        if (localPart.length < 3 || localPart.length > 30) {
          return { valid: false, error: 'Invalid Gmail username length' };
        }
        
        // Try to send verification email
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: 'renzmariscal031417@gmail.com',
            pass: 'tptv psmb jaky valk',
          },
          tls: { rejectUnauthorized: false },
        });
        
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000); // 15 second timeout
        
        await transporter.sendMail({
          from: 'KCMI Library <renzmariscal031417@gmail.com>',
          to: toEmail,
          subject: 'Email Verification Test - DO NOT REPLY',
          text: 'This is a verification test. If you receive this, your email is valid.',
          html: '<p>This is a verification test. If you receive this, your email is valid.</p>',
          envelope: {
            from: 'renzmariscal031417@gmail.com',
            to: toEmail
          },
          headers: {
            'X-Mailer': 'KCMI-Library-Verification',
            'X-Priority': '1',
            'Return-Path': 'renzmariscal031417@gmail.com'
          }
        });
        
        clearTimeout(timeout);
        return { valid: true };
        
      } catch (e: any) {
        console.error('Gmail validation failed for:', toEmail, e.message);
        
        // Check for specific error codes that indicate invalid email
        if (e.responseCode === 550 || 
            e.responseCode === 551 || 
            e.responseCode === 553 ||
            e.responseCode === 554 ||
            e.message?.includes('User unknown') ||
            e.message?.includes('Invalid recipient') ||
            e.message?.includes('Recipient address rejected') ||
            e.message?.includes('No such user') ||
            e.message?.includes('Mailbox unavailable') ||
            e.message?.includes('User not found') ||
            e.message?.includes('Address not found') ||
            e.message?.includes('Invalid address') ||
            e.message?.includes('User does not exist')) {
          return { valid: false, error: 'Gmail address does not exist' };
        }
        
        // For timeout or other errors, be more lenient
        if (e.name === 'AbortError' || e.message?.includes('timeout')) {
          return { valid: true }; // Allow if timeout (server might be slow)
        }
        
        // For other errors, be conservative and allow
        console.warn('Gmail verification error (allowing):', e.message);
        return { valid: true };
      }
    }

    const gmailValidation = await validateGmailStrict(email);
    if (!gmailValidation.valid) {
      return new Response(JSON.stringify({ 
        error: gmailValidation.error || 'Gmail address validation failed',
        message: 'This Gmail address cannot be verified. Please use a real Gmail account.'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }

    // Check if user already exists (already checked above, but keep for clarity)
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return new Response(JSON.stringify({ error: "User with this email already exists" }), {
        status: 409,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }

    // Mark email as used after successful user creation
    // This prevents reuse of the same OTP verification
    await markEmailAsUsed(email);

    // Determine user ID: For STUDENT/TEACHER require provided idNumber and use it as primary id.
    // For LIBRARIAN/ADMIN fallback to generated id.
    const roleUpper = String(role).toUpperCase();
    const requestedStatusUpper = status ? String(status).toUpperCase() : null;
    const trimmedIdNumber = (idNumber || '').toString().trim();
    
    let newUserId: string;
    if (roleUpper === 'STUDENT' || roleUpper === 'TEACHER') {
      if (!trimmedIdNumber) {
        return new Response(JSON.stringify({ error: "idNumber is required for students and teachers" }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
        });
      }
      // Ensure the id is unique (primary key)
      const existingById = await prisma.user.findUnique({ where: { id: trimmedIdNumber } });
      if (existingById) {
        return new Response(JSON.stringify({ error: "A user with this ID already exists" }), {
          status: 409,
          headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
        });
      }
      newUserId = trimmedIdNumber;
    } else {
      newUserId = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }

    // Create user with basic info first
    const passwordHash = password ? await bcrypt.hash(password, 10) : null;

    // Detect if request is from mobile app
    const ua = request.headers.get('user-agent') || '';
    const clientHint = (request.headers.get('x-client-type') || '').toLowerCase();
    const isMobileClient = clientHint === 'mobile' || /okhttp|reactnative|cordova|capacitor|expo|cfnetwork|iphone|android/i.test(ua);
    
    // Determine effective status:
    // - Mobile clients: PENDING
    // - Web admin + not found in roster: PENDING  
    // - Web admin + found in roster: ACTIVE
    // - Librarians: ACTIVE (unless specified otherwise)
    let effectiveStatus = 'ACTIVE';
    if (isMobileClient) {
      effectiveStatus = 'PENDING';
    } else if (roleUpper === 'LIBRARIAN') {
      effectiveStatus = requestedStatusUpper || 'ACTIVE';
    }
    
    // Adjust effective status for students/teachers based on roster status
    if ((roleUpper === 'STUDENT' || roleUpper === 'TEACHER') && rosterStatus === 'Not Found in Roster') {
      effectiveStatus = 'PENDING';
    }

    let user = await prisma.user.create({
      data: {
        id: newUserId,
        firstName: firstName!,
        middleInitial: middleInitial || undefined,
        lastName: lastName!,
        email: email!,
        role: roleUpper as any,
        status: effectiveStatus as any,
        academicLevelType: academicLevelType || undefined,
        gradeLevel: gradeLevel || undefined,
        course: course || undefined,
        department: department || undefined,
        librarianRole: librarianRole || undefined,
        // Mirror provided idNumber; for students/teachers this equals primary id
        idNumber: trimmedIdNumber || undefined,
        studentPhoto: null,
        idPhoto: null,
        dateCreated: new Date(),
        passwordHash: passwordHash || undefined,
      } as any,
    });

    // Attempt roster match if idNumber present and role is student/teacher
    try {
      const roleUpperForMatch = roleUpper as any;
      if (idNumber && (roleUpperForMatch === 'STUDENT' || roleUpperForMatch === 'TEACHER')) {
        const roster = await (prisma as any).roster_record.findUnique({ where: { idNumber } });
        if (roster && roster.role === roleUpperForMatch) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              rosterMatched: true,
              rosterEnrollmentStatus: roster.enrollmentStatus,
              rosterLastMatchedAt: new Date(),
            } as any,
          });
        } else {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              rosterMatched: false,
              rosterEnrollmentStatus: null,
              rosterLastMatchedAt: new Date(),
            } as any,
          });
        }
      }
    } catch (e) {
      console.error('Roster match attempt failed:', e);
    }

    // If photos provided, either set direct Cloudinary URL/public_id or upload base64/file via internal route and update user
    const uploads: Array<Promise<void>> = [];
    async function uploadAndPatch(file: File, type: 'studentPhoto' | 'idPhoto') {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', type);
      fd.append('userId', user.id);
      const res = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/upload`, {
        method: 'POST',
        body: fd,
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      const { url } = await res.json();
      user = await prisma.user.update({
        where: { id: user.id },
        data: type === 'studentPhoto' ? { studentPhoto: url } : { idPhoto: url },
      });
    }

    function parseBase64ToBlob(base64OrDataUri: string): { blob: Blob; mime: string; } {
      let base64 = base64OrDataUri;
      let mime = 'image/jpeg';
      const match = /^data:(.*?);base64,(.*)$/.exec(base64OrDataUri);
      if (match) {
        mime = match[1] || mime;
        base64 = match[2];
      }
      const buffer = Buffer.from(base64, 'base64');
      const blob = new Blob([buffer], { type: mime });
      return { blob, mime };
    }

    if (studentPhotoDirect) {
      try {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { studentPhoto: studentPhotoDirect }
        });
      } catch (e) {
        console.error('Failed to set direct studentPhoto:', e);
      }
    } else if (studentPhotoFile instanceof File) {
      uploads.push(uploadAndPatch(studentPhotoFile, 'studentPhoto'));
    }
    if (idPhotoDirect) {
      try {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { idPhoto: idPhotoDirect }
        });
      } catch (e) {
        console.error('Failed to set direct idPhoto:', e);
      }
    } else if (idPhotoFile instanceof File) {
      uploads.push(uploadAndPatch(idPhotoFile, 'idPhoto'));
    }
    if (studentPhotoBase64) {
      try {
        const { blob, mime } = parseBase64ToBlob(studentPhotoBase64);
        const file = new File([blob], `student_${user.id}.${mime.split('/')[1] || 'jpg'}`, { type: mime });
        uploads.push(uploadAndPatch(file, 'studentPhoto'));
      } catch (e) {
        console.error('Failed to process studentPhoto base64:', e);
      }
    }
    if (idPhotoBase64) {
      try {
        const { blob, mime } = parseBase64ToBlob(idPhotoBase64);
        const file = new File([blob], `id_${user.id}.${mime.split('/')[1] || 'jpg'}`, { type: mime });
        uploads.push(uploadAndPatch(file, 'idPhoto'));
      } catch (e) {
        console.error('Failed to process idPhoto base64:', e);
      }
    }
    if (uploads.length) {
      try {
        await Promise.all(uploads);
      } catch (e) {
        console.error('Photo upload failed during user create:', e);
        // continue without blocking creation
      }
    }

    // Create notification for new user registration
    try {
      await NotificationService.notifyNewRegistration(user);
    } catch (error) {
      console.error('Failed to create notification for new registration:', error);
      // Don't block user creation if notification fails
    }

    return new Response(JSON.stringify(user), {
      status: 201,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
    });
  } catch (error) {
    console.error("Error creating user:", error);
    return new Response(JSON.stringify({
      error: "Failed to create user",
      details: error instanceof Error ? error.message : "Unknown error",
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
    });
  }
}

// Bulk approve/reject endpoint via query action
export async function PUT(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let body: any = {};
    if (contentType.includes('application/json')) {
      body = await request.json();
    } else {
      body = {};
    }
    const { action, userIds } = body as { action: 'approve' | 'reject'; userIds: string[] };
    if (!Array.isArray(userIds) || !userIds.length || !action) {
      return new Response(JSON.stringify({ error: 'Missing action or userIds' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }
    if (action === 'approve') {
      const updated = await prisma.user.updateMany({
        where: { id: { in: userIds } },
        data: { status: 'ACTIVE' as any },
      });
      return new Response(JSON.stringify({ updated: updated.count }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }
    if (action === 'reject') {
      const updated = await prisma.user.updateMany({
        where: { id: { in: userIds } },
        data: { status: 'INACTIVE' as any },
      });
      return new Response(JSON.stringify({ updated: updated.count }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
      });
    }
    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to process bulk action' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
    });
  }
}