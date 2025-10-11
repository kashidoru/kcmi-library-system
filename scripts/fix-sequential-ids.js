const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixSequentialIds() {
  try {
    console.log('🔧 Starting sequential ID fix...\n');

    // Get all books and sort by creation date
    const books = await prisma.book.findMany({
      orderBy: { dateAdded: 'asc' }
    });

    console.log(`📚 Found ${books.length} books to renumber`);

    // Renumber books with sequential IDs
    for (let i = 0; i < books.length; i++) {
      const book = books[i];
      const newBookId = `bk${String(i + 1).padStart(3, '0')}`;
      
      if (book.id !== newBookId) {
        console.log(`📖 Renumbering book: ${book.id} → ${newBookId} (${book.title})`);
        
        // Update book ID
        await prisma.book.update({
          where: { id: book.id },
          data: { id: newBookId }
        });

        // Update all related records
        await prisma.bookcopy.updateMany({
          where: { bookId: book.id },
          data: { bookId: newBookId }
        });

        await prisma.bookreservation.updateMany({
          where: { bookId: book.id },
          data: { bookId: newBookId }
        });

        await prisma.borrowrequest.updateMany({
          where: { bookId: book.id },
          data: { bookId: newBookId }
        });

        await prisma.borrowtransaction.updateMany({
          where: { bookId: book.id },
          data: { bookId: newBookId }
        });

        await prisma.return_transaction.updateMany({
          where: { bookId: book.id },
          data: { bookId: newBookId }
        });

        await prisma.lost_damaged_report.updateMany({
          where: { bookId: book.id },
          data: { bookId: newBookId }
        });
      }
    }

    // Get all copies and sort by creation date
    const copies = await prisma.bookcopy.findMany({
      orderBy: { dateAcquired: 'asc' }
    });

    console.log(`\n📖 Found ${copies.length} copies to renumber`);

    // Renumber copies with sequential IDs
    for (let i = 0; i < copies.length; i++) {
      const copy = copies[i];
      const newCopyId = `cp${String(i + 1).padStart(3, '0')}`;
      
      if (copy.id !== newCopyId) {
        console.log(`📄 Renumbering copy: ${copy.id} → ${newCopyId}`);
        
        // Update copy ID
        await prisma.bookcopy.update({
          where: { id: copy.id },
          data: { id: newCopyId }
        });

        // Update all related records
        await prisma.borrowtransaction.updateMany({
          where: { bookCopyId: copy.id },
          data: { bookCopyId: newCopyId }
        });

        await prisma.return_transaction.updateMany({
          where: { bookCopyId: copy.id },
          data: { bookCopyId: newCopyId }
        });

        await prisma.conditionchange.updateMany({
          where: { bookCopyId: copy.id },
          data: { bookCopyId: newCopyId }
        });

        await prisma.lost_damaged_report.updateMany({
          where: { bookCopyId: copy.id },
          data: { bookCopyId: newCopyId }
        });

        // Note: bookreservation doesn't have bookCopyId field
      }
    }

    console.log('\n✅ Sequential ID fix completed successfully!');
    console.log(`📚 Books: bk001 - bk${String(books.length).padStart(3, '0')}`);
    console.log(`📖 Copies: cp001 - cp${String(copies.length).padStart(3, '0')}`);

  } catch (error) {
    console.error('❌ Error fixing sequential IDs:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixSequentialIds();
