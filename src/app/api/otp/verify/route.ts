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
  console.log('🔄 Initialized new OTP store in verify route');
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

    // Debug logging
    console.log('🔍 OTP Verify Request:', {
      email: normalizedEmail,
      otpLength: normalizedOtp.length,
      storeSize: otpStore.size,
      storeKeys: Array.from(otpStore.keys())
    });

    // Find OTP entry
    const entry = otpStore.get(normalizedEmail);

    if (!entry) {
      console.error('❌ OTP not found for email:', normalizedEmail);
      console.log('📋 Available emails in store:', Array.from(otpStore.keys()));
      return NextResponse.json(
        { error: "No OTP found for this email. Please request a new OTP." },
        { status: 404, headers: corsHeaders(request) as HeadersInit }
      );
    }

    console.log('✅ OTP entry found:', {
      email: entry.email,
      otpStored: entry.otp,
      otpReceived: normalizedOtp,
      expiresAt: new Date(entry.expiresAt).toISOString(),
      attempts: entry.attempts
    });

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

    // Verify OTP - compare as strings to handle any type issues
    const storedOtp = String(entry.otp).trim();
    const receivedOtp = String(normalizedOtp).trim();
    
    console.log('🔐 Comparing OTPs:', {
      storedOtp: storedOtp,
      receivedOtp: receivedOtp,
      match: storedOtp === receivedOtp,
      storedLength: storedOtp.length,
      receivedLength: receivedOtp.length
    });

    if (storedOtp !== receivedOtp) {
      entry.attempts += 1;
      const remainingAttempts = MAX_ATTEMPTS - entry.attempts;
      console.log('❌ OTP mismatch:', {
        stored: storedOtp,
        received: receivedOtp,
        attempts: entry.attempts,
        remaining: remainingAttempts
      });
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

    // Remove the OTP entry after successful verification
    otpStore.delete(normalizedEmail);

    console.log(`✅ Email ${normalizedEmail} verified successfully`);
    console.log('📋 Store after verification:', {
      storeSize: otpStore.size,
      verifiedEntry: otpStore.has(`verified_${normalizedEmail}`)
    });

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

