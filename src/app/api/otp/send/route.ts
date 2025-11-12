import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { corsHeaders } from "../../_utils/cors";

export const runtime = 'nodejs';

// In-memory OTP storage (in production, use Redis or database)
interface OTPEntry {
  email: string;
  otp: string;
  expiresAt: number;
  attempts: number;
}

// Use global variable to share OTP store across routes in development
// In production, use Redis or database
declare global {
  var otpStore: Map<string, OTPEntry> | undefined;
  var otpStoreCleanupInterval: NodeJS.Timeout | undefined;
}

// Initialize OTP store if it doesn't exist
if (!global.otpStore) {
  global.otpStore = new Map<string, OTPEntry>();
  console.log('🔄 Initialized new OTP store');
}

// Set up cleanup interval only once
if (!global.otpStoreCleanupInterval) {
  global.otpStoreCleanupInterval = setInterval(() => {
    const now = Date.now();
    let cleaned = 0;
    for (const [email, entry] of global.otpStore!.entries()) {
      if (entry.expiresAt < now) {
        global.otpStore!.delete(email);
        cleaned++;
      }
    }
    if (cleaned > 0) {
      console.log(`🧹 Cleaned up ${cleaned} expired OTP(s)`);
    }
  }, 60000); // Clean every minute
}

const otpStore = global.otpStore;
const OTP_EXPIRY_MINUTES = 10;
const MAX_ATTEMPTS = 3;
const OTP_RESEND_COOLDOWN_SECONDS = 60; // 1 minute cooldown between resends

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check cooldown period
    const existingEntry = otpStore.get(normalizedEmail);
    if (existingEntry) {
      const timeSinceLastSend = Date.now() - (existingEntry.expiresAt - (OTP_EXPIRY_MINUTES * 60 * 1000));
      if (timeSinceLastSend < OTP_RESEND_COOLDOWN_SECONDS * 1000) {
        const remainingSeconds = Math.ceil((OTP_RESEND_COOLDOWN_SECONDS * 1000 - timeSinceLastSend) / 1000);
        return NextResponse.json(
          { error: `Please wait ${remainingSeconds} seconds before requesting a new OTP` },
          { status: 429, headers: corsHeaders(request) as HeadersInit }
        );
      }
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store OTP with expiration
    const expiresAt = Date.now() + (OTP_EXPIRY_MINUTES * 60 * 1000);
    otpStore.set(normalizedEmail, {
      email: normalizedEmail,
      otp,
      expiresAt,
      attempts: 0,
    });

    // Debug logging
    console.log('📧 OTP Sent:', {
      email: normalizedEmail,
      otp: otp,
      expiresAt: new Date(expiresAt).toISOString(),
      storeSize: otpStore.size,
      storeKeys: Array.from(otpStore.keys())
    });

    // Send OTP via email
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER || 'renzmariscal031417@gmail.com',
        pass: process.env.EMAIL_PASS || 'tptv psmb jaky valk',
      },
      tls: { rejectUnauthorized: false },
    });

    const mailOptions = {
      from: 'KCMI Library <renzmariscal031417@gmail.com>',
      to: normalizedEmail,
      subject: 'KCMI Library - Email Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #3b82f6;">Email Verification</h2>
          <p>Your verification code for KCMI Library registration is:</p>
          <div style="background-color: #f3f4f6; border: 2px solid #3b82f6; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
            <h1 style="color: #3b82f6; font-size: 32px; letter-spacing: 8px; margin: 0;">${otp}</h1>
          </div>
          <p style="color: #6b7280; font-size: 14px;">This code will expire in ${OTP_EXPIRY_MINUTES} minutes.</p>
          <p style="color: #6b7280; font-size: 14px;">If you didn't request this code, please ignore this email.</p>
        </div>
      `,
      text: `Your verification code for KCMI Library registration is: ${otp}. This code will expire in ${OTP_EXPIRY_MINUTES} minutes.`,
    };

    await transporter.sendMail(mailOptions);

    console.log(`OTP sent to ${normalizedEmail}`);

    return NextResponse.json(
      { 
        success: true, 
        message: `OTP sent to ${normalizedEmail}`,
        expiresIn: OTP_EXPIRY_MINUTES * 60 // seconds
      },
      { status: 200, headers: corsHeaders(request) as HeadersInit }
    );
  } catch (error: any) {
    console.error('Error sending OTP:', error);
    return NextResponse.json(
      { error: "Failed to send OTP. Please try again." },
      { status: 500, headers: corsHeaders(request) as HeadersInit }
    );
  }
}

