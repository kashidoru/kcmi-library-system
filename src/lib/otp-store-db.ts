// Database-backed OTP store for email verification
// This works across serverless instances (Vercel, etc.)

import { prisma } from "./prisma";

export interface OTPEntry {
  email: string;
  otp: string;
  expiresAt: number;
  attempts: number;
}

const OTP_EXPIRY_MINUTES = 10;
const MAX_ATTEMPTS = 3;

export async function getOtpEntry(email: string): Promise<OTPEntry | null> {
  const normalizedEmail = email.toLowerCase().trim();
  
  try {
    const record = await prisma.email_verification_otp.findUnique({
      where: { email: normalizedEmail },
    });

    if (!record) {
      return null;
    }

    // Check if expired
    const expiresAt = new Date(record.expiresAt);
    const now = new Date();
    if (expiresAt < now) {
      // Delete expired entry (don't await to avoid blocking)
      prisma.email_verification_otp.delete({
        where: { email: normalizedEmail },
      }).catch(err => console.warn('Failed to delete expired OTP:', err));
      return null;
    }

    return {
      email: record.email,
      otp: record.otp,
      expiresAt: expiresAt.getTime(),
      attempts: record.attempts,
    };
  } catch (error: any) {
    console.error('❌ Error getting OTP entry:', error);
    console.error('❌ Error details:', {
      code: error?.code,
      message: error?.message,
      meta: error?.meta
    });
    // Return null instead of throwing to prevent 500 errors
    return null;
  }
}

export async function setOtpEntry(email: string, entry: OTPEntry): Promise<void> {
  const normalizedEmail = email.toLowerCase().trim();
  
  try {
    await prisma.email_verification_otp.upsert({
      where: { email: normalizedEmail },
      update: {
        otp: entry.otp,
        expiresAt: new Date(entry.expiresAt),
        attempts: entry.attempts !== undefined ? entry.attempts : 0,
      },
      create: {
        email: normalizedEmail,
        otp: entry.otp,
        expiresAt: new Date(entry.expiresAt),
        attempts: entry.attempts !== undefined ? entry.attempts : 0,
      },
    });
    console.log(`💾 [OTP Store DB] Stored OTP for ${normalizedEmail}`);
  } catch (error: any) {
    console.error('❌ Error setting OTP entry:', error);
    console.error('❌ Error details:', {
      code: error?.code,
      message: error?.message,
      meta: error?.meta
    });
    throw error;
  }
}

export async function updateOtpEntry(email: string, updates: Partial<OTPEntry>): Promise<void> {
  const normalizedEmail = email.toLowerCase().trim();
  
  try {
    const updateData: any = {};
    if (updates.attempts !== undefined) updateData.attempts = updates.attempts;
    if (updates.otp !== undefined) updateData.otp = updates.otp;
    if (updates.expiresAt !== undefined) updateData.expiresAt = new Date(updates.expiresAt);

    await prisma.email_verification_otp.update({
      where: { email: normalizedEmail },
      data: updateData,
    });
    console.log(`🔄 [OTP Store DB] Updated OTP entry for ${normalizedEmail}`);
  } catch (error: any) {
    console.error('❌ Error updating OTP entry:', error);
    // Check if record doesn't exist (P2025)
    if (error?.code === 'P2025') {
      console.warn(`⚠️ OTP entry not found for ${normalizedEmail}, cannot update`);
      return; // Don't throw, just return
    }
    throw error;
  }
}

export async function deleteOtpEntry(email: string): Promise<void> {
  const normalizedEmail = email.toLowerCase().trim();
  
  try {
    await prisma.email_verification_otp.delete({
      where: { email: normalizedEmail },
    });
    console.log(`🗑️ [OTP Store DB] Deleted OTP for ${normalizedEmail}`);
  } catch (error) {
    // Ignore if not found
    if ((error as any).code !== 'P2025') {
      console.error('Error deleting OTP entry:', error);
    }
  }
}

export async function getAllOtpEntries(): Promise<Array<[string, OTPEntry]>> {
  try {
    const records = await prisma.email_verification_otp.findMany({
      where: {
        expiresAt: {
          gt: new Date(), // Only get non-expired
        },
      },
    });

    return records.map((record) => [
      record.email,
      {
        email: record.email,
        otp: record.otp,
        expiresAt: record.expiresAt.getTime(),
        attempts: record.attempts,
      },
    ]);
  } catch (error) {
    console.error('Error getting all OTP entries:', error);
    return [];
  }
}

// Clean up expired OTPs (can be called periodically)
export async function cleanupExpiredOtps(): Promise<number> {
  try {
    const result = await prisma.email_verification_otp.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
    if (result.count > 0) {
      console.log(`🧹 [OTP Store DB] Cleaned up ${result.count} expired OTP(s)`);
    }
    return result.count;
  } catch (error) {
    console.error('Error cleaning up expired OTPs:', error);
    return 0;
  }
}

