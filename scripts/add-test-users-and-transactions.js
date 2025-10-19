const { PrismaClient } = require('@prisma/client');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Starting to add test users and transactions...');

  try {
    // Check if test users already exist
    const existingTestUsers = await prisma.user.findMany({
      where: {
        OR: [
          { idNumber: 'STU001' },
          { idNumber: 'STU002' },
          { idNumber: 'STU003' },
          { idNumber: 'TCH001' }
        ]
      }
    });

    if (existingTestUsers.length > 0) {
      console.log('⚠️  Test users already exist. Skipping user creation to avoid duplicates.');
      console.log('Found existing users:', existingTestUsers.map(u => `${u.firstName} ${u.lastName} (${u.idNumber})`));
      
      // Get existing users for transactions
      const student1 = existingTestUsers.find(u => u.idNumber === 'STU001');
      const student2 = existingTestUsers.find(u => u.idNumber === 'STU002');
      const student3 = existingTestUsers.find(u => u.idNumber === 'STU003');
      const teacher = existingTestUsers.find(u => u.idNumber === 'TCH001');

      if (!student1 || !student2 || !student3 || !teacher) {
        console.log('❌ Some test users are missing. Please clean up existing data first.');
        return;
      }

      // Check for existing transactions
      const existingTransactions = await prisma.borrowtransaction.findMany({
        where: {
          OR: [
            { userId: student1.id },
            { userId: student2.id },
            { userId: student3.id }
          ]
        }
      });

      if (existingTransactions.length > 0) {
        console.log('⚠️  Borrow transactions already exist for test users. Skipping to avoid duplicates.');
        console.log('Found existing transactions:', existingTransactions.length);
        return;
      }

      // Use existing users for creating transactions
      const createdStudents = [student1, student2, student3];
      const createdTeacher = teacher;
      
      console.log('✅ Using existing test users for transactions...');
      await createTransactions(createdStudents, createdTeacher);
      return;
    }

    // Create 3 students
    const students = [
      {
        id: uuidv4(),
        idNumber: 'STU001',
        email: 'student1@test.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'STUDENT',
        status: 'ACTIVE',
        passwordHash: '$2b$10$example.hash.here', // This would be hashed in real scenario
        preApprovedByLibrarian: true,
        emailVerifiedAt: new Date(),
        dateCreated: new Date()
      },
      {
        id: uuidv4(),
        idNumber: 'STU002',
        email: 'student2@test.com',
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'STUDENT',
        status: 'ACTIVE',
        passwordHash: '$2b$10$example.hash.here',
        preApprovedByLibrarian: true,
        emailVerifiedAt: new Date(),
        dateCreated: new Date()
      },
      {
        id: uuidv4(),
        idNumber: 'STU003',
        email: 'student3@test.com',
        firstName: 'Mike',
        lastName: 'Johnson',
        role: 'STUDENT',
        status: 'ACTIVE',
        passwordHash: '$2b$10$example.hash.here',
        preApprovedByLibrarian: true,
        emailVerifiedAt: new Date(),
        dateCreated: new Date()
      }
    ];

    // Create 1 teacher
    const teacher = {
      id: uuidv4(),
      idNumber: 'TCH001',
      email: 'teacher1@test.com',
      firstName: 'Dr. Sarah',
      lastName: 'Wilson',
      role: 'TEACHER',
      status: 'ACTIVE',
      passwordHash: '$2b$10$example.hash.here',
      preApprovedByLibrarian: true,
      emailVerifiedAt: new Date(),
      dateCreated: new Date()
    };

    // Create all users
    console.log('👥 Creating users...');
    const createdStudents = [];
    for (const student of students) {
      const createdStudent = await prisma.user.upsert({
        where: { email: student.email },
        update: student,
        create: student
      });
      createdStudents.push(createdStudent);
      console.log(`✅ Created student: ${createdStudent.firstName} ${createdStudent.lastName} (${createdStudent.idNumber})`);
    }

    const createdTeacher = await prisma.user.upsert({
      where: { email: teacher.email },
      update: teacher,
      create: teacher
    });
    console.log(`✅ Created teacher: ${createdTeacher.firstName} ${createdTeacher.lastName} (${createdTeacher.idNumber})`);

    // Create transactions
    await createTransactions(createdStudents, createdTeacher);

  } catch (error) {
    console.error('❌ Error creating test data:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

async function createTransactions(createdStudents, createdTeacher) {
  try {
    // Get available book copies
    const existingBooks = await prisma.book.findMany({
      include: {
        bookcopy: {
          where: {
            status: 'AVAILABLE'
          }
        }
      },
      take: 10
    });

    if (existingBooks.length < 6) {
      console.log('❌ Not enough books with available copies. Please add more books first.');
      return;
    }

    const book1 = existingBooks[0];
    const book2 = existingBooks[1];
    const book3 = existingBooks[2];
    const book4 = existingBooks[3];

    const copy1 = book1.bookcopy[0];
    const copy2 = book2.bookcopy[0];
    const copy3 = book3.bookcopy[0];
    const copy4 = book4.bookcopy[0];

    console.log('📖 Creating borrowing transactions...');

    // Student 1: 4 days overdue and 1 day overdue
    const today = new Date();
    const fourDaysAgo = new Date(today);
    fourDaysAgo.setDate(today.getDate() - 18); // 4 days overdue (14 days + 4)
    
    const oneDayAgo = new Date(today);
    oneDayAgo.setDate(today.getDate() - 15); // 1 day overdue (14 days + 1)

    const dueDate1 = new Date(fourDaysAgo);
    dueDate1.setDate(fourDaysAgo.getDate() + 14); // Due date was 14 days after borrow

    const dueDate2 = new Date(oneDayAgo);
    dueDate2.setDate(oneDayAgo.getDate() + 14); // Due date was 14 days after borrow

    // Create borrow transactions for Student 1
    const borrow1 = await prisma.borrowtransaction.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[0].id,
        bookId: book1.id,
        bookCopyId: copy1.id,
        borrowDate: fourDaysAgo,
        dueDate: dueDate1,
        status: 'ACTIVE',
        initialCondition: 'GOOD'
      }
    });

    const borrow2 = await prisma.borrowtransaction.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[0].id,
        bookId: book2.id,
        bookCopyId: copy2.id,
        borrowDate: oneDayAgo,
        dueDate: dueDate2,
        status: 'ACTIVE',
        initialCondition: 'EXCELLENT'
      }
    });

    // Update book copies to BORROWED
    await prisma.bookcopy.update({
      where: { id: copy1.id },
      data: { status: 'BORROWED' }
    });

    await prisma.bookcopy.update({
      where: { id: copy2.id },
      data: { status: 'BORROWED' }
    });

    console.log(`✅ Student 1 (${createdStudents[0].firstName}): 4 days overdue (${book1.title}) and 1 day overdue (${book2.title})`);

    // Student 2: 25 days overdue and 26 days overdue
    const twentyFiveDaysAgo = new Date(today);
    twentyFiveDaysAgo.setDate(today.getDate() - 39); // 25 days overdue (14 days + 25)

    const twentySixDaysAgo = new Date(today);
    twentySixDaysAgo.setDate(today.getDate() - 40); // 26 days overdue (14 days + 26)

    const dueDate3 = new Date(twentyFiveDaysAgo);
    dueDate3.setDate(twentyFiveDaysAgo.getDate() + 14);

    const dueDate4 = new Date(twentySixDaysAgo);
    dueDate4.setDate(twentySixDaysAgo.getDate() + 14);

    // Create borrow transactions for Student 2
    const borrow3 = await prisma.borrowtransaction.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[1].id,
        bookId: book3.id,
        bookCopyId: copy3.id,
        borrowDate: twentyFiveDaysAgo,
        dueDate: dueDate3,
        status: 'ACTIVE',
        initialCondition: 'FAIR'
      }
    });

    const borrow4 = await prisma.borrowtransaction.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[1].id,
        bookId: book4.id,
        bookCopyId: copy4.id,
        borrowDate: twentySixDaysAgo,
        dueDate: dueDate4,
        status: 'ACTIVE',
        initialCondition: 'POOR'
      }
    });

    // Update book copies to BORROWED
    await prisma.bookcopy.update({
      where: { id: copy3.id },
      data: { status: 'BORROWED' }
    });

    await prisma.bookcopy.update({
      where: { id: copy4.id },
      data: { status: 'BORROWED' }
    });

    console.log(`✅ Student 2 (${createdStudents[1].firstName}): 25 days overdue (${book3.title}) and 26 days overdue (${book4.title})`);

    // Student 3: Report lost book and damaged book
    // First, create borrow transactions for the books that will be reported as lost/damaged
    const borrowDate5 = new Date(today);
    borrowDate5.setDate(today.getDate() - 10);

    const borrowDate6 = new Date(today);
    borrowDate6.setDate(today.getDate() - 8);

    // Get additional book copies for lost/damaged reports
    const book5 = existingBooks[4];
    const book6 = existingBooks[5];
    const copy5 = book5.bookcopy[0];
    const copy6 = book6.bookcopy[0];

    const borrow5 = await prisma.borrowtransaction.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[2].id,
        bookId: book5.id,
        bookCopyId: copy5.id,
        borrowDate: borrowDate5,
        dueDate: new Date(borrowDate5.getTime() + 14 * 24 * 60 * 60 * 1000),
        status: 'ACTIVE',
        initialCondition: 'GOOD'
      }
    });

    const borrow6 = await prisma.borrowtransaction.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[2].id,
        bookId: book6.id,
        bookCopyId: copy6.id,
        borrowDate: borrowDate6,
        dueDate: new Date(borrowDate6.getTime() + 14 * 24 * 60 * 60 * 1000),
        status: 'ACTIVE',
        initialCondition: 'EXCELLENT'
      }
    });

    // Update book copies to BORROWED
    await prisma.bookcopy.update({
      where: { id: copy5.id },
      data: { status: 'BORROWED' }
    });

    await prisma.bookcopy.update({
      where: { id: copy6.id },
      data: { status: 'BORROWED' }
    });

    // Create lost book report
    const lostReport = await prisma.lost_damaged_report.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[2].id,
        bookId: book5.id,
        bookCopyId: copy5.id,
        transactionId: borrow5.id,
        reportType: 'LOST',
        reportDate: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        reportedBy: 'BORROWER',
        description: 'Book was lost during commute to school',
        status: 'PENDING',
        replacementCost: 500.00,
        fineAmount: 500.00
      }
    });

    // Create damaged book report
    const damagedReport = await prisma.lost_damaged_report.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[2].id,
        bookId: book6.id,
        bookCopyId: copy6.id,
        transactionId: borrow6.id,
        reportType: 'DAMAGED',
        reportDate: new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        reportedBy: 'BORROWER',
        description: 'Book pages got wet and damaged',
        status: 'PENDING',
        replacementCost: 300.00,
        fineAmount: 300.00
      }
    });

    console.log(`✅ Student 3 (${createdStudents[2].firstName}): Reported lost book (${book5.title}) and damaged book (${book6.title})`);

    // Teacher: Request a new book
    const bookRequest = await prisma.bookrequest.create({
      data: {
        id: uuidv4(),
        userId: createdTeacher.id,
        bookTitle: 'Advanced Mathematics for Engineering Students',
        author: 'Dr. Robert Brown',
        isbn: '978-1234567890',
        publisher: 'Academic Press',
        edition: '3rd Edition',
        estimatedPrice: 1200.00,
        justification: 'Required for advanced engineering mathematics course',
        priority: 'HIGH',
        status: 'PENDING',
        dateRequested: new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        notes: 'This book is essential for the advanced mathematics curriculum'
      }
    });

    console.log(`✅ Teacher (${createdTeacher.firstName}): Requested new book "${bookRequest.bookTitle}"`);

    // Create fines for overdue books
    console.log('💰 Creating fines for overdue books...');

    // Fine for Student 1 - 4 days overdue (₱2 + 3 days × ₱1 = ₱5)
    const fine1 = await prisma.fine.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[0].id,
        transactionId: borrow1.id,
        amount: 5.00,
        amountDue: 5.00,
        fineType: 'Overdue fine',
        daysOverdue: 4,
        status: 'UNPAID',
        dateIssued: new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
      }
    });

    // Fine for Student 1 - 1 day overdue (₱2)
    const fine2 = await prisma.fine.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[0].id,
        transactionId: borrow2.id,
        amount: 2.00,
        amountDue: 2.00,
        fineType: 'Overdue fine',
        daysOverdue: 1,
        status: 'UNPAID',
        dateIssued: new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000)
      }
    });

    // Fine for Student 2 - 25 days overdue (₱2 + 24 days × ₱1 = ₱26)
    const fine3 = await prisma.fine.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[1].id,
        transactionId: borrow3.id,
        amount: 26.00,
        amountDue: 26.00,
        fineType: 'Overdue fine',
        daysOverdue: 25,
        status: 'UNPAID',
        dateIssued: new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000)
      }
    });

    // Fine for Student 2 - 26 days overdue (₱2 + 24 days × ₱1 + 1 day × ₱25 = ₱51)
    const fine4 = await prisma.fine.create({
      data: {
        id: uuidv4(),
        userId: createdStudents[1].id,
        transactionId: borrow4.id,
        amount: 51.00,
        amountDue: 51.00,
        fineType: 'Overdue fine',
        daysOverdue: 26,
        status: 'UNPAID',
        dateIssued: new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000)
      }
    });

    console.log('✅ Created fines for all overdue books');

    // Update book available copies count
    console.log('📊 Updating book available copies...');
    for (const book of [book1, book2, book3, book4, book5, book6]) {
      const availableCopies = await prisma.bookcopy.count({
        where: {
          bookId: book.id,
          status: 'AVAILABLE'
        }
      });

      await prisma.book.update({
        where: { id: book.id },
        data: { availableCopies: availableCopies }
      });
    }

    console.log('✅ Updated book available copies count');

    console.log('\n🎉 Test data creation completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`👥 Created 3 students and 1 teacher`);
    console.log(`📚 Student 1: 4 days overdue (₱5) + 1 day overdue (₱2)`);
    console.log(`📚 Student 2: 25 days overdue (₱26) + 26 days overdue (₱51)`);
    console.log(`📚 Student 3: Lost book report + Damaged book report`);
    console.log(`📚 Teacher: New book request`);
    console.log(`💰 Total fines created: ₱84`);

  } catch (error) {
    console.error('❌ Error creating transactions:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error('❌ Script failed:', e);
    process.exit(1);
  });
