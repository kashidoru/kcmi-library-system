const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createTestData() {
  try {
    console.log('🚀 Starting test data creation...');

    // Generate unique timestamps for unique emails
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);

    // 1. Create 3 Students
    const students = await Promise.all([
      prisma.user.create({
        data: {
          id: `student_${timestamp}_1`,
          firstName: 'John',
          middleInitial: 'A',
          lastName: 'Doe',
          email: `john.doe.${timestamp}@student.com`,
          role: 'STUDENT',
          status: 'ACTIVE',
          academicLevelType: 'UNDERGRADUATE',
          gradeLevel: '3rd Year',
          course: 'Computer Science',
          studentPhoto: 'default_student.jpg',
          idPhotoApproved: true,
          studentPhotoApproved: true
        }
      }),
      prisma.user.create({
        data: {
          id: `student_${timestamp}_2`,
          firstName: 'Jane',
          middleInitial: 'B',
          lastName: 'Smith',
          email: `jane.smith.${timestamp}@student.com`,
          role: 'STUDENT',
          status: 'ACTIVE',
          academicLevelType: 'UNDERGRADUATE',
          gradeLevel: '2nd Year',
          course: 'Information Technology',
          studentPhoto: 'default_student.jpg',
          idPhotoApproved: true,
          studentPhotoApproved: true
        }
      }),
      prisma.user.create({
        data: {
          id: `student_${timestamp}_3`,
          firstName: 'Mike',
          middleInitial: 'C',
          lastName: 'Johnson',
          email: `mike.johnson.${timestamp}@student.com`,
          role: 'STUDENT',
          status: 'ACTIVE',
          academicLevelType: 'UNDERGRADUATE',
          gradeLevel: '1st Year',
          course: 'Engineering',
          studentPhoto: 'default_student.jpg',
          idPhotoApproved: true,
          studentPhotoApproved: true
        }
      })
    ]);

    console.log('✅ Created 3 students');

    // 2. Create 1 Teacher
    const teacher = await prisma.user.create({
      data: {
        id: `teacher_${timestamp}`,
        firstName: 'Dr. Sarah',
        middleInitial: 'D',
        lastName: 'Wilson',
        email: `sarah.wilson.${timestamp}@teacher.com`,
        role: 'TEACHER',
        status: 'ACTIVE',
        department: 'Computer Science',
        librarianRole: 'FACULTY',
        studentPhoto: 'default_teacher.jpg',
        idPhotoApproved: true,
        studentPhotoApproved: true
      }
    });

    console.log('✅ Created 1 teacher');

    // 3. Create books for the scenarios
    const books = await Promise.all([
      // Books for student 1 (reported as lost/damaged)
      prisma.book.create({
        data: {
          id: `book_lost_${timestamp}`,
          title: 'Advanced Programming Concepts',
          author: 'Robert Martin',
          isbn: `978-0132350884-${timestamp}`,
          availableCopies: 0,
          totalCopies: 1,
          shelfLocation: 'CS-001',
          courseProgram: 'Computer Science'
        }
      }),
      prisma.book.create({
        data: {
          id: `book_damaged_${timestamp}`,
          title: 'Data Structures and Algorithms',
          author: 'Thomas Cormen',
          isbn: `978-0262033848-${timestamp}`,
          availableCopies: 0,
          totalCopies: 1,
          shelfLocation: 'CS-002',
          courseProgram: 'Computer Science'
        }
      }),
      // Books for student 2 (overdue)
      prisma.book.create({
        data: {
          id: `book_overdue1_${timestamp}`,
          title: 'Database Systems',
          author: 'Raghu Ramakrishnan',
          isbn: `978-0072465631-${timestamp}`,
          availableCopies: 0,
          totalCopies: 1,
          shelfLocation: 'CS-003',
          courseProgram: 'Information Technology'
        }
      }),
      prisma.book.create({
        data: {
          id: `book_overdue2_${timestamp}`,
          title: 'Operating Systems',
          author: 'Abraham Silberschatz',
          isbn: `978-1118063330-${timestamp}`,
          availableCopies: 0,
          totalCopies: 1,
          shelfLocation: 'CS-004',
          courseProgram: 'Information Technology'
        }
      }),
      // Books for teacher requests
      prisma.book.create({
        data: {
          id: `book_request1_${timestamp}`,
          title: 'Machine Learning: A Probabilistic Perspective',
          author: 'Kevin Murphy',
          isbn: `978-0262018029-${timestamp}`,
          availableCopies: 0,
          totalCopies: 0,
          shelfLocation: 'CS-005',
          courseProgram: 'Computer Science'
        }
      }),
      prisma.book.create({
        data: {
          id: `book_request2_${timestamp}`,
          title: 'Artificial Intelligence: A Modern Approach',
          author: 'Stuart Russell',
          isbn: `978-0136042594-${timestamp}`,
          availableCopies: 0,
          totalCopies: 0,
          shelfLocation: 'CS-006',
          courseProgram: 'Computer Science'
        }
      })
    ]);

    console.log('✅ Created 6 books');

    // 4. Create book copies
    const bookCopies = await Promise.all([
      // Copies for student 1 (lost and damaged)
      prisma.bookcopy.create({
        data: {
          id: `copy_lost_${timestamp}`,
          bookId: books[0].id,
          copyNumber: 1,
          status: 'LOST',
          condition: 'LOST',
          shelfLocation: 'CS-001'
        }
      }),
      prisma.bookcopy.create({
        data: {
          id: `copy_damaged_${timestamp}`,
          bookId: books[1].id,
          copyNumber: 1,
          status: 'DAMAGED',
          condition: 'DAMAGED',
          shelfLocation: 'CS-002'
        }
      }),
      // Copies for student 2 (overdue)
      prisma.bookcopy.create({
        data: {
          id: `copy_overdue1_${timestamp}`,
          bookId: books[2].id,
          copyNumber: 1,
          status: 'BORROWED',
          condition: 'GOOD',
          shelfLocation: 'CS-003'
        }
      }),
      prisma.bookcopy.create({
        data: {
          id: `copy_overdue2_${timestamp}`,
          bookId: books[3].id,
          copyNumber: 1,
          status: 'BORROWED',
          condition: 'GOOD',
          shelfLocation: 'CS-004'
        }
      })
    ]);

    console.log('✅ Created 4 book copies');

    // 5. Create borrow transactions for student 1 (reported books)
    const borrowDate1 = new Date();
    borrowDate1.setDate(borrowDate1.getDate() - 30); // 30 days ago

    const borrowTransactions1 = await Promise.all([
      prisma.borrowtransaction.create({
        data: {
          id: `bt_lost_${timestamp}`,
          userId: students[0].id,
          bookId: books[0].id,
          bookCopyId: bookCopies[0].id,
          borrowDate: borrowDate1,
          dueDate: new Date(borrowDate1.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days later
          status: 'ACTIVE',
          initialCondition: 'GOOD',
          notes: 'Book borrowed for studies'
        }
      }),
      prisma.borrowtransaction.create({
        data: {
          id: `bt_damaged_${timestamp}`,
          userId: students[0].id,
          bookId: books[1].id,
          bookCopyId: bookCopies[1].id,
          borrowDate: borrowDate1,
          dueDate: new Date(borrowDate1.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days later
          status: 'ACTIVE',
          initialCondition: 'GOOD',
          notes: 'Book borrowed for studies'
        }
      })
    ]);

    console.log('✅ Created borrow transactions for student 1');

    // 6. Create lost/damaged reports for student 1
    const lostDamagedReports = await Promise.all([
      prisma.lost_damaged_report.create({
        data: {
          id: `report_lost_${timestamp}`,
          userId: students[0].id,
          bookId: books[0].id,
          bookCopyId: bookCopies[0].id,
          borrowTransactionId: borrowTransactions1[0].id,
          reportType: 'LOST',
          reportDate: new Date(),
          description: 'Book was lost during travel',
          status: 'PENDING',
          replacementCost: 500.00,
          fineAmount: 100.00
        }
      }),
      prisma.lost_damaged_report.create({
        data: {
          id: `report_damaged_${timestamp}`,
          userId: students[0].id,
          bookId: books[1].id,
          bookCopyId: bookCopies[1].id,
          borrowTransactionId: borrowTransactions1[1].id,
          reportType: 'DAMAGED',
          reportDate: new Date(),
          description: 'Book pages were torn and damaged',
          status: 'PENDING',
          replacementCost: 300.00,
          fineAmount: 50.00
        }
      })
    ]);

    console.log('✅ Created lost/damaged reports for student 1');

    // 7. Create borrow transactions for student 2 (overdue books)
    const overdueDate1 = new Date();
    overdueDate1.setDate(overdueDate1.getDate() - 25); // 25 days overdue

    const overdueDate2 = new Date();
    overdueDate2.setDate(overdueDate2.getDate() - 26); // 26 days overdue

    const borrowTransactions2 = await Promise.all([
      prisma.borrowtransaction.create({
        data: {
          id: `bt_overdue1_${timestamp}`,
          userId: students[1].id,
          bookId: books[2].id,
          bookCopyId: bookCopies[2].id,
          borrowDate: new Date(overdueDate1.getTime() - 7 * 24 * 60 * 60 * 1000), // 7 days before overdue
          dueDate: overdueDate1,
          status: 'ACTIVE',
          initialCondition: 'GOOD',
          notes: 'Book borrowed for research'
        }
      }),
      prisma.borrowtransaction.create({
        data: {
          id: `bt_overdue2_${timestamp}`,
          userId: students[1].id,
          bookId: books[3].id,
          bookCopyId: bookCopies[3].id,
          borrowDate: new Date(overdueDate2.getTime() - 7 * 24 * 60 * 60 * 1000), // 7 days before overdue
          dueDate: overdueDate2,
          status: 'ACTIVE',
          initialCondition: 'GOOD',
          notes: 'Book borrowed for research'
        }
      })
    ]);

    console.log('✅ Created borrow transactions for student 2');

    // 8. Create fines for student 2 (overdue books)
    // Fine calculation: 25 days = 26 pesos, 26 days = 51 pesos
    const fines = await Promise.all([
      prisma.fine.create({
        data: {
          id: `fine_overdue1_${timestamp}`,
          userId: students[1].id,
          transactionId: borrowTransactions2[0].id,
          amount: 26.00,
          amountDue: 26.00,
          fineType: 'Overdue fine',
          daysOverdue: 25,
          status: 'UNPAID',
          notes: `Overdue fine for "${books[2].title}" - 25 days overdue`
        }
      }),
      prisma.fine.create({
        data: {
          id: `fine_overdue2_${timestamp}`,
          userId: students[1].id,
          transactionId: borrowTransactions2[1].id,
          amount: 51.00,
          amountDue: 51.00,
          fineType: 'Overdue fine',
          daysOverdue: 26,
          status: 'UNPAID',
          notes: `Overdue fine for "${books[3].title}" - 26 days overdue`
        }
      })
    ]);

    console.log('✅ Created fines for student 2');

    // 9. Create book requests for teacher
    const bookRequests = await Promise.all([
      prisma.bookrequest.create({
        data: {
          id: `request1_${Date.now()}`,
          userId: teacher.id,
          bookTitle: books[4].title,
          bookAuthor: books[4].author,
          bookIsbn: books[4].isbn,
          requestDate: new Date(),
          status: 'PENDING',
          priority: 'MEDIUM',
          notes: 'Requested for advanced machine learning course',
          requestType: 'NEW_BOOK'
        }
      }),
      prisma.bookrequest.create({
        data: {
          id: `request2_${Date.now()}`,
          userId: teacher.id,
          bookTitle: books[5].title,
          bookAuthor: books[5].author,
          bookIsbn: books[5].isbn,
          requestDate: new Date(),
          status: 'PENDING',
          priority: 'HIGH',
          notes: 'Essential textbook for AI course',
          requestType: 'NEW_BOOK'
        }
      })
    ]);

    console.log('✅ Created book requests for teacher');

    // 10. Update book copies status
    await Promise.all([
      prisma.bookcopy.update({
        where: { id: bookCopies[0].id },
        data: { status: 'LOST' }
      }),
      prisma.bookcopy.update({
        where: { id: bookCopies[1].id },
        data: { status: 'DAMAGED' }
      }),
      prisma.bookcopy.update({
        where: { id: bookCopies[2].id },
        data: { status: 'BORROWED' }
      }),
      prisma.bookcopy.update({
        where: { id: bookCopies[3].id },
        data: { status: 'BORROWED' }
      })
    ]);

    console.log('✅ Updated book copy statuses');

    // 11. Update book available copies
    await Promise.all([
      prisma.book.update({
        where: { id: books[0].id },
        data: { availableCopies: 0 }
      }),
      prisma.book.update({
        where: { id: books[1].id },
        data: { availableCopies: 0 }
      }),
      prisma.book.update({
        where: { id: books[2].id },
        data: { availableCopies: 0 }
      }),
      prisma.book.update({
        where: { id: books[3].id },
        data: { availableCopies: 0 }
      })
    ]);

    console.log('✅ Updated book available copies');

    // Summary
    console.log('\n🎉 Test data creation completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`👥 Users: 3 students + 1 teacher = 4 users`);
    console.log(`📚 Books: 6 books created`);
    console.log(`📖 Book Copies: 4 copies created`);
    console.log(`📋 Borrow Transactions: 4 transactions`);
    console.log(`📝 Lost/Damaged Reports: 2 reports (Student 1)`);
    console.log(`💰 Fines: 2 fines (Student 2) - ₱26.00 + ₱51.00 = ₱77.00`);
    console.log(`📋 Book Requests: 2 requests (Teacher)`);
    
    console.log('\n👤 Student 1 (John Doe):');
    console.log('   - 2 books borrowed');
    console.log('   - 1 book reported as LOST');
    console.log('   - 1 book reported as DAMAGED');
    
    console.log('\n👤 Student 2 (Jane Smith):');
    console.log('   - 2 books overdue');
    console.log('   - 1 book overdue 25 days (₱26.00 fine)');
    console.log('   - 1 book overdue 26 days (₱51.00 fine)');
    
    console.log('\n👤 Student 3 (Mike Johnson):');
    console.log('   - No special status (normal student)');
    
    console.log('\n👨‍🏫 Teacher (Dr. Sarah Wilson):');
    console.log('   - 2 book requests submitted');
    console.log('   - Requesting books not in library');

  } catch (error) {
    console.error('❌ Error creating test data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestData();
