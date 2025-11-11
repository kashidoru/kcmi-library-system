import { NextRequest, NextResponse } from "next/server";
import { corsHeaders } from "../../_utils/cors";

export const runtime = 'nodejs';

// Import the same OTP store (in production, use shared Redis/database)
// For now, we'll use a simple approach - in production, use Redis or database
interface OTPEntry {
  email: string;
  otp: string;
  expiresAt: number;
  attempts: number;
}

// This should match the store in send/route.ts
// In production, use Redis or database for shared storage
declare global {
  var otpStore: Map<string, OTPEntry> | undefined;
}

// Use global variable to share OTP store across routes in development
// In production, use Redis or database
if (!global.otpStore) {
  global.otpStore = new Map<string, OTPEntry>();
}

const otpStore = global.otpStore;
const MAX_ATTEMPTS = 3;

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

export async function POST(request: NextRequest) {
  try {
    const { email, otp } = await request.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    if (!otp || typeof otp !== 'string') {
      return NextResponse.json(
        { error: "OTP is required" },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedOtp = otp.trim();

    // Find OTP entry
    const entry = otpStore.get(normalizedEmail);

    if (!entry) {
      return NextResponse.json(
        { error: "No OTP found for this email. Please request a new OTP." },
        { status: 404, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      otpStore.delete(normalizedEmail);
      return NextResponse.json(
        { error: "OTP has expired. Please request a new OTP." },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Check attempts
    if (entry.attempts >= MAX_ATTEMPTS) {
      otpStore.delete(normalizedEmail);
      return NextResponse.json(
        { error: "Maximum verification attempts exceeded. Please request a new OTP." },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Verify OTP
    if (entry.otp !== normalizedOtp) {
      entry.attempts += 1;
      const remainingAttempts = MAX_ATTEMPTS - entry.attempts;
      return NextResponse.json(
        { 
          error: `Invalid OTP. ${remainingAttempts > 0 ? `${remainingAttempts} attempt(s) remaining.` : 'Maximum attempts exceeded.'}`,
          remainingAttempts: remainingAttempts > 0 ? remainingAttempts : 0
        },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // OTP verified successfully - mark email as verified
    // Store verification token (in production, use JWT or database)
    const verificationToken = `verified_${normalizedEmail}_${Date.now()}`;
    
    // Store verification for 30 minutes
    otpStore.set(`verified_${normalizedEmail}`, {
      email: normalizedEmail,
      otp: verificationToken,
      expiresAt: Date.now() + (30 * 60 * 1000), // 30 minutes
      attempts: 0,
    });

    // Remove the OTP entry
    otpStore.delete(normalizedEmail);

    console.log(`Email ${normalizedEmail} verified successfully`);

    return NextResponse.json(
      { 
        success: true, 
        message: "Email verified successfully",
        verificationToken // Return token for use in registration
      },
      { status: 200, headers: corsHeaders(request) as HeadersInit }
    );
  } catch (error: any) {
    console.error('Error verifying OTP:', error);
    return NextResponse.json(
      { error: "Failed to verify OTP. Please try again." },
      { status: 500, headers: corsHeaders(request) as HeadersInit }
    );
  }
}

// Helper function to check if email is verified (can be imported by other routes)
export function isEmailVerified(email: string): boolean {
  const normalizedEmail = email.toLowerCase().trim();
  const verifiedEntry = otpStore.get(`verified_${normalizedEmail}`);
  
  if (!verifiedEntry) {
    return false;
  }

  // Check if verification is still valid
  if (Date.now() > verifiedEntry.expiresAt) {
    otpStore.delete(`verified_${normalizedEmail}`);
    return false;
  }

  return true;
}

// Helper function to mark email as used (after successful registration)
export function markEmailAsUsed(email: string): void {
  const normalizedEmail = email.toLowerCase().trim();
  otpStore.delete(`verified_${normalizedEmail}`);
}

