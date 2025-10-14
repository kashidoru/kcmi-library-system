const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createOverdueBook() {
  try {
    console.log('🔍 Looking for student: Sieg S Jamora');
    
    // Find the student
    const student = await prisma.user.findFirst({
      where: {
        OR: [
          { firstName: { contains: 'Sieg' } },
          { lastName: { contains: 'Jamora' } }
        ],
        role: 'STUDENT'
      }
    });

    if (!student) {
      console.log('❌ Student "Sieg S Jamora" not found');
      console.log('📝 Available students:');
      const allStudents = await prisma.user.findMany({
        where: { role: 'STUDENT' },
        select: { id: true, firstName: true, lastName: true, email: true }
      });
      allStudents.forEach(s => {
        console.log(`   - ${s.firstName} ${s.lastName} (${s.email})`);
      });
      return;
    }

    console.log(`✅ Found student: ${student.firstName} ${student.lastName} (ID: ${student.id})`);

    // Find an available book to borrow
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
      console.log('❌ No available books found');
      return;
    }

    const bookCopy = availableBook.bookcopy[0];
    console.log(`📚 Found available book: "${availableBook.title}" (Copy ID: ${bookCopy.id})`);

    // Create a borrow transaction with 5 days overdue
    const borrowDate = new Date();
    borrowDate.setDate(borrowDate.getDate() - 10); // Borrowed 10 days ago
    
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() - 5); // Due 5 days ago (5 days overdue)

    const borrowTransaction = await prisma.borrowtransaction.create({
      data: {
        id: `bt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: student.id,
        bookId: availableBook.id,
        bookCopyId: bookCopy.id,
        borrowDate: borrowDate,
        dueDate: dueDate,
        status: 'ACTIVE',
        initialCondition: 'GOOD',
        notes: 'Book borrowed for overdue testing'
      }
    });

    // Update the book copy status to BORROWED
    await prisma.bookcopy.update({
      where: { id: bookCopy.id },
      data: { status: 'BORROWED' }
    });

    console.log('✅ Created overdue borrow transaction:');
    console.log(`   - Transaction ID: ${borrowTransaction.id}`);
    console.log(`   - Student: ${student.firstName} ${student.lastName}`);
    console.log(`   - Book: "${availableBook.title}"`);
    console.log(`   - Book Copy ID: ${bookCopy.id}`);
    console.log(`   - Borrowed: ${borrowDate.toLocaleDateString()}`);
    console.log(`   - Due Date: ${dueDate.toLocaleDateString()}`);
    console.log(`   - Days Overdue: 5 days`);
    console.log(`   - Status: ACTIVE`);

    // Calculate fine amount (assuming 1 peso per day)
    const daysOverdue = Math.ceil((new Date() - dueDate) / (1000 * 60 * 60 * 24));
    const fineAmount = daysOverdue * 1.00;
    
    console.log(`💰 Fine Amount: ₱${fineAmount.toFixed(2)} (₱1.00 per day × ${daysOverdue} days)`);

    // Create a fine record
    const fine = await prisma.fine.create({
      data: {
        id: `fine_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: student.id,
        transactionId: borrowTransaction.id,
        amount: fineAmount,
        amountDue: fineAmount,
        fineType: 'Overdue fine',
        daysOverdue: daysOverdue,
        status: 'UNPAID',
        notes: `Overdue fine for "${availableBook.title}" - ${daysOverdue} days overdue`
      }
    });

    console.log(`💰 Created fine record: ID ${fine.id}, Amount: ₱${fineAmount.toFixed(2)}`);

  } catch (error) {
    console.error('❌ Error creating overdue book:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
createOverdueBook();
