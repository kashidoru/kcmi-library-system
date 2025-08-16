import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

export async function POST() {
  try {
    console.log('🔄 Starting data import...');
    
    // Read the exported data
    const exportPath = path.join(process.cwd(), 'database-export.json');
    const exportData = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
    
    console.log(`📅 Importing data from: ${exportData.exportDate}`);
    
    let importResults = {
      users: 0,
      books: 0,
      bookCopies: 0,
      borrowTransactions: 0,
      returnTransactions: 0,
      fines: 0,
      bookRequests: 0,
      bookReservations: 0,
      conditionChanges: 0,
      lostDamagedReports: 0,
      transactionLogs: 0
    };

    // Import users first (no dependencies)
    console.log('👥 Importing users...');
    for (const user of exportData.users) {
      await prisma.user.upsert({
        where: { id: user.id },
        update: user,
        create: user
      });
      importResults.users++;
    }

    // Import books
    console.log('📚 Importing books...');
    for (const book of exportData.books) {
      await prisma.book.upsert({
        where: { id: book.id },
        update: book,
        create: book
      });
      importResults.books++;
    }

    // Import book copies
    console.log('📖 Importing book copies...');
    for (const bookCopy of exportData.bookCopies) {
      await prisma.bookcopy.upsert({
        where: { id: bookCopy.id },
        update: bookCopy,
        create: bookCopy
      });
      importResults.bookCopies++;
    }

    // Import borrow transactions
    console.log('📋 Importing borrow transactions...');
    for (const transaction of exportData.borrowTransactions) {
      await prisma.borrowtransaction.upsert({
        where: { id: transaction.id },
        update: transaction,
        create: transaction
      });
      importResults.borrowTransactions++;
    }

    // Import return transactions
    console.log('📤 Importing return transactions...');
    for (const returnTransaction of exportData.returnTransactions) {
      await prisma.return_transaction.upsert({
        where: { id: returnTransaction.id },
        update: returnTransaction,
        create: returnTransaction
      });
      importResults.returnTransactions++;
    }

    // Import fines
    console.log('💰 Importing fines...');
    for (const fine of exportData.fines) {
      await prisma.fine.upsert({
        where: { id: fine.id },
        update: fine,
        create: fine
      });
      importResults.fines++;
    }

    // Import book requests
    console.log('📝 Importing book requests...');
    for (const request of exportData.bookRequests) {
      await prisma.bookrequest.upsert({
        where: { id: request.id },
        update: request,
        create: request
      });
      importResults.bookRequests++;
    }

    // Import book reservations
    console.log('📅 Importing book reservations...');
    for (const reservation of exportData.bookReservations) {
      await prisma.bookreservation.upsert({
        where: { id: reservation.id },
        update: reservation,
        create: reservation
      });
      importResults.bookReservations++;
    }

    // Import condition changes
    console.log('🔄 Importing condition changes...');
    for (const change of exportData.conditionChanges) {
      await prisma.conditionchange.upsert({
        where: { id: change.id },
        update: change,
        create: change
      });
      importResults.conditionChanges++;
    }

    // Import lost/damaged reports
    console.log('⚠️ Importing lost/damaged reports...');
    for (const report of exportData.lostDamagedReports) {
      await prisma.lost_damaged_report.upsert({
        where: { id: report.id },
        update: report,
        create: report
      });
      importResults.lostDamagedReports++;
    }

    // Import transaction logs
    console.log('📊 Importing transaction logs...');
    for (const log of exportData.transactionLogs) {
      await prisma.transaction_log.upsert({
        where: { id: log.id },
        update: log,
        create: log
      });
      importResults.transactionLogs++;
    }

    console.log('🎉 Data import completed successfully!');

    return NextResponse.json({
      message: 'Data imported successfully',
      results: importResults,
      summary: {
        totalRecords: Object.values(importResults).reduce((a, b) => a + b, 0),
        importDate: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Error importing data:', error);
    return NextResponse.json(
      { error: 'Failed to import data', details: error.message },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
