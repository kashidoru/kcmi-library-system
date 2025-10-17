import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const { email, code } = await request.json();
    if (!email || !code) {
      return NextResponse.json({ error: 'Email and code are required' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({ where: { email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    if (!user.resetToken || !user.resetTokenExpiry || user.resetToken !== code) {
      return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 });
    }
    if (user.resetTokenExpiry < new Date()) {
      return NextResponse.json({ error: 'Verification code expired' }, { status: 400 });
    }

    // Activate user
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { status: 'ACTIVE', resetToken: null, resetTokenExpiry: null },
    });

    return NextResponse.json({ success: true, userId: updated.id });
  } catch (e) {
    console.error('Verify signup failed:', e);
    return NextResponse.json({ error: 'Failed to verify signup' }, { status: 500 });
  }
}


