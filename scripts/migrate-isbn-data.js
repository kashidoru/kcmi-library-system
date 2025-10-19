// Data migration script for ISBN as primary key
// This script will be run after the schema migration to convert existing book IDs

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function migrateBookData() {
  try {
    console.log('Starting ISBN migration...');
    
    // Get all existing books
    const books = await prisma.book.findMany({
      select: {
        id: true,
        isbn: true,
        title: true
      }
    });
    
    console.log(`Found ${books.length} books to migrate`);
    
    for (const book of books) {
      if (book.isbn && book.isbn.trim() !== '') {
        // Book has ISBN - use ISBN as new ID
        console.log(`Migrating book "${book.title}" with ISBN: ${book.isbn}`);
        
        // Check if ISBN already exists as an ID
        const existingBookWithIsbnId = await prisma.book.findUnique({
          where: { id: book.isbn }
        });
        
        if (existingBookWithIsbnId) {
          console.log(`Warning: Book with ISBN ${book.isbn} already exists as ID. Skipping.`);
          continue;
        }
        
        // Update the book to use ISBN as ID
        await prisma.book.update({
          where: { id: book.id },
          data: {
            id: book.isbn,
            isbn: book.isbn,
            isSpecialBook: false
          }
        });
        
        console.log(`✓ Migrated book "${book.title}" to use ISBN as ID`);
      } else {
        // Book has no ISBN - create special book ID
        const specialId = `SPECIAL-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
        console.log(`Migrating book "${book.title}" without ISBN to special ID: ${specialId}`);
        
        await prisma.book.update({
          where: { id: book.id },
          data: {
            id: specialId,
            isbn: null,
            isSpecialBook: true,
            specialBookType: 'General' // Default type
          }
        });
        
        console.log(`✓ Migrated book "${book.title}" to special ID: ${specialId}`);
      }
    }
    
    console.log('ISBN migration completed successfully!');
    
  } catch (error) {
    console.error('Error during migration:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
migrateBookData()
  .then(() => {
    console.log('Migration script completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });
