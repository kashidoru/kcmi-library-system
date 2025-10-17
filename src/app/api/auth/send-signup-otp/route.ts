import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import nodemailer from "nodemailer";

export const runtime = 'nodejs';

function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'renzmariscal031417@gmail.com',
      pass: 'tptv psmb jaky valk',
    },
    tls: { rejectUnauthorized: false },
  });
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Only send for non-active accounts
    if (user.status === 'ACTIVE') {
      return NextResponse.json({ success: true, message: 'User already active' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken: otp, resetTokenExpiry: otpExpiry },
    });

    const transporter = createTransporter();
    await transporter.sendMail({
      from: 'KCMI Library <renzmariscal031417@gmail.com>',
      to: email,
      subject: 'Verify your email - KCMI Library',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color:#1f2937">Email Verification</h2>
          <p>Hello ${user.firstName} ${user.lastName},</p>
          <p>Your verification code is:</p>
          <div style="background:#f3f4f6; padding:16px; border-radius:8px; text-align:center; font-size:28px; letter-spacing:6px; color:#2563eb; font-weight:bold;">${otp}</div>
          <p style="color:#6b7280">This code will expire in 10 minutes.</p>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Signup OTP send failed:', e);
    return NextResponse.json({ error: 'Failed to send verification code' }, { status: 500 });
  }
}


