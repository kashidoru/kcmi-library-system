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

// GET - Check if session is valid
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const sessionId = searchParams.get('sessionId');

    if (!userId || !sessionId) {
      return json(request, { valid: false, error: "Missing userId or sessionId" }, 400);
    }

    // Check if this session exists and is active
    const session = await prisma.userSession.findFirst({
      where: {
        userId,
        sessionId,
        isActive: true,
      },
    });

    if (session) {
      // Enforce inactivity timeout: 30 minutes
      const THIRTY_MIN = 30 * 60 * 1000;
      const now = Date.now();
      const last = new Date(session.lastActivity).getTime();
      if (now - last > THIRTY_MIN) {
        // Expire this session
        await prisma.userSession.update({
          where: { id: session.id },
          data: { isActive: false, logoutTime: new Date() },
        });
        return json(request, { valid: false, reason: "INACTIVE_TIMEOUT" });
      }

      // Update last activity (heartbeat)
      await prisma.userSession.update({
        where: { id: session.id },
        data: { lastActivity: new Date() },
      });
      
      return json(request, { valid: true });
    } else {
      // Session not found - check if there are other active sessions for this user
      // If yes, it means user logged in from another device
      // If no, it might be a missing session (don't force logout)
      const otherSessions = await prisma.userSession.findFirst({
        where: {
          userId,
          isActive: true,
          NOT: { sessionId }
        }
      });

      if (otherSessions) {
        // Another device is logged in
        return json(request, { valid: false, reason: "ANOTHER_DEVICE" });
      } else {
        // Session doesn't exist but no other device is logged in
        // This might be a missing session - don't force logout, just return invalid
        // The app should handle this gracefully
        return json(request, { valid: false, reason: "SESSION_NOT_FOUND" });
      }
    }
  } catch (error) {
    console.error("Session check error:", error);
    return json(request, { valid: false, error: "Internal server error" }, 500);
  }
}

// POST - Create new session
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, sessionId, deviceInfo } = body;

    if (!userId || !sessionId) {
      return json(request, { error: "Missing userId or sessionId" }, 400);
    }

    // Deactivate all other sessions for this user (single device login)
    await prisma.userSession.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false, logoutTime: new Date() },
    });

    // Create new session
    const session = await prisma.userSession.create({
      data: {
        userId,
        sessionId,
        deviceInfo: deviceInfo || 'Unknown device',
        isActive: true,
        loginTime: new Date(),
        lastActivity: new Date(),
      },
    });

    return json(request, { success: true, sessionId: session.sessionId });
  } catch (error) {
    console.error("Session creation error:", error);
    return json(request, { error: "Internal server error" }, 500);
  }
}

// DELETE - Logout session
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const sessionId = searchParams.get('sessionId');

    if (!userId || !sessionId) {
      return json(request, { error: "Missing userId or sessionId" }, 400);
    }

    // Deactivate this session
    await prisma.userSession.updateMany({
      where: { userId, sessionId },
      data: { isActive: false, logoutTime: new Date() },
    });

    return json(request, { success: true });
  } catch (error) {
    console.error("Session logout error:", error);
    return json(request, { error: "Internal server error" }, 500);
  }
}
