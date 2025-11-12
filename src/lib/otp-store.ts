// Shared OTP store for Next.js API routes
// This ensures both send and verify routes use the same store instance

interface OTPEntry {
  email: string;
  otp: string;
  expiresAt: number;
  attempts: number;
}

// Use global variable to share OTP store across routes
// In production, use Redis or database
declare global {
  var otpStore: Map<string, OTPEntry> | undefined;
  var otpStoreCleanupInterval: NodeJS.Timeout | undefined;
}

// Initialize OTP store if it doesn't exist
if (!global.otpStore) {
  global.otpStore = new Map<string, OTPEntry>();
  console.log('🔄 [OTP Store] Initialized new OTP store');
}

// Set up cleanup interval only once
if (!global.otpStoreCleanupInterval) {
  global.otpStoreCleanupInterval = setInterval(() => {
    if (!global.otpStore) return;
    
    const now = Date.now();
    let cleaned = 0;
    for (const [email, entry] of global.otpStore.entries()) {
      if (entry.expiresAt < now) {
        global.otpStore.delete(email);
        cleaned++;
      }
    }
    if (cleaned > 0) {
      console.log(`🧹 [OTP Store] Cleaned up ${cleaned} expired OTP(s)`);
    }
  }, 60000); // Clean every minute
}

// Export the store instance
export const otpStore = global.otpStore;

// Export helper functions
export function getOtpEntry(email: string): OTPEntry | undefined {
  const normalizedEmail = email.toLowerCase().trim();
  return otpStore.get(normalizedEmail);
}

export function setOtpEntry(email: string, entry: OTPEntry): void {
  const normalizedEmail = email.toLowerCase().trim();
  otpStore.set(normalizedEmail, {
    ...entry,
    email: normalizedEmail,
  });
  console.log(`💾 [OTP Store] Stored OTP for ${normalizedEmail}, store size: ${otpStore.size}`);
}

export function updateOtpEntry(email: string, updates: Partial<OTPEntry>): void {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = otpStore.get(normalizedEmail);
  if (existing) {
    otpStore.set(normalizedEmail, {
      ...existing,
      ...updates,
      email: normalizedEmail,
    });
    console.log(`🔄 [OTP Store] Updated OTP entry for ${normalizedEmail}`);
  }
}

export function deleteOtpEntry(email: string): void {
  const normalizedEmail = email.toLowerCase().trim();
  otpStore.delete(normalizedEmail);
  console.log(`🗑️ [OTP Store] Deleted OTP for ${normalizedEmail}, store size: ${otpStore.size}`);
}

export function getAllOtpEntries(): Array<[string, OTPEntry]> {
  return Array.from(otpStore.entries());
}

export type { OTPEntry };

