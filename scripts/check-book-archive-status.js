const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkBookArchiveStatus() {
  try {
    console.log('=== Checking Book Archive Status ===\n');

    // Get all books with their archive status
    const allBooks = await prisma.book.findMany({
      select: {
        id: true,
        title: true,
        isbn: true,
        isArchived: true,
        deletionDate: true,
        deletionReason: true,
        dateAdded: true,
        _count: {
          select: {
            bookcopy: true
          }
        }
      },
      orderBy: {
        dateAdded: 'desc'
      }
    });

    console.log(`Total books in database: ${allBooks.length}\n`);

    // Separate active and archived books
    const activeBooks = allBooks.filter(book => !book.isArchived);
    const archivedBooks = allBooks.filter(book => book.isArchived);

    console.log(`Active books: ${activeBooks.length}`);
    console.log(`Archived books: ${archivedBooks.length}\n`);

    // Show recent active books
    console.log('=== Recent Active Books ===');
    activeBooks.slice(0, 10).forEach(book => {
      console.log(`- ${book.title} (ISBN: ${book.isbn}) - ${book._count.bookcopy} copies`);
    });

    // Show archived books
    console.log('\n=== Archived Books ===');
    if (archivedBooks.length === 0) {
      console.log('No archived books found.');
    } else {
      archivedBooks.forEach(book => {
        console.log(`- ${book.title} (ISBN: ${book.isbn})`);
        console.log(`  Archived: ${book.deletionDate || 'No date'} - Reason: ${book.deletionReason || 'No reason'}`);
        console.log(`  Copies: ${book._count.bookcopy}`);
        console.log('');
      });
    }

    // Check for potential issues
    console.log('=== Potential Issues ===');
    
    // Books with deletion date but not archived
    const booksWithDeletionDateButNotArchived = allBooks.filter(book => 
      book.deletionDate && !book.isArchived
    );
    
    if (booksWithDeletionDateButNotArchived.length > 0) {
      console.log(`⚠️  ${booksWithDeletionDateButNotArchived.length} books have deletion date but are not archived:`);
      booksWithDeletionDateButNotArchived.forEach(book => {
        console.log(`  - ${book.title} (${book.deletionDate})`);
      });
    }

    // Books archived but no deletion date
    const booksArchivedButNoDate = archivedBooks.filter(book => !book.deletionDate);
    
    if (booksArchivedButNoDate.length > 0) {
      console.log(`⚠️  ${booksArchivedButNoDate.length} books are archived but have no deletion date:`);
      booksArchivedButNoDate.forEach(book => {
        console.log(`  - ${book.title}`);
      });
    }

    // Books with no copies
    const booksWithNoCopies = allBooks.filter(book => book._count.bookcopy === 0);
    
    if (booksWithNoCopies.length > 0) {
      console.log(`⚠️  ${booksWithNoCopies.length} books have no copies:`);
      booksWithNoCopies.forEach(book => {
        console.log(`  - ${book.title} (${book.isArchived ? 'ARCHIVED' : 'ACTIVE'})`);
      });
    }

    console.log('\n=== Summary ===');
    console.log(`Total books: ${allBooks.length}`);
    console.log(`Active books: ${activeBooks.length}`);
    console.log(`Archived books: ${archivedBooks.length}`);
    console.log(`Books with deletion date but not archived: ${booksWithDeletionDateButNotArchived.length}`);
    console.log(`Archived books without deletion date: ${booksArchivedButNoDate.length}`);
    console.log(`Books with no copies: ${booksWithNoCopies.length}`);

  } catch (error) {
    console.error('Error checking book archive status:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkBookArchiveStatus();
