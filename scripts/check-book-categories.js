const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkBookCategories() {
  try {
    console.log('Checking book categories in database...\n');

    // Get all books
    const books = await prisma.book.findMany({
      where: {
        isArchived: false
      },
      select: {
        id: true,
        title: true,
        category: true,
        ddcClassification: true,
        callNumber: true,
        shelfLocation: true,
        edition: true,
        pages: true
      }
    });

    console.log(`Found ${books.length} active books\n`);

    // Check for missing information
    const missingCategory = books.filter(book => !book.category || book.category.trim() === '');
    const missingDDC = books.filter(book => !book.ddcClassification || book.ddcClassification.trim() === '');
    const missingCallNumber = books.filter(book => !book.callNumber || book.callNumber.trim() === '');
    const missingLocation = books.filter(book => !book.shelfLocation || book.shelfLocation.trim() === '');
    const missingEdition = books.filter(book => !book.edition || book.edition.trim() === '');
    const missingPages = books.filter(book => !book.pages || book.pages === 0);

    console.log('=== MISSING INFORMATION SUMMARY ===');
    console.log(`Books missing category: ${missingCategory.length}`);
    console.log(`Books missing DDC: ${missingDDC.length}`);
    console.log(`Books missing call number: ${missingCallNumber.length}`);
    console.log(`Books missing shelf location: ${missingLocation.length}`);
    console.log(`Books missing edition: ${missingEdition.length}`);
    console.log(`Books missing pages: ${missingPages.length}\n`);

    if (missingCategory.length > 0) {
      console.log('=== BOOKS MISSING CATEGORY ===');
      missingCategory.forEach(book => {
        console.log(`- ${book.title} (ID: ${book.id})`);
      });
      console.log();
    }

    if (missingDDC.length > 0) {
      console.log('=== BOOKS MISSING DDC CLASSIFICATION ===');
      missingDDC.forEach(book => {
        console.log(`- ${book.title} (ID: ${book.id})`);
      });
      console.log();
    }

    if (missingCallNumber.length > 0) {
      console.log('=== BOOKS MISSING CALL NUMBER ===');
      missingCallNumber.forEach(book => {
        console.log(`- ${book.title} (ID: ${book.id})`);
      });
      console.log();
    }

    if (missingLocation.length > 0) {
      console.log('=== BOOKS MISSING SHELF LOCATION ===');
      missingLocation.forEach(book => {
        console.log(`- ${book.title} (ID: ${book.id})`);
      });
      console.log();
    }

    // Show sample of complete books
    const completeBooks = books.filter(book => 
      book.category && book.category.trim() !== '' &&
      book.ddcClassification && book.ddcClassification.trim() !== '' &&
      book.callNumber && book.callNumber.trim() !== '' &&
      book.shelfLocation && book.shelfLocation.trim() !== '' &&
      book.edition && book.edition.trim() !== '' &&
      book.pages && book.pages > 0
    );

    console.log(`=== COMPLETE BOOKS: ${completeBooks.length} ===`);
    if (completeBooks.length > 0) {
      completeBooks.slice(0, 5).forEach(book => {
        console.log(`✓ ${book.title}`);
        console.log(`  Category: ${book.category}`);
        console.log(`  DDC: ${book.ddcClassification}`);
        console.log(`  Call Number: ${book.callNumber}`);
        console.log(`  Location: ${book.shelfLocation}`);
        console.log(`  Edition: ${book.edition}`);
        console.log(`  Pages: ${book.pages}`);
        console.log();
      });
    }

  } catch (error) {
    console.error('Error checking book categories:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkBookCategories();
