const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixMissingCopies() {
  try {
    console.log('Starting to fix missing copies...');

    // Get all books that have totalCopies > 0
    const books = await prisma.book.findMany({
      where: {
        totalCopies: { gt: 0 },
        isArchived: false
      }
    });

    console.log(`Found ${books.length} books with totalCopies > 0`);

    for (const book of books) {
      // Check how many copies actually exist for this book
      const existingCopies = await prisma.bookcopy.findMany({
        where: { bookId: book.id }
      });

      console.log(`Book "${book.title}" (${book.id}): has ${book.totalCopies} totalCopies, but ${existingCopies.length} actual copies`);

      if (existingCopies.length === 0 && book.totalCopies > 0) {
        console.log(`Creating ${book.totalCopies} copies for book "${book.title}"...`);

        // Create the missing copies
        const copiesToCreate = Array.from({ length: book.totalCopies }, (_, index) => ({
          id: `cp_${Date.now()}_${index}_${Math.random().toString(36).slice(2,6)}`,
          bookId: book.id,
          copyNumber: index + 1,
          condition: book.condition,
          status: 'AVAILABLE',
          location: book.shelfLocation,
          dateAcquired: new Date(),
          lastUpdated: new Date(),
        }));

        // Create all copies
        const createdCopies = await Promise.all(
          copiesToCreate.map(copyData => 
            prisma.bookcopy.create({
              data: copyData,
            })
          )
        );

        console.log(`Created ${createdCopies.length} copies for book "${book.title}"`);
      }
    }

    console.log('Finished fixing missing copies');
  } catch (error) {
    console.error('Error fixing missing copies:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
fixMissingCopies();
