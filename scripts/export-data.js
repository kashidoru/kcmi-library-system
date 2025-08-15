const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function exportData() {
  try {
    console.log('🔄 Exporting data from local database...');
    
    // Export all tables using correct model names
    const users = await prisma.user.findMany();
    const books = await prisma.book.findMany();
    const bookCopies = await prisma.bookcopy.findMany();
    const borrowTransactions = await prisma.borrowtransaction.findMany();
    const returnTransactions = await prisma.return_transaction.findMany();
    const fines = await prisma.fine.findMany();
    const bookRequests = await prisma.bookrequest.findMany();
    const bookReservations = await prisma.bookreservation.findMany();
    const conditionChanges = await prisma.conditionchange.findMany();
    const lostDamagedReports = await prisma.lost_damaged_report.findMany();
    const transactionLogs = await prisma.transaction_log.findMany();
    
    const exportData = {
      users,
      books,
      bookCopies,
      borrowTransactions,
      returnTransactions,
      fines,
      bookRequests,
      bookReservations,
      conditionChanges,
      lostDamagedReports,
      transactionLogs,
      exportDate: new Date().toISOString()
    };
    
    // Write to file
    const fs = require('fs');
    fs.writeFileSync('database-export.json', JSON.stringify(exportData, null, 2));
    
    console.log('✅ Data exported successfully to database-export.json');
    console.log(`📊 Exported ${users.length} users`);
    console.log(`📚 Exported ${books.length} books`);
    console.log(`📖 Exported ${bookCopies.length} book copies`);
    console.log(`📋 Exported ${borrowTransactions.length} borrow transactions`);
    console.log(`📤 Exported ${returnTransactions.length} return transactions`);
    console.log(`💰 Exported ${fines.length} fines`);
    console.log(`📝 Exported ${bookRequests.length} book requests`);
    console.log(`📅 Exported ${bookReservations.length} book reservations`);
    console.log(`🔄 Exported ${conditionChanges.length} condition changes`);
    console.log(`⚠️ Exported ${lostDamagedReports.length} lost/damaged reports`);
    console.log(`📊 Exported ${transactionLogs.length} transaction logs`);
    
  } catch (error) {
    console.error('❌ Error exporting data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

exportData();
