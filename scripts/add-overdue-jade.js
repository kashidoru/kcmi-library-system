const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function addOverdueBook() {
  try {
    console.log('🔍 Looking for Jade Arcenal...');
    
    // Find Jade Arcenal
    const user = await prisma.user.findFirst({
      where: {
        firstName: 'Jade',
        lastName: 'Arcenal'
      }
    });

    if (!user) {
      console.error('❌ User Jade Arcenal not found');
      console.log('📝 Available users:');
      const allUsers = await prisma.user.findMany({
        select: { id: true, firstName: true, lastName: true, email: true }
      });
      allUsers.forEach(u => {
        console.log(`   - ${u.firstName} ${u.lastName} (${u.email})`);
      });
      return;
    }

    console.log(`✅ Found user: ${user.firstName} ${user.lastName} - ID: ${user.id}`);

    // Find an available book copy
    const availableBook = await prisma.book.findFirst({
      where: {
        bookcopy: {
          some: {
            status: 'AVAILABLE'
          }
        }
      },
      include: {
        bookcopy: {
          where: {
            status: 'AVAILABLE'
          },
          take: 1
        }
      }
    });

    if (!availableBook) {
      console.error('❌ No available books found');
      return;
    }

    const bookCopy = availableBook.bookcopy[0];
    console.log(`✅ Found available book: "${availableBook.title}" - Copy: ${bookCopy.copyNumber}`);

    // Calculate dates
    const today = new Date();
    const borrowDate = new Date();
    borrowDate.setDate(today.getDate() - 10); // Borrowed 10 days ago
    
    const dueDate = new Date();
    dueDate.setDate(today.getDate() - 3); // Due 3 days ago (overdue by 3 days)

    console.log(`📅 Borrow Date: ${borrowDate.toLocaleDateString()}`);
    console.log(`📅 Due Date: ${dueDate.toLocaleDateString()}`);
    console.log(`📅 Days Overdue: 3`);

    // Create borrow transaction
    const transaction = await prisma.borrowtransaction.create({
      data: {
        id: `borrow_overdue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: user.id,
        bookId: availableBook.id,
        bookCopyId: bookCopy.id,
        borrowDate: borrowDate,
        dueDate: dueDate,
        initialCondition: bookCopy.condition || 'GOOD',
        librarianId: null // System generated
      }
    });

    console.log(`✅ Borrow transaction created: ${transaction.id}`);

    // Update book copy status to BORROWED
    await prisma.bookcopy.update({
      where: { id: bookCopy.id },
      data: { status: 'BORROWED' }
    });

    console.log('✅ Book copy status updated to BORROWED');

    // Calculate fine amount (₱5 per day)
    const daysOverdue = 3;
    const finePerDay = 5;
    const totalFine = daysOverdue * finePerDay;

    // Create a fine for the overdue book
    const fine = await prisma.fine.create({
      data: {
        id: `fine_overdue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: user.id,
        transactionId: transaction.id,
        amount: totalFine,
        amountDue: totalFine,
        fineType: 'OVERDUE',
        daysOverdue: daysOverdue,
        notes: `Overdue fine: ${daysOverdue} days x ₱${finePerDay} per day`,
        dateIssued: today,
        status: 'UNPAID'
      }
    });

    console.log(`✅ Fine created: ${fine.id}`);
    console.log(`💰 Fine Amount: ₱${totalFine}`);

    console.log('\n✨ SUCCESS! Created overdue book for Jade Arcenal:');
    console.log(`   Book: "${availableBook.title}"`);
    console.log(`   Copy Number: ${bookCopy.copyNumber}`);
    console.log(`   Borrowed: ${borrowDate.toLocaleDateString()}`);
    console.log(`   Due: ${dueDate.toLocaleDateString()}`);
    console.log(`   Days Overdue: 3`);
    console.log(`   Fine: ₱${totalFine}`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

addOverdueBook();

