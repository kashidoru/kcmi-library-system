const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkBookCopies() {
  try {
    console.log('Checking book copies in database...\n');

    // Get all books with their copies
    const books = await prisma.book.findMany({
      where: {
        isArchived: false
      },
      include: {
        bookcopy: {
          where: {
            status: { not: 'LOST' }
          }
        }
      }
    });

    console.log(`Found ${books.length} active books\n`);

    books.forEach(book => {
      console.log(`📚 ${book.title}`);
      console.log(`   ID: ${book.id}`);
      console.log(`   Category: ${book.category}`);
      console.log(`   Copies: ${book.bookcopy.length}`);
      
      if (book.bookcopy.length > 0) {
        book.bookcopy.forEach(copy => {
          console.log(`   - Copy #${copy.copyNumber}: ${copy.status} (${copy.condition})`);
        });
      } else {
        console.log(`   - No copies found`);
      }
      console.log();
    });

    // Check total copies vs bookcopy count
    const totalCopiesInBook = books.reduce((sum, book) => sum + book.totalCopies, 0);
    const totalCopiesInBookcopy = books.reduce((sum, book) => sum + book.bookcopy.length, 0);

    console.log('=== COPY COUNT SUMMARY ===');
    console.log(`Total copies in book.totalCopies: ${totalCopiesInBook}`);
    console.log(`Total copies in bookcopy table: ${totalCopiesInBookcopy}`);
    console.log(`Difference: ${totalCopiesInBook - totalCopiesInBookcopy}`);

  } catch (error) {
    console.error('Error checking book copies:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkBookCopies();
