const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient({
  log: ['error', 'warn'],
});

// User data from the image - KCMI Koronadal roster
const rosterData = [
  // Enrolled Students (will be created as ACTIVE)
  { idNumber: 'S005', role: 'STUDENT', enrollmentStatus: 'Enrolled', firstName: 'Lara', lastName: 'Lopez', department: 'BSBA', course: 'Programm', gradeLevel: '3rd Year' },
  { idNumber: 'S007', role: 'STUDENT', enrollmentStatus: 'Enrolled', firstName: 'Alex', lastName: 'Bautista', department: 'BSED', course: 'Criminolog', gradeLevel: '4th Year' },
  { idNumber: 'S010', role: 'STUDENT', enrollmentStatus: 'Enrolled', firstName: 'John', lastName: 'Santos', department: 'BSED', course: 'Nursing', gradeLevel: '1st Year' },
  { idNumber: 'S011', role: 'STUDENT', enrollmentStatus: 'Enrolled', firstName: 'Marco', lastName: 'Navarro', department: 'BSN', course: 'Programm', gradeLevel: '3rd Year' },
  { idNumber: 'S015', role: 'STUDENT', enrollmentStatus: 'Enrolled', firstName: 'John', lastName: 'Lopez', department: 'BSIT', course: 'Criminolog', gradeLevel: '4th Year' },
  
  // Unenrolled Students (will be created as PENDING)
  { idNumber: 'S001', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'Jasmine', lastName: 'Dela Cruz', department: 'BSED', course: 'Programm', gradeLevel: '4th Year' },
  { idNumber: 'S002', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'Jasmine', lastName: 'Bautista', department: 'BSBA', course: 'Programm', gradeLevel: '2nd Year' },
  { idNumber: 'S003', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'John', lastName: 'Navarro', department: 'BSED', course: 'Criminolog', gradeLevel: '1st Year' },
  { idNumber: 'S004', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'Marco', lastName: 'Dela Cruz', department: 'BSN', course: 'Programm', gradeLevel: '2nd Year' },
  { idNumber: 'S006', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'Leah', lastName: 'Chua', department: 'BSBA', course: 'Nursing', gradeLevel: '2nd Year' },
  { idNumber: 'S008', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'Angela', lastName: 'Mendoza', department: 'BSIT', course: 'Education', gradeLevel: '2nd Year' },
  { idNumber: 'S009', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'Diana', lastName: 'Villanueva', department: 'BSIT', course: 'Programm', gradeLevel: '4th Year' },
  { idNumber: 'S012', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'Luis', lastName: 'Lim', department: 'BSIT', course: 'Nursing', gradeLevel: '2nd Year' },
  { idNumber: 'S013', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'Diana', lastName: 'Aquino', department: 'BSCrim', course: 'Accounting', gradeLevel: '2nd Year' },
  { idNumber: 'S014', role: 'STUDENT', enrollmentStatus: 'Unenrolled', firstName: 'Sophia', lastName: 'Chua', department: 'BSBA', course: 'Nursing', gradeLevel: '1st Year' },
  
  // Active Teachers (will be created as ACTIVE)
  { idNumber: 'T016', role: 'TEACHER', enrollmentStatus: 'Active', firstName: 'Marco', lastName: 'Ramos', department: 'Science', course: 'Science' },
  { idNumber: 'T017', role: 'TEACHER', enrollmentStatus: 'Active', firstName: 'Paul', lastName: 'Villanueva', department: 'Mathematics', course: 'Mathematics' },
  { idNumber: 'T019', role: 'TEACHER', enrollmentStatus: 'Active', firstName: 'Kevin', lastName: 'Reyes', department: 'Arts', course: 'Arts' },
  { idNumber: 'T024', role: 'TEACHER', enrollmentStatus: 'Active', firstName: 'Marco', lastName: 'Ramos', department: 'Mathematics', course: 'Mathematics' },
  
  // Inactive Teachers (will be created as PENDING)
  { idNumber: 'T018', role: 'TEACHER', enrollmentStatus: 'Inactive', firstName: 'Diana', lastName: 'Cruz', department: 'History', course: 'History' },
  { idNumber: 'T020', role: 'TEACHER', enrollmentStatus: 'Inactive', firstName: 'Carlos', lastName: 'Torres', department: 'Music', course: 'Music' },
  { idNumber: 'T021', role: 'TEACHER', enrollmentStatus: 'Inactive', firstName: 'Lara', lastName: 'Villanueva', department: 'PE', course: 'PE' },
  { idNumber: 'T022', role: 'TEACHER', enrollmentStatus: 'Inactive', firstName: 'Carlos', lastName: 'Ramos', department: 'Mathematics', course: 'Mathematics' },
  { idNumber: 'T023', role: 'TEACHER', enrollmentStatus: 'Inactive', firstName: 'Mika', lastName: 'Cruz', department: 'Music', course: 'Music' },
  { idNumber: 'T025', role: 'TEACHER', enrollmentStatus: 'Inactive', firstName: 'Mika', lastName: 'Garcia', department: 'Mathematics', course: 'Mathematics' },
];

// KCMI Koronadal Books - organized by level
const kcmiBooks = {
  elementary: [
    { title: 'Filipino sa Bagong Henerasyon 1', author: 'Dr. Maria Santos, Dr. Juan Cruz', isbn: '978-971-1234-56-1', publisher: 'VIBAL Publishing', year: '2020', edition: 'K to 12 Edition', category: 'Filipino', ddcClassification: '499.211', callNumber: '499.211 Sa56', shelfLocation: 'Elementary Section', shelfLocationPrefix: 'Elem', pages: 200, condition: 'GOOD' },
    { title: 'Mathematics for Young Learners 1', author: 'Prof. Ana Garcia, Prof. Roberto Tan', isbn: '978-971-1234-56-2', publisher: 'Rex Book Store', year: '2021', edition: 'Revised Edition', category: 'Mathematics', ddcClassification: '510', callNumber: '510 Ga72', shelfLocation: 'Elementary Section', shelfLocationPrefix: 'Elem', pages: 180, condition: 'EXCELLENT' },
    { title: 'Science and Health 1', author: 'Dr. Liza Mendoza, Dr. Michael Torres', isbn: '978-971-1234-56-3', publisher: 'Phoenix Publishing', year: '2022', edition: '3rd Edition', category: 'Science', ddcClassification: '500', callNumber: '500 Me54', shelfLocation: 'Elementary Section', shelfLocationPrefix: 'Elem', pages: 220, condition: 'GOOD' },
    { title: 'Araling Panlipunan 1', author: 'Prof. Carmen Reyes, Prof. Jose Dela Cruz', isbn: '978-971-1234-56-4', publisher: 'VIBAL Publishing', year: '2020', edition: 'K to 12 Edition', category: 'Social Studies', ddcClassification: '300', callNumber: '300 Re45', shelfLocation: 'Elementary Section', shelfLocationPrefix: 'Elem', pages: 190, condition: 'GOOD' },
    { title: 'Edukasyon sa Pagpapakatao 1', author: 'Dr. Maria Fernandez, Dr. Pedro Santos', isbn: '978-971-1234-56-5', publisher: 'Phoenix Publishing', year: '2021', edition: '2nd Edition', category: 'Values Education', ddcClassification: '170', callNumber: '170 Fe55', shelfLocation: 'Elementary Section', shelfLocationPrefix: 'Elem', pages: 160, condition: 'EXCELLENT' },
  ],
  highschool: [
    { title: 'Filipino sa Bagong Henerasyon 7', author: 'Dr. Maria Santos, Dr. Juan Cruz', isbn: '978-971-1234-57-1', publisher: 'VIBAL Publishing', year: '2021', edition: 'K to 12 Edition', category: 'Filipino', ddcClassification: '499.211', callNumber: '499.211 Sa56', shelfLocation: 'High School Section', shelfLocationPrefix: 'HS', pages: 280, condition: 'GOOD' },
    { title: 'Advanced Algebra', author: 'Prof. Ana Garcia, Prof. Roberto Tan', isbn: '978-971-1234-57-2', publisher: 'Rex Book Store', year: '2022', edition: '4th Edition', category: 'Mathematics', ddcClassification: '512', callNumber: '512 Ga72', shelfLocation: 'High School Section', shelfLocationPrefix: 'HS', pages: 350, condition: 'EXCELLENT' },
    { title: 'General Biology', author: 'Dr. Liza Mendoza, Dr. Michael Torres', isbn: '978-971-1234-57-3', publisher: 'Phoenix Publishing', year: '2023', edition: '2nd Edition', category: 'Science', ddcClassification: '570', callNumber: '570 Me54', shelfLocation: 'High School Section', shelfLocationPrefix: 'HS', pages: 420, condition: 'GOOD' },
    { title: 'Philippine History and Government', author: 'Prof. Carmen Reyes, Prof. Jose Dela Cruz', isbn: '978-971-1234-57-4', publisher: 'VIBAL Publishing', year: '2021', edition: 'K to 12 Edition', category: 'History', ddcClassification: '959.9', callNumber: '959.9 Re45', shelfLocation: 'High School Section', shelfLocationPrefix: 'HS', pages: 380, condition: 'GOOD' },
    { title: 'English Communication Arts', author: 'Dr. Maria Fernandez, Dr. Pedro Santos', isbn: '978-971-1234-57-5', publisher: 'Phoenix Publishing', year: '2022', edition: '3rd Edition', category: 'English', ddcClassification: '428', callNumber: '428 Fe55', shelfLocation: 'High School Section', shelfLocationPrefix: 'HS', pages: 320, condition: 'EXCELLENT' },
  ],
  seniorhigh: [
    { title: 'Practical Research 1', author: 'Dr. Maria Santos, Dr. Juan Cruz', isbn: '978-971-1234-58-1', publisher: 'VIBAL Publishing', year: '2022', edition: 'K to 12 Edition', category: 'Research', ddcClassification: '001.4', callNumber: '001.4 Sa56', shelfLocation: 'Senior High Section', shelfLocationPrefix: 'SHS', pages: 250, condition: 'GOOD' },
    { title: 'Statistics and Probability', author: 'Prof. Ana Garcia, Prof. Roberto Tan', isbn: '978-971-1234-58-2', publisher: 'Rex Book Store', year: '2023', edition: '2nd Edition', category: 'Mathematics', ddcClassification: '519.5', callNumber: '519.5 Ga72', shelfLocation: 'Senior High Section', shelfLocationPrefix: 'SHS', pages: 400, condition: 'EXCELLENT' },
    { title: 'General Chemistry', author: 'Dr. Liza Mendoza, Dr. Michael Torres', isbn: '978-971-1234-58-3', publisher: 'Phoenix Publishing', year: '2022', edition: '3rd Edition', category: 'Science', ddcClassification: '540', callNumber: '540 Me54', shelfLocation: 'Senior High Section', shelfLocationPrefix: 'SHS', pages: 450, condition: 'GOOD' },
    { title: '21st Century Literature', author: 'Prof. Carmen Reyes, Prof. Jose Dela Cruz', isbn: '978-971-1234-58-4', publisher: 'VIBAL Publishing', year: '2021', edition: 'K to 12 Edition', category: 'Literature', ddcClassification: '809', callNumber: '809 Re45', shelfLocation: 'Senior High Section', shelfLocationPrefix: 'SHS', pages: 360, condition: 'GOOD' },
    { title: 'Introduction to Philosophy', author: 'Dr. Maria Fernandez, Dr. Pedro Santos', isbn: '978-971-1234-58-5', publisher: 'Phoenix Publishing', year: '2023', edition: '1st Edition', category: 'Philosophy', ddcClassification: '100', callNumber: '100 Fe55', shelfLocation: 'Senior High Section', shelfLocationPrefix: 'SHS', pages: 300, condition: 'EXCELLENT' },
  ],
  college: [
    { title: 'Data Structures and Algorithms', author: 'Dr. John Smith, Dr. Jane Doe', isbn: '978-971-1234-59-1', publisher: 'Tech Publishing Inc.', year: '2023', edition: '5th Edition', category: 'Computer Science', ddcClassification: '005.73', callNumber: '005.73 Sm52', shelfLocation: 'College Section', shelfLocationPrefix: 'Col', pages: 650, condition: 'EXCELLENT' },
    { title: 'Calculus and Analytic Geometry', author: 'Prof. Maria Garcia, Prof. Robert Johnson', isbn: '978-971-1234-59-2', publisher: 'Math Publishers Ltd.', year: '2022', edition: '4th Edition', category: 'Mathematics', ddcClassification: '515', callNumber: '515 Ga72', shelfLocation: 'College Section', shelfLocationPrefix: 'Col', pages: 720, condition: 'GOOD' },
    { title: 'Organic Chemistry', author: 'Dr. Albert Einstein, Dr. Stephen Hawking', isbn: '978-971-1234-59-3', publisher: 'Science World', year: '2023', edition: '3rd Edition', category: 'Chemistry', ddcClassification: '547', callNumber: '547 Ei57', shelfLocation: 'College Section', shelfLocationPrefix: 'Col', pages: 800, condition: 'EXCELLENT' },
    { title: 'Philippine Literature', author: 'Dr. Renato de Guzman Rosales', isbn: '978-971-1234-59-4', publisher: 'Katha Publishing', year: '2021', edition: '2nd Edition', category: 'Literature', ddcClassification: '899.21', callNumber: '899.21 R710', shelfLocation: 'College Section', shelfLocationPrefix: 'Col', pages: 480, condition: 'GOOD' },
    { title: 'Research Methods in Education', author: 'Dr. Sonia Gasilla Dela Cruz', isbn: '978-971-1234-59-5', publisher: 'Books Atbp. Publishing', year: '2022', edition: '1st Edition', category: 'Education', ddcClassification: '370.72', callNumber: '370.72 D372', shelfLocation: 'College Section', shelfLocationPrefix: 'Col', pages: 420, condition: 'GOOD' },
  ],
};

// Helper functions
function getRandomCopies() {
  return Math.floor(Math.random() * 4) + 1; // Returns 1-4 copies
}

function generateBookId(index) {
  return `bk${String(index).padStart(3, '0')}`;
}

function generateCopyId(index) {
  return `cp${String(index).padStart(3, '0')}`;
}

async function seedUsers() {
  console.log('👥 Step 1: Seeding users from KCMI Koronadal roster...');
  
  let createdCount = 0;
  let pendingCount = 0;
  
  for (const userData of rosterData) {
    try {
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { id: userData.idNumber },
            { idNumber: userData.idNumber }
          ]
        }
      });

      if (existingUser) {
        // Update existing user to ensure they have the correct status and password
        const isEnrolled = userData.enrollmentStatus === 'Enrolled' || userData.enrollmentStatus === 'Active';
        const password = isEnrolled ? `${userData.role.toLowerCase()}123` : null;
        const hashedPassword = password ? await bcrypt.hash(password, 12) : null;

        await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            firstName: userData.firstName,
            lastName: userData.lastName,
            passwordHash: hashedPassword || existingUser.passwordHash,
            status: isEnrolled ? 'ACTIVE' : 'PENDING',
            department: userData.department,
            course: userData.course,
            gradeLevel: userData.gradeLevel || null,
            academicLevelType: userData.role === 'STUDENT' ? (userData.gradeLevel?.includes('Year') ? 'College' : 'High School') : null,
            emailVerifiedAt: isEnrolled ? new Date() : existingUser.emailVerifiedAt,
            preApprovedByLibrarian: isEnrolled,
            idPhotoApproved: isEnrolled,
            studentPhotoApproved: isEnrolled && userData.role === 'STUDENT',
            statusDetail: isEnrolled ? 'Active KCMI Koronadal account' : 'Pending registration - KCMI Koronadal'
          }
        });

        if (isEnrolled) {
          createdCount++;
          console.log(`   🔄 Updated ACTIVE ${userData.role}: ${userData.firstName} ${userData.lastName} (${userData.idNumber})`);
        } else {
          pendingCount++;
          console.log(`   🔄 Updated PENDING ${userData.role}: ${userData.firstName} ${userData.lastName} (${userData.idNumber})`);
        }
        continue;
      }

      const isEnrolled = userData.enrollmentStatus === 'Enrolled' || userData.enrollmentStatus === 'Active';
      const password = isEnrolled ? `${userData.role.toLowerCase()}123` : null;
      const hashedPassword = password ? await bcrypt.hash(password, 12) : null;

      const user = await prisma.user.create({
        data: {
          id: userData.idNumber,
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: `${userData.idNumber.toLowerCase()}@kcmi.edu.ph`,
          passwordHash: hashedPassword,
          role: userData.role,
          status: isEnrolled ? 'ACTIVE' : 'PENDING',
          idNumber: userData.idNumber,
          department: userData.department,
          course: userData.course,
          gradeLevel: userData.gradeLevel || null,
          academicLevelType: userData.role === 'STUDENT' ? (userData.gradeLevel?.includes('Year') ? 'College' : 'High School') : null,
          emailVerifiedAt: isEnrolled ? new Date() : null,
          preApprovedByLibrarian: isEnrolled,
          idPhotoApproved: isEnrolled,
          studentPhotoApproved: isEnrolled && userData.role === 'STUDENT',
          statusDetail: isEnrolled ? 'Active KCMI Koronadal account' : 'Pending registration - KCMI Koronadal',
          dateCreated: new Date()
        }
      });

      if (isEnrolled) {
        createdCount++;
        console.log(`   ✅ Created ACTIVE ${userData.role}: ${userData.firstName} ${userData.lastName} (${userData.idNumber})`);
      } else {
        pendingCount++;
        console.log(`   📝 Created PENDING ${userData.role}: ${userData.firstName} ${userData.lastName} (${userData.idNumber})`);
      }
    } catch (error) {
      console.error(`   ❌ Error creating user ${userData.idNumber}:`, error.message);
    }
  }

  console.log(`\n   📊 Summary: ${createdCount} active users, ${pendingCount} pending users\n`);
  return { createdCount, pendingCount };
}

async function seedBooks() {
  console.log('📚 Step 2: Seeding KCMI Koronadal books...');
  
  // Get the next available book ID
  const lastBook = await prisma.book.findFirst({
    orderBy: { id: 'desc' }
  });
  
  let nextBookId = 1;
  if (lastBook && lastBook.id.startsWith('bk')) {
    const lastIdNumber = parseInt(lastBook.id.replace('bk', ''));
    nextBookId = lastIdNumber + 1;
  }

  // Get the next available copy ID
  const lastCopy = await prisma.bookcopy.findFirst({
    orderBy: { id: 'desc' }
  });
  
  let nextCopyId = 1;
  if (lastCopy && lastCopy.id.startsWith('cp')) {
    const lastIdNumber = parseInt(lastCopy.id.replace('cp', ''));
    nextCopyId = lastIdNumber + 1;
  }

  let totalBooksAdded = 0;
  let totalCopiesAdded = 0;

  // Process each level
  for (const [level, books] of Object.entries(kcmiBooks)) {
    console.log(`\n   📖 Processing ${level} books (${books.length} books)...`);
    
    for (const bookData of books) {
      try {
        // Check if book already exists
        const existingBook = await prisma.book.findFirst({
          where: {
            OR: [
              { isbn: bookData.isbn },
              { title: bookData.title }
            ]
          }
        });

        if (existingBook) {
          console.log(`   ⚠️  Book already exists: "${bookData.title}"`);
          continue;
        }

        const numberOfCopies = getRandomCopies();
        const bookId = generateBookId(nextBookId);

        const newBook = await prisma.book.create({
          data: {
            id: bookId,
            isbn: bookData.isbn,
            title: bookData.title,
            author: bookData.author,
            publisher: bookData.publisher,
            year: bookData.year,
            edition: bookData.edition,
            category: bookData.category,
            ddcClassification: bookData.ddcClassification,
            callNumber: bookData.callNumber,
            shelfLocation: bookData.shelfLocation,
            shelfLocationPrefix: bookData.shelfLocationPrefix,
            pages: bookData.pages,
            condition: bookData.condition,
            availabilityStatus: 'AVAILABLE',
            qrCode: `QR-${bookId}`,
            totalCopies: numberOfCopies,
            availableCopies: numberOfCopies,
            isBorrowable: true,
            isArchived: false
          }
        });

        // Create copies
        for (let i = 1; i <= numberOfCopies; i++) {
          const copyId = generateCopyId(nextCopyId);
          const copyLocation = bookData.shelfLocationPrefix
            ? `${bookData.shelfLocationPrefix} ${bookData.shelfLocation}`.trim()
            : bookData.shelfLocation;

          await prisma.bookcopy.create({
            data: {
              id: copyId,
              bookId: bookId,
              copyNumber: i,
              condition: bookData.condition,
              status: 'AVAILABLE',
              location: copyLocation,
              dateAcquired: new Date(),
              lastUpdated: new Date(),
              qr: `${newBook.qrCode}-${i}`
            }
          });
          nextCopyId++;
          totalCopiesAdded++;
        }

        console.log(`   ✅ Added: "${newBook.title}" (${numberOfCopies} copies)`);
        nextBookId++;
        totalBooksAdded++;
      } catch (error) {
        console.error(`   ❌ Error adding book "${bookData.title}":`, error.message);
      }
    }
  }

  console.log(`\n   📊 Summary: ${totalBooksAdded} books, ${totalCopiesAdded} copies added\n`);
  return { totalBooksAdded, totalCopiesAdded };
}

async function seedOverdueTransactions() {
  console.log('⏰ Step 3: Creating overdue transactions...');
  
  // Get active students and teachers
  const activeUsers = await prisma.user.findMany({
    where: {
      role: { in: ['STUDENT', 'TEACHER'] },
      status: 'ACTIVE'
    },
    include: {
      borrowtransaction: {
        where: {
          status: 'OVERDUE',
          returnDate: null
        }
      }
    }
  });

  // For short overdue (1-10 days), use users without existing overdue
  // For long overdue (26-28 days), we can use any user but check for duplicates
  const usersWithoutOverdue = activeUsers.filter(u => u.borrowtransaction.length === 0);

  if (usersWithoutOverdue.length < 15) {
    console.log(`   ⚠️  Not enough active users without existing overdue. Found ${usersWithoutOverdue.length}, need at least 15.`);
    console.log(`   ℹ️  Will use available users: ${usersWithoutOverdue.length}`);
  }

  // Get available books with copies
  const availableBooks = await prisma.book.findMany({
    where: {
      isArchived: false,
      availableCopies: { gt: 0 }
    },
    include: {
      bookcopy: {
        where: { status: 'AVAILABLE' }
      }
    },
    take: 30
  });

  // Filter to only books that have available copies
  const booksWithAvailableCopies = availableBooks.filter(book => book.bookcopy.length > 0);

  if (booksWithAvailableCopies.length < 15) {
    console.log(`   ⚠️  Not enough available books. Found ${booksWithAvailableCopies.length}, need at least 15.`);
    if (booksWithAvailableCopies.length === 0) {
      return;
    }
    console.log(`   ℹ️  Will use available books: ${booksWithAvailableCopies.length}`);
  }

  const now = new Date();
  let transactionIndex = 0;
  let overdueCount = 0;
  const usedCopyIds = new Set(); // Track used copies to avoid duplicates

  // Create 2-9 day overdue transactions (avoiding 1-day and 10-day for students)
  const studentOverdueDays = [2, 3, 4, 5, 6, 7, 8, 9]; // Students can have 2-9 days
  const teacherOverdueDays = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; // Teachers can have 1-10 days

  // Assign overdue transactions to students (2-9 days)
  const students = usersWithoutOverdue.filter(u => u.role === 'STUDENT').slice(0, 8);
  for (let i = 0; i < students.length && i < studentOverdueDays.length; i++) {
    const user = students[i];
    const daysOverdue = studentOverdueDays[i];
    
    // Find a book with an available copy that hasn't been used
    let book = null;
    let copy = null;
    for (const b of booksWithAvailableCopies) {
      const availableCopy = b.bookcopy.find(c => !usedCopyIds.has(c.id));
      if (availableCopy) {
        book = b;
        copy = availableCopy;
        break;
      }
    }

    if (!book || !copy) {
      console.log(`   ⚠️  No available copies for ${user.firstName} ${user.lastName}`);
      continue;
    }

    usedCopyIds.add(copy.id);

    const dueDate = new Date(now);
    dueDate.setDate(dueDate.getDate() - daysOverdue);

    const borrowDate = new Date(dueDate);
    borrowDate.setDate(borrowDate.getDate() - 14); // Borrowed 14 days before due date

    try {
      // Check if transaction already exists for this user and copy
      const existingTransaction = await prisma.borrowtransaction.findFirst({
        where: {
          userId: user.id,
          bookCopyId: copy.id,
          returnDate: null
        }
      });

      if (existingTransaction) {
        console.log(`   ⚠️  Transaction already exists for ${user.firstName} ${user.lastName} and copy ${copy.id}`);
        continue;
      }

      // Check if user already has an overdue transaction with the same days overdue
      const existingOverdueWithSameDays = await prisma.borrowtransaction.findFirst({
        where: {
          userId: user.id,
          status: 'OVERDUE',
          returnDate: null,
          notes: { contains: `${daysOverdue} days overdue` }
        }
      });

      if (existingOverdueWithSameDays) {
        console.log(`   ⚠️  User ${user.firstName} ${user.lastName} already has a ${daysOverdue}-day overdue transaction`);
        continue;
      }

      // Update copy status
      await prisma.bookcopy.update({
        where: { id: copy.id },
        data: { status: 'BORROWED' }
      });

      // Create transaction (fines will be created when processed from Overdue Tracking)
      const transaction = await prisma.borrowtransaction.create({
        data: {
          id: `bt_${Date.now()}_${transactionIndex}`,
          userId: user.id,
          bookId: book.id,
          bookCopyId: copy.id,
          borrowDate: borrowDate,
          dueDate: dueDate,
          initialCondition: copy.condition,
          status: 'OVERDUE',
          notes: `${daysOverdue} days overdue`
        }
      });

      // Update book counts
      await prisma.book.update({
        where: { id: book.id },
        data: {
          availableCopies: { decrement: 1 }
        }
      });

      console.log(`   ✅ Created ${daysOverdue}-day overdue for ${user.firstName} ${user.lastName} (${user.role})`);
      transactionIndex++;
      overdueCount++;
    } catch (error) {
      console.error(`   ❌ Error creating overdue transaction:`, error.message);
    }
  }

  // Assign overdue transactions to teachers (1-10 days, including 1 and 10)
  const teachers = usersWithoutOverdue.filter(u => u.role === 'TEACHER').slice(0, 10);
  for (let i = 0; i < teachers.length && i < teacherOverdueDays.length; i++) {
    const user = teachers[i];
    const daysOverdue = teacherOverdueDays[i];
    
    // Find a book with an available copy that hasn't been used
    let book = null;
    let copy = null;
    for (const b of booksWithAvailableCopies) {
      const availableCopy = b.bookcopy.find(c => !usedCopyIds.has(c.id));
      if (availableCopy) {
        book = b;
        copy = availableCopy;
        break;
      }
    }

    if (!book || !copy) {
      console.log(`   ⚠️  No available copies for ${user.firstName} ${user.lastName}`);
      continue;
    }

    usedCopyIds.add(copy.id);

    const dueDate = new Date(now);
    dueDate.setDate(dueDate.getDate() - daysOverdue);

    const borrowDate = new Date(dueDate);
    borrowDate.setDate(borrowDate.getDate() - 14);

    try {
      // Check if transaction already exists for this user and copy
      const existingTransaction = await prisma.borrowtransaction.findFirst({
        where: {
          userId: user.id,
          bookCopyId: copy.id,
          returnDate: null
        }
      });

      if (existingTransaction) {
        console.log(`   ⚠️  Transaction already exists for ${user.firstName} ${user.lastName} and copy ${copy.id}`);
        continue;
      }

      // Check if user already has an overdue transaction with the same days overdue
      const existingOverdueWithSameDays = await prisma.borrowtransaction.findFirst({
        where: {
          userId: user.id,
          status: 'OVERDUE',
          returnDate: null,
          notes: { contains: `${daysOverdue} days overdue` }
        }
      });

      if (existingOverdueWithSameDays) {
        console.log(`   ⚠️  User ${user.firstName} ${user.lastName} already has a ${daysOverdue}-day overdue transaction`);
        continue;
      }

      await prisma.bookcopy.update({
        where: { id: copy.id },
        data: { status: 'BORROWED' }
      });

      const transaction = await prisma.borrowtransaction.create({
        data: {
          id: `bt_${Date.now()}_${transactionIndex}_${Math.random().toString(36).slice(2, 9)}`,
          userId: user.id,
          bookId: book.id,
          bookCopyId: copy.id,
          borrowDate: borrowDate,
          dueDate: dueDate,
          initialCondition: copy.condition,
          status: 'OVERDUE',
          notes: `${daysOverdue} days overdue`
        }
      });

      await prisma.book.update({
        where: { id: book.id },
        data: {
          availableCopies: { decrement: 1 }
        }
      });

      console.log(`   ✅ Created ${daysOverdue}-day overdue for ${user.firstName} ${user.lastName} (${user.role})`);
      transactionIndex++;
      overdueCount++;
    } catch (error) {
      console.error(`   ❌ Error creating overdue transaction:`, error.message);
    }
  }

  // Create 26, 27, 28 day overdue for different users
  // First, check if 26-day overdue already exists, if not create it
  // Use any active users, but check for duplicates
  const longOverdueDays = [26, 27, 28];
  const usedUserIds = new Set([...students.slice(0, 8).map(s => s.id), ...teachers.slice(0, 10).map(t => t.id)]);
  
  // Check for existing 25-day overdue and remove it if found (should be 26 instead)
  try {
    const existing25Day = await prisma.borrowtransaction.findFirst({
      where: {
        status: 'OVERDUE',
        returnDate: null,
        notes: { contains: '25 days overdue' }
      }
    });
    if (existing25Day) {
      await prisma.borrowtransaction.delete({
        where: { id: existing25Day.id }
      });
      console.log(`   🧹 Removed existing 25-day overdue transaction (should be 26 days)`);
    }
  } catch (error) {
    // Ignore if not found
  }
  
  // First try users without overdue, then use any available users
  let remainingUsers = usersWithoutOverdue.filter(u => !usedUserIds.has(u.id));
  if (remainingUsers.length < 3) {
    // If not enough users without overdue, use any active users
    const allActiveUsers = activeUsers.filter(u => !usedUserIds.has(u.id));
    remainingUsers = [...remainingUsers, ...allActiveUsers].slice(0, 3);
  } else {
    remainingUsers = remainingUsers.slice(0, 3);
  }

  for (let i = 0; i < remainingUsers.length && i < longOverdueDays.length; i++) {
    const user = remainingUsers[i];
    const daysOverdue = longOverdueDays[i];
    
    // Find a book with an available copy that hasn't been used
    let book = null;
    let copy = null;
    for (const b of booksWithAvailableCopies) {
      const availableCopy = b.bookcopy.find(c => !usedCopyIds.has(c.id));
      if (availableCopy) {
        book = b;
        copy = availableCopy;
        break;
      }
    }

    if (!book || !copy) {
      console.log(`   ⚠️  No available copies for ${user.firstName} ${user.lastName}`);
      continue;
    }

    usedCopyIds.add(copy.id);

    const dueDate = new Date(now);
    dueDate.setDate(dueDate.getDate() - daysOverdue);

    const borrowDate = new Date(dueDate);
    borrowDate.setDate(borrowDate.getDate() - 14);

    try {
      // Check if transaction already exists for this user and copy
      const existingTransaction = await prisma.borrowtransaction.findFirst({
        where: {
          userId: user.id,
          bookCopyId: copy.id,
          returnDate: null
        }
      });

      if (existingTransaction) {
        console.log(`   ⚠️  Transaction already exists for ${user.firstName} ${user.lastName} and copy ${copy.id}`);
        continue;
      }

      // Check if user already has an overdue transaction with the same days overdue
      const existingOverdueWithSameDays = await prisma.borrowtransaction.findFirst({
        where: {
          userId: user.id,
          status: 'OVERDUE',
          returnDate: null,
          notes: { contains: `${daysOverdue} days overdue` }
        }
      });

      if (existingOverdueWithSameDays) {
        console.log(`   ⚠️  User ${user.firstName} ${user.lastName} already has a ${daysOverdue}-day overdue transaction`);
        // For 26 days, ensure it exists globally even if this user has it
        if (daysOverdue === 26) {
          const global26Day = await prisma.borrowtransaction.findFirst({
            where: {
              status: 'OVERDUE',
              returnDate: null,
              notes: { contains: '26 days overdue' }
            }
          });
          if (global26Day) {
            console.log(`   ✅ 26-day overdue transaction already exists`);
            overdueCount++; // Count it as existing
          }
        }
        continue;
      }
      
      // For 26 days, check globally to ensure only one exists
      if (daysOverdue === 26) {
        const global26Day = await prisma.borrowtransaction.findFirst({
          where: {
            status: 'OVERDUE',
            returnDate: null,
            notes: { contains: '26 days overdue' }
          }
        });
        if (global26Day) {
          console.log(`   ℹ️  26-day overdue transaction already exists globally`);
          overdueCount++; // Count it as existing
          continue;
        }
      }

      await prisma.bookcopy.update({
        where: { id: copy.id },
        data: { status: 'BORROWED' }
      });

      const transaction = await prisma.borrowtransaction.create({
        data: {
          id: `bt_${Date.now()}_${transactionIndex}_${Math.random().toString(36).slice(2, 9)}`,
          userId: user.id,
          bookId: book.id,
          bookCopyId: copy.id,
          borrowDate: borrowDate,
          dueDate: dueDate,
          initialCondition: copy.condition,
          status: 'OVERDUE',
          notes: `${daysOverdue} days overdue`
        }
      });

      await prisma.book.update({
        where: { id: book.id },
        data: {
          availableCopies: { decrement: 1 }
        }
      });

      console.log(`   ✅ Created ${daysOverdue}-day overdue for ${user.firstName} ${user.lastName}`);
      transactionIndex++;
      overdueCount++;
    } catch (error) {
      console.error(`   ❌ Error creating long overdue transaction:`, error.message);
    }
  }

  console.log(`\n   📊 Summary: ${overdueCount} overdue transactions created\n`);
  return overdueCount;
}

async function seedLostDamagedReports() {
  console.log('📋 Step 4: Creating lost and damaged book reports...');
  
  // First, clear existing pending lost/damaged reports
  try {
    const deletedReports = await prisma.lost_damaged_report.deleteMany({
      where: {
        status: 'PENDING'
      }
    });
    if (deletedReports.count > 0) {
      console.log(`   🧹 Cleared ${deletedReports.count} existing pending reports`);
    }
  } catch (error) {
    console.log(`   ⚠️  Error clearing existing reports: ${error.message}`);
  }
  
  // First, create some active borrowings for reporting
  const activeUsers = await prisma.user.findMany({
    where: {
      role: { in: ['STUDENT', 'TEACHER'] },
      status: 'ACTIVE'
    },
    take: 5
  });

  // Get available books with copies that haven't been borrowed yet
  const availableBooks = await prisma.book.findMany({
    where: {
      isArchived: false,
      availableCopies: { gt: 0 }
    },
    include: {
      bookcopy: {
        where: { status: 'AVAILABLE' }
      }
    },
    take: 10
  });

  const booksWithAvailableCopies = availableBooks.filter(book => book.bookcopy.length > 0);

  if (booksWithAvailableCopies.length < 2 || activeUsers.length < 2) {
    console.log('   ⚠️  Not enough resources to create lost/damaged reports.');
    return;
  }

  // Create 2 active borrowings first
  const borrowingsToReport = [];
  const now = new Date();

  for (let i = 0; i < 2 && i < activeUsers.length && i < booksWithAvailableCopies.length; i++) {
    const user = activeUsers[i];
    const book = booksWithAvailableCopies[i];
    const copy = book.bookcopy[0];

    if (!copy) continue;

    try {
      // Update copy status
      await prisma.bookcopy.update({
        where: { id: copy.id },
        data: { status: 'BORROWED' }
      });

      const dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + 14); // Due in 14 days

      // Check if transaction already exists
      const existingTransaction = await prisma.borrowtransaction.findFirst({
        where: {
          userId: user.id,
          bookCopyId: copy.id,
          returnDate: null
        }
      });

      if (existingTransaction) {
        console.log(`   ⚠️  Transaction already exists for ${user.firstName} ${user.lastName} and copy ${copy.id}`);
        continue;
      }

      const transaction = await prisma.borrowtransaction.create({
        data: {
          id: `bt_${Date.now()}_report_${i}_${Math.random().toString(36).slice(2, 9)}`,
          userId: user.id,
          bookId: book.id,
          bookCopyId: copy.id,
          borrowDate: now,
          dueDate: dueDate,
          initialCondition: copy.condition,
          status: 'ACTIVE',
          notes: 'Active borrowing for lost/damaged report'
        }
      });

      // Update book counts
      await prisma.book.update({
        where: { id: book.id },
        data: {
          availableCopies: { decrement: 1 }
        }
      });

      borrowingsToReport.push({
        ...transaction,
        user,
        bookcopy: copy,
        book
      });

      console.log(`   ✅ Created active borrowing for ${user.firstName} ${user.lastName}`);
    } catch (error) {
      console.error(`   ❌ Error creating borrowing:`, error.message);
    }
  }

  if (borrowingsToReport.length < 2) {
    console.log('   ⚠️  Not enough active borrowings created for reports.');
    return;
  }

  let lostCount = 0;
  let damagedCount = 0;

  // Create lost report (first borrowing)
  if (borrowingsToReport.length > 0) {
    const borrowing = borrowingsToReport[0];
    try {
      // Update copy status to LOST
      await prisma.bookcopy.update({
        where: { id: borrowing.bookCopyId },
        data: { status: 'LOST' }
      });

      // Update transaction status
      await prisma.borrowtransaction.update({
        where: { id: borrowing.id },
        data: { status: 'LOST' }
      });

      // Check if report already exists for this transaction
      const existingLostReport = await prisma.lost_damaged_report.findFirst({
        where: {
          transactionId: borrowing.id,
          reportType: 'LOST'
        }
      });

      if (existingLostReport) {
        console.log(`   ⚠️  Lost report already exists for transaction ${borrowing.id}`);
        // Skip creating duplicate report
      } else {
        // Also check if a lost report already exists for this book copy
        const existingLostReportForCopy = await prisma.lost_damaged_report.findFirst({
          where: {
            bookCopyId: borrowing.bookCopyId,
            reportType: 'LOST',
            status: { in: ['PENDING', 'RESOLVED'] }
          }
        });

        if (existingLostReportForCopy) {
          console.log(`   ⚠️  Lost report already exists for book copy ${borrowing.bookCopyId}`);
          // Skip creating duplicate report
        } else {
          // Create lost report
          const report = await prisma.lost_damaged_report.create({
            data: {
              id: `ldr_${Date.now()}_lost_${Math.random().toString(36).slice(2, 9)}`,
              reportType: 'LOST',
              bookId: borrowing.bookId,
              bookCopyId: borrowing.bookCopyId,
              userId: borrowing.userId,
              transactionId: borrowing.id,
              reportDate: new Date(),
              reportedBy: 'BORROWER',
              description: 'Book was lost by borrower',
              replacementCost: 500.00,
              fineAmount: 500.00,
              status: 'PENDING'
            }
          });

          console.log(`   ✅ Created LOST report for ${borrowing.user.firstName} ${borrowing.user.lastName}`);
          lostCount++;
        }
      }
    } catch (error) {
      console.error(`   ❌ Error creating lost report:`, error.message);
    }
  }

  // Create damaged report (second borrowing)
  if (borrowingsToReport.length > 1) {
    const borrowing = borrowingsToReport[1];
    try {
      // Update copy status to DAMAGED
      await prisma.bookcopy.update({
        where: { id: borrowing.bookCopyId },
        data: { status: 'DAMAGED' }
      });

      // Update transaction status
      await prisma.borrowtransaction.update({
        where: { id: borrowing.id },
        data: { status: 'DAMAGED' }
      });

      // Check if report already exists for this transaction
      const existingDamagedReport = await prisma.lost_damaged_report.findFirst({
        where: {
          transactionId: borrowing.id,
          reportType: 'DAMAGED'
        }
      });

      if (existingDamagedReport) {
        console.log(`   ⚠️  Damaged report already exists for transaction ${borrowing.id}`);
        // Skip creating duplicate report
      } else {
        // Also check if a damaged report already exists for this book copy
        const existingDamagedReportForCopy = await prisma.lost_damaged_report.findFirst({
          where: {
            bookCopyId: borrowing.bookCopyId,
            reportType: 'DAMAGED',
            status: { in: ['PENDING', 'RESOLVED'] }
          }
        });

        if (existingDamagedReportForCopy) {
          console.log(`   ⚠️  Damaged report already exists for book copy ${borrowing.bookCopyId}`);
          // Skip creating duplicate report
        } else {
          // Create damaged report
          const report = await prisma.lost_damaged_report.create({
            data: {
              id: `ldr_${Date.now()}_damaged_${Math.random().toString(36).slice(2, 9)}`,
              reportType: 'DAMAGED',
              bookId: borrowing.bookId,
              bookCopyId: borrowing.bookCopyId,
              userId: borrowing.userId,
              transactionId: borrowing.id,
              reportDate: new Date(),
              reportedBy: 'BORROWER',
              description: 'Book was damaged by borrower - pages torn and cover damaged',
              replacementCost: 300.00,
              fineAmount: 300.00,
              status: 'PENDING'
            }
          });

          console.log(`   ✅ Created DAMAGED report for ${borrowing.user.firstName} ${borrowing.user.lastName}`);
          damagedCount++;
        }
      }
    } catch (error) {
      console.error(`   ❌ Error creating damaged report:`, error.message);
    }
  }

  console.log(`\n   📊 Summary: ${lostCount} lost reports, ${damagedCount} damaged reports created\n`);
  return { lostCount, damagedCount };
}

async function main() {
  try {
    console.log('🚀 Starting comprehensive data seeding for KCMI Koronadal Library System...\n');

    // Step 1: Seed users
    await seedUsers();

    // Step 2: Seed books
    await seedBooks();

    // Step 3: Create overdue transactions
    await seedOverdueTransactions();

    // Step 4: Create lost/damaged reports
    await seedLostDamagedReports();

    console.log('🎉 Data seeding completed successfully!\n');
    console.log('📝 Summary:');
    console.log('   ✅ Users seeded (active and pending)');
    console.log('   ✅ KCMI Koronadal books added (elementary, high school, senior high, college)');
    console.log('   ✅ Overdue transactions created (1-10 days, 26-28 days)');
    console.log('   ✅ Lost and damaged reports created');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then(() => {
    console.log('✅ Seeding completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  });

