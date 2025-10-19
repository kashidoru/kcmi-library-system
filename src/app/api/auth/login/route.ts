import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { corsHeaders } from "../../_utils/cors";

export const runtime = 'nodejs';

// In-memory lockout tracker (REQ101). For distributed setups, replace with Redis/DB.
type LockRecord = { count: number; firstAt: number; lockedUntil?: number };
const FAILED_ATTEMPTS: Map<string, LockRecord> = new Map();
const LOCK_MINUTES = 15;
const MAX_ATTEMPTS = 3;

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

function json(request: NextRequest, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("Login API received body:", body);
    
    const { username, password, idNumber } = body;

    if ((!username && !idNumber) || !password) {
      console.log("Missing credentials:", { username: !!username, idNumber: !!idNumber, password: !!password });
      return json(request, { error: "Username/ID and password are required" }, 400);
    }

    console.log("Login attempt for:", { username, idNumber, password });

    // Detect mobile client
    const ua = request.headers.get('user-agent') || '';
    const clientHint = (request.headers.get('x-client-type') || '').toLowerCase();
    const isMobileClient = clientHint === 'mobile' || /okhttp|reactnative|cordova|capacitor|expo|cfnetwork|iphone|android/i.test(ua);

    let email = username;
    let userQuery: any = { status: 'ACTIVE' as any };

    // Mobile authentication using ID number
    if (isMobileClient && idNumber) {
      console.log("Mobile login with ID number:", idNumber);
      userQuery.idNumber = idNumber;
      userQuery.role = { in: ['STUDENT', 'TEACHER'] };
    } else {
      // Web authentication using email/username
      // Handle both email and username inputs
      if (!username.includes('@')) {
        // Check if it's a known username pattern
        if (username.toLowerCase() === 'admin') {
          email = 'admin@kcmi.edu';
        } else if (username.toLowerCase() === 'librarian' || username.toLowerCase() === 'davie') {
          email = 'davie@school.edu';
        } else {
          // For other usernames, try the school.edu format
          email = `${username}@school.edu`;
        }
      }
      userQuery.email = email;
    }

    console.log("Login attempt for:", { username, email, idNumber, isMobileClient });

    // REQ101: Lockout check before any DB work
    const lockoutKey = (email || idNumber || username || '').toLowerCase();
    const now = Date.now();
    const rec = FAILED_ATTEMPTS.get(lockoutKey);
    if (rec && rec.lockedUntil && now < rec.lockedUntil) {
      const remainingMs = rec.lockedUntil - now;
      const remainingMin = Math.ceil(remainingMs / 60000);
      return json(request, { error: `Account locked. Try again in ${remainingMin} minute(s).`, code: 'LOCKED' }, 429);
    }

    // Find user in database
    const user = await prisma.user.findFirst({
      where: userQuery,
    });

    if (!user) {
      console.log("User not found for credentials:", { email, idNumber });
      return json(request, { error: "Invalid credentials" }, 401);
    }

    console.log("User found:", { id: user.id, email: user.email, idNumber: user.idNumber, role: user.role });

    // Restrict WEB login to LIBRARIAN/ADMIN only (students/teachers use mobile)
    if (['STUDENT', 'TEACHER'].includes(String(user.role)) && !isMobileClient) {
      return json(request, { error: "Please login via the mobile app." }, 403);
    }

    // Check password - support both hashed and demo passwords
    let isValidPassword = false;
    
    // Check if user has a hashed password stored
    if (user.passwordHash) {
      isValidPassword = await bcrypt.compare(password, user.passwordHash);
      console.log("Password check with hash:", isValidPassword);
    } else {
      // Fallback to demo passwords for existing accounts
      const demoPasswords = ["librarian123", "admin123"];
      isValidPassword = demoPasswords.includes(password);
      console.log("Password check with demo:", isValidPassword);
    }
    
    if (!isValidPassword) {
      console.log("Invalid password for user:", { email, idNumber });
      // REQ101: Increment failed attempts and potentially lock
      const current = FAILED_ATTEMPTS.get(lockoutKey);
      if (!current) {
        FAILED_ATTEMPTS.set(lockoutKey, { count: 1, firstAt: now });
      } else {
        // Reset window after 15 minutes
        const windowExpired = now - current.firstAt > LOCK_MINUTES * 60000;
        const next = windowExpired ? { count: 1, firstAt: now } : { ...current, count: current.count + 1 };
        // Lock if threshold reached within window
        if (next.count >= MAX_ATTEMPTS) {
          next.lockedUntil = now + LOCK_MINUTES * 60000;
          FAILED_ATTEMPTS.set(lockoutKey, next);
          return json(request, { error: `Account locked for ${LOCK_MINUTES} minutes due to multiple failed attempts.`, code: 'LOCKED' }, 429);
        }
        FAILED_ATTEMPTS.set(lockoutKey, next);
      }
      return json(request, { error: "Invalid credentials" }, 401);
    }

    console.log("Login successful for user:", { email, idNumber });

    // REQ101: Reset failed attempts on success
    FAILED_ATTEMPTS.delete(lockoutKey);

    // Update last login using Prisma client to avoid raw SQL on serverless
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    // Generate unique session ID for cross-browser single device login
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Deactivate any existing active sessions for this user (single-session policy)
    await prisma.userSession.updateMany({
      where: { userId: user.id, isActive: true },
      data: { isActive: false, logoutTime: new Date() },
    });

    // Create session in database (fresh active session)
    await prisma.userSession.create({
      data: {
        userId: user.id,
        sessionId,
        deviceInfo: request.headers.get('user-agent') || 'Unknown device',
        isActive: true,
        loginTime: new Date(),
        lastActivity: new Date(),
      },
    });

    // Create a simple token (in production, use JWT)
    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      sessionId,
    };
    const token = Buffer.from(JSON.stringify(tokenPayload), 'utf8').toString('base64');

    return json(request, {
      success: true,
      data: {
        token,
        sessionId,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: `${user.firstName} ${user.lastName}`,
          status: user.status
        }
      }
    });

  } catch (error) {
    console.error("Login error:", error);
    return json(request, { error: "Internal server error" }, 500);
  }
}
