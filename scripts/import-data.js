const { PrismaClient } = require('@prisma/client');
const fs = require('fs');

// This script will be used to import data to Coolify database
// You'll need to change DATABASE_URL in .env to point to Coolify

const prisma = new PrismaClient();

async function importData() {
  try {
    console.log('🔄 Importing data to Coolify database...');
    
    // Read the exported data
    const exportData = JSON.parse(fs.readFileSync('database-export.json', 'utf8'));
    
    console.log(`📅 Export date: ${exportData.exportDate}`);
    
    // Import data in order (respecting foreign key constraints)
    
    // 1. Import users first (no dependencies)
    console.log('👥 Importing users...');
    for (const user of exportData.users) {
      await prisma.user.upsert({
        where: { id: user.id },
        update: user,
        create: user
      });
    }
    console.log(`✅ Imported ${exportData.users.length} users`);
    
    // 2. Import books
    console.log('📚 Importing books...');
    for (const book of exportData.books) {
      await prisma.book.upsert({
        where: { id: book.id },
        update: book,
        create: book
      });
    }
    console.log(`✅ Imported ${exportData.books.length} books`);
    
    // 3. Import book copies
    console.log('📖 Importing book copies...');
    for (const bookCopy of exportData.bookCopies) {
      await prisma.bookcopy.upsert({
        where: { id: bookCopy.id },
        update: bookCopy,
        create: bookCopy
      });
    }
    console.log(`✅ Imported ${exportData.bookCopies.length} book copies`);
    
    // 4. Import borrow transactions
    console.log('📋 Importing borrow transactions...');
    for (const transaction of exportData.borrowTransactions) {
      await prisma.borrowtransaction.upsert({
        where: { id: transaction.id },
        update: transaction,
        create: transaction
      });
    }
    console.log(`✅ Imported ${exportData.borrowTransactions.length} borrow transactions`);
    
    // 5. Import return transactions
    console.log('📤 Importing return transactions...');
    for (const returnTransaction of exportData.returnTransactions) {
      await prisma.return_transaction.upsert({
        where: { id: returnTransaction.id },
        update: returnTransaction,
        create: returnTransaction
      });
    }
    console.log(`✅ Imported ${exportData.returnTransactions.length} return transactions`);
    
    // 6. Import fines
    console.log('💰 Importing fines...');
    for (const fine of exportData.fines) {
      await prisma.fine.upsert({
        where: { id: fine.id },
        update: fine,
        create: fine
      });
    }
    console.log(`✅ Imported ${exportData.fines.length} fines`);
    
    // 7. Import book requests
    console.log('📝 Importing book requests...');
    for (const request of exportData.bookRequests) {
      await prisma.bookrequest.upsert({
        where: { id: request.id },
        update: request,
        create: request
      });
    }
    console.log(`✅ Imported ${exportData.bookRequests.length} book requests`);
    
    // 8. Import book reservations
    console.log('📅 Importing book reservations...');
    for (const reservation of exportData.bookReservations) {
      await prisma.bookreservation.upsert({
        where: { id: reservation.id },
        update: reservation,
        create: reservation
      });
    }
    console.log(`✅ Imported ${exportData.bookReservations.length} book reservations`);
    
    // 9. Import condition changes
    console.log('🔄 Importing condition changes...');
    for (const change of exportData.conditionChanges) {
      await prisma.conditionchange.upsert({
        where: { id: change.id },
        update: change,
        create: change
      });
    }
    console.log(`✅ Imported ${exportData.conditionChanges.length} condition changes`);
    
    // 10. Import lost/damaged reports
    console.log('⚠️ Importing lost/damaged reports...');
    for (const report of exportData.lostDamagedReports) {
      await prisma.lost_damaged_report.upsert({
        where: { id: report.id },
        update: report,
        create: report
      });
    }
    console.log(`✅ Imported ${exportData.lostDamagedReports.length} lost/damaged reports`);
    
    // 11. Import transaction logs
    console.log('📊 Importing transaction logs...');
    for (const log of exportData.transactionLogs) {
      await prisma.transaction_log.upsert({
        where: { id: log.id },
        update: log,
        create: log
      });
    }
    console.log(`✅ Imported ${exportData.transactionLogs.length} transaction logs`);
    
    console.log('🎉 All data imported successfully to Coolify database!');
    
  } catch (error) {
    console.error('❌ Error importing data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

importData();
