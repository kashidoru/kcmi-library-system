import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("Login API received body:", body);
    
    const { username, password } = body;

    if (!username || !password) {
      console.log("Missing username or password:", { username: !!username, password: !!password });
      return json(request, { error: "Username and password are required" }, 400);
    }

    console.log("Login attempt for:", { username, password });

    // Handle both email and username inputs
    let email = username;
    
    // If username doesn't contain @, it might be a username that needs conversion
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

    console.log("Login attempt for:", { username, email });

    // Find user in database - allow all roles but require ACTIVE status
    const user = await prisma.user.findFirst({
      where: {
        email,
        status: 'ACTIVE' as any,
      },
    });

    if (!user) {
      console.log("User not found for email:", email);
      return json(request, { error: "Invalid username or password" }, 401);
    }

    console.log("User found:", { id: user.id, email: user.email, role: user.role });

    // Restrict WEB login to LIBRARIAN/ADMIN only (students/teachers use mobile)
    // Allow mobile clients to login (detected via header or user-agent)
    const ua = request.headers.get('user-agent') || '';
    const clientHint = (request.headers.get('x-client-type') || '').toLowerCase();
    const isMobileClient = clientHint === 'mobile' || /okhttp|reactnative|cordova|capacitor|expo|cfnetwork|iphone|android/i.test(ua);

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
      console.log("Invalid password for user:", email);
      return json(request, { error: "Invalid username or password" }, 401);
    }

    console.log("Login successful for user:", email);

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
