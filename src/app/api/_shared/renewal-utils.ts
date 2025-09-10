import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export function jsonError(status: number, code: string, message: string) {
  return NextResponse.json({ success: false, error: { code, message } }, { status });
}

export async function ensureRenewalTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS renewal_request (
      id VARCHAR(255) PRIMARY KEY,
      borrowTransactionId VARCHAR(255) NOT NULL,
      userId VARCHAR(255) NOT NULL,
      bookId VARCHAR(255) NOT NULL,
      bookCopyId VARCHAR(255) NOT NULL,
      currentDueDate DATETIME(3) NOT NULL,
      requestedDueDate DATETIME(3) NOT NULL,
      reason TEXT NULL,
      notes TEXT NULL,
      status ENUM('PENDING','APPROVED','REJECTED','CANCELLED') DEFAULT 'PENDING',
      requestDate DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      approvedDate DATETIME(3) NULL,
      approvedBy VARCHAR(255) NULL,
      rejectionReason TEXT NULL,
      createdAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      updatedAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX idx_renewal_user (userId),
      INDEX idx_renewal_status (status),
      INDEX idx_renewal_date (requestDate)
    );
  `);
}


