const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkBookCopies() {
  try {
    console.log('🔍 Checking book copies...');

    const copies = await prisma.bookcopy.findMany({
      include: {
        book: {
          select: {
            title: true,
            author: true
          }
        }
      }
    });

    console.log(`📚 Found ${copies.length} book copies:`);
    
    copies.forEach((copy, index) => {
      console.log(`${index + 1}. ${copy.book.title} - Copy #${copy.copyNumber} - Status: ${copy.status} - Condition: ${copy.condition}`);
    });

    const availableCopies = copies.filter(copy => copy.status === 'AVAILABLE');
    console.log(`\n✅ Available copies: ${availableCopies.length}`);
    
    const borrowedCopies = copies.filter(copy => copy.status === 'BORROWED');
    console.log(`📖 Borrowed copies: ${borrowedCopies.length}`);

  } catch (error) {
    console.error('❌ Error checking book copies:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkBookCopies();
