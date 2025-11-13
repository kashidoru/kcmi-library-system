import { NextRequest, NextResponse } from "next/server";
import { corsHeaders } from "../../_utils/cors";
import { getOtpEntry, deleteOtpEntry, setOtpEntry, updateOtpEntry, getAllOtpEntries, type OTPEntry } from "../../../../lib/otp-store-db";

export const runtime = 'nodejs';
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
    let allEntries: Array<[string, OTPEntry]> = [];
    try {
      allEntries = await getAllOtpEntries();
      console.log('🔍 OTP Verify Request:', {
        email: normalizedEmail,
        otpLength: normalizedOtp.length,
        storeSize: allEntries.length,
        storeKeys: allEntries.map(([email]) => email),
        allEntries: allEntries.map(([email, entry]) => ({ 
          email, 
          otp: entry.otp, 
          expiresAt: new Date(entry.expiresAt).toISOString() 
        }))
      });
    } catch (debugError) {
      console.warn('⚠️ Debug: Could not fetch all OTP entries (non-fatal):', debugError);
    }

    // Find OTP entry from database
    let entry: OTPEntry | null = null;
    try {
      entry = await getOtpEntry(normalizedEmail);
    } catch (dbError: any) {
      console.error('❌ Database error while fetching OTP:', dbError);
      console.error('❌ Database error details:', {
        code: dbError?.code,
        message: dbError?.message,
        meta: dbError?.meta
      });
      return NextResponse.json(
        { error: "Database error. Please try again." },
        { status: 500, headers: corsHeaders(request) as HeadersInit }
      );
    }

    if (!entry) {
      console.error('❌ OTP not found for email:', normalizedEmail);
      let availableEmails: string[] = [];
      try {
        availableEmails = (await getAllOtpEntries()).map(([email]) => email);
        console.log('📋 Available emails in store:', availableEmails);
      } catch (err) {
        console.warn('⚠️ Could not fetch available emails for debugging');
      }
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
      try {
        await deleteOtpEntry(normalizedEmail);
      } catch (deleteError) {
        console.warn('⚠️ Failed to delete expired OTP (non-fatal):', deleteError);
      }
      return NextResponse.json(
        { error: "OTP has expired. Please request a new OTP." },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Check attempts
    if (entry.attempts >= MAX_ATTEMPTS) {
      try {
        await deleteOtpEntry(normalizedEmail);
      } catch (deleteError) {
        console.warn('⚠️ Failed to delete OTP after max attempts (non-fatal):', deleteError);
      }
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
      const newAttempts = entry.attempts + 1;
      // Update the entry with new attempt count
      try {
        await updateOtpEntry(normalizedEmail, { attempts: newAttempts });
      } catch (updateError: any) {
        console.warn('⚠️ Failed to update attempt count (non-fatal):', updateError);
        // Continue even if update fails
      }
      const remainingAttempts = MAX_ATTEMPTS - newAttempts;
      console.log('❌ OTP mismatch:', {
        stored: storedOtp,
        received: receivedOtp,
        attempts: newAttempts,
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
    
    try {
      // Store verification token for 30 minutes (using same table with verified_ prefix)
      await setOtpEntry(`verified_${normalizedEmail}`, {
        email: `verified_${normalizedEmail}`,
        otp: verificationToken,
        expiresAt: Date.now() + (30 * 60 * 1000), // 30 minutes
        attempts: 0,
      });
    } catch (setError: any) {
      console.error('❌ Failed to store verification token:', setError);
      // Continue even if storing verification token fails - OTP is still verified
    }

    // Remove the OTP entry after successful verification
    try {
      await deleteOtpEntry(normalizedEmail);
    } catch (deleteError: any) {
      console.warn('⚠️ Failed to delete OTP entry after verification (non-fatal):', deleteError);
      // Continue even if deletion fails
    }

    console.log(`✅ Email ${normalizedEmail} verified successfully`);

    return NextResponse.json(
      { 
        success: true, 
        message: "Email verified successfully",
        verificationToken // Return token for use in registration
      },
      { status: 200, headers: corsHeaders(request) as HeadersInit }
    );
  } catch (error: any) {
    console.error('❌ Error verifying OTP:', error);
    console.error('❌ Error stack:', error?.stack);
    console.error('❌ Error message:', error?.message);
    
    // Return more detailed error in development, generic in production
    const errorMessage = process.env.NODE_ENV === 'development' 
      ? `Failed to verify OTP: ${error?.message || 'Unknown error'}` 
      : "Failed to verify OTP. Please try again.";
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500, headers: corsHeaders(request) as HeadersInit }
    );
  }
}

// Helper function to check if email is verified (can be imported by other routes)
export async function isEmailVerified(email: string): Promise<boolean> {
  const normalizedEmail = email.toLowerCase().trim();
  const verifiedEntry = await getOtpEntry(`verified_${normalizedEmail}`);
  
  if (!verifiedEntry) {
    return false;
  }

  // Check if verification is still valid
  if (Date.now() > verifiedEntry.expiresAt) {
    await deleteOtpEntry(`verified_${normalizedEmail}`);
    return false;
  }

  return true;
}

// Helper function to mark email as used (after successful registration)
export async function markEmailAsUsed(email: string): Promise<void> {
  const normalizedEmail = email.toLowerCase().trim();
  await deleteOtpEntry(`verified_${normalizedEmail}`);
}

