import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { corsHeaders } from "../../_utils/cors";

export const runtime = 'nodejs';

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("Login API received body:", body);
    
    const { username, password } = body;

    if (!username || !password) {
      console.log("Missing username or password:", { username: !!username, password: !!password });
      const res = NextResponse.json(
        { error: "Username and password are required" },
        { status: 400, headers: corsHeaders(request) }
      );
      return res;
    }

    console.log("Login attempt for:", { username, password });

    // Handle both email and username inputs
    let email = username;
    
    // If username doesn't contain @, it might be a username that needs conversion
    if (!username.includes('@')) {
      // Check if it's a known username pattern
      if (username.toLowerCase() === 'admin') {
        email = 'admin@school.edu';
      } else if (username.toLowerCase() === 'librarian') {
        email = 'librarian@school.edu';
      } else {
        // For other usernames, try the school.edu format
        email = `${username}@school.edu`;
      }
    }

    console.log("Login attempt for:", { username, email });

    // Find user in database - allow all roles but require ACTIVE status
    const users = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM user WHERE email = ? AND status = 'ACTIVE' LIMIT 1`,
      email
    );

    const user = Array.isArray(users) ? users[0] : null;

    if (!user) {
      console.log("User not found for email:", email);
      const res = NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401, headers: corsHeaders(request) }
      );
      return res;
    }

    console.log("User found:", { id: user.id, email: user.email, role: user.role });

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
      const res = NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401, headers: corsHeaders(request) }
      );
      return res;
    }

    console.log("Login successful for user:", email);

    // Update last login
    await prisma.$executeRaw`
      UPDATE user 
      SET lastLogin = NOW()
      WHERE id = ${user.id}
    `;

    // Create a simple token (in production, use JWT)
    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
    };
    const token = Buffer.from(JSON.stringify(tokenPayload), 'utf8').toString('base64');

    const res = NextResponse.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName
      }
    }, { headers: corsHeaders(request) });
    return res;

  } catch (error) {
    console.error("Login error:", error);
    const res = NextResponse.json(
      { error: "Internal server error" },
      { status: 500, headers: corsHeaders(request) }
    );
    return res;
  }
}
