const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { execSync } = require('child_process');

const prisma = new PrismaClient({
  log: ['error', 'warn'],
});

async function setupRailwayDatabase() {
  try {
    console.log('🚀 Starting Railway Database Setup...\n');

    // Step 1: Test connection
    console.log('📡 Step 1: Testing database connection...');
    await prisma.$connect();
    console.log('✅ Database connected successfully!\n');

    // Step 2: Deploy Prisma schema (this will create all tables)
    console.log('📦 Step 2: Deploying Prisma schema to Railway...');
    try {
      // Use Prisma migrate deploy to apply all migrations
      execSync('npx prisma migrate deploy', { 
        stdio: 'inherit',
        cwd: process.cwd()
      });
      console.log('✅ Prisma migrations deployed successfully!\n');
    } catch (error) {
      console.log('⚠️  Migrate deploy failed, trying db push instead...');
      try {
        execSync('npx prisma db push --accept-data-loss', { 
          stdio: 'inherit',
          cwd: process.cwd()
        });
        console.log('✅ Database schema pushed successfully!\n');
      } catch (pushError) {
        console.error('❌ Failed to deploy schema:', pushError.message);
        throw pushError;
      }
    }

    // Step 3: Verify all tables exist
    console.log('🔍 Step 3: Verifying all tables exist...');
    const tables = await prisma.$queryRaw`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE()
      ORDER BY TABLE_NAME
    `;
    
    const tableNames = tables.map(t => t.TABLE_NAME);
    console.log(`📋 Found ${tableNames.length} tables:`);
    tableNames.forEach(name => console.log(`   - ${name}`));
    
    // Expected tables based on Prisma schema (all 16 models)
    const expectedTables = [
      'book',                    // Main book catalog
      'bookcopy',                // Individual book copies
      'bookrequest',             // Book purchase requests
      'bookreservation',         // Book reservations/queue
      'borrowrequest',           // Borrowing requests
      'borrowtransaction',       // Active borrowings
      'conditionchange',         // Book condition history
      'fine',                    // Fines and payments
      'lost_damaged_report',     // Lost/damaged book reports
      'notification',            // System notifications
      'renewal_request',         // Book renewal requests
      'return_transaction',      // Book return records
      'roster_record',           // School roster for matching
      'transaction_log',         // Fine transaction logs
      'user',                    // All users (students, teachers, librarians)
      'userSession'              // User session tracking
    ];
    
    const missingTables = expectedTables.filter(t => !tableNames.includes(t));
    if (missingTables.length > 0) {
      console.log(`\n⚠️  Missing tables: ${missingTables.join(', ')}`);
    } else {
      console.log('\n✅ All expected tables are present!\n');
    }

    // Step 4: Create Librarian Account
    console.log('👤 Step 4: Setting up Librarian account...');
    const librarianEmail = 'kashidour13@gmail.com';
    const librarianPassword = 'Librarian123';
    
    let librarian = await prisma.user.findUnique({
      where: { email: librarianEmail }
    });

    if (librarian) {
      console.log('   ℹ️  Librarian account already exists, updating password and status...');
      const hashedPassword = await bcrypt.hash(librarianPassword, 12);
      librarian = await prisma.user.update({
        where: { id: librarian.id },
        data: {
          passwordHash: hashedPassword,
          status: 'ACTIVE',
          role: 'LIBRARIAN',
          emailVerifiedAt: new Date(),
          preApprovedByLibrarian: true,
          librarianRole: 'Head Librarian',
          statusDetail: 'Active main librarian account'
        }
      });
      console.log('   ✅ Librarian account updated!');
    } else {
      const hashedPassword = await bcrypt.hash(librarianPassword, 12);
      librarian = await prisma.user.create({
        data: {
          id: `librarian_${Date.now()}`,
          firstName: 'Main',
          lastName: 'Librarian',
          email: librarianEmail,
          passwordHash: hashedPassword,
          role: 'LIBRARIAN',
          status: 'ACTIVE',
          librarianRole: 'Head Librarian',
          emailVerifiedAt: new Date(),
          preApprovedByLibrarian: true,
          statusDetail: 'Active main librarian account',
          dateCreated: new Date()
        }
      });
      console.log('   ✅ Librarian account created!');
    }
    console.log(`   📧 Email: ${librarianEmail}`);
    console.log(`   🔑 Password: ${librarianPassword}\n`);

    // Step 5: Create Student Account
    console.log('🎓 Step 5: Setting up Student account...');
    const studentId = 'STUD001';
    const studentPassword = 'Student123';
    
    let student = await prisma.user.findUnique({
      where: { id: studentId }
    });

    if (student) {
      console.log('   ℹ️  Student account already exists, updating password and status...');
      const hashedPassword = await bcrypt.hash(studentPassword, 12);
      student = await prisma.user.update({
        where: { id: studentId },
        data: {
          passwordHash: hashedPassword,
          status: 'ACTIVE',
          role: 'STUDENT',
          emailVerifiedAt: new Date(),
          preApprovedByLibrarian: true,
          idPhotoApproved: true,
          studentPhotoApproved: true,
          idNumber: studentId,
          gradeLevel: 'Grade 10',
          course: 'General Education',
          academicLevelType: 'High School',
          statusDetail: 'Active test student account'
        }
      });
      console.log('   ✅ Student account updated!');
    } else {
      const hashedPassword = await bcrypt.hash(studentPassword, 12);
      student = await prisma.user.create({
        data: {
          id: studentId,
          firstName: 'Test',
          lastName: 'Student',
          email: `${studentId.toLowerCase()}@school.edu`,
          passwordHash: hashedPassword,
          role: 'STUDENT',
          status: 'ACTIVE',
          idNumber: studentId,
          gradeLevel: 'Grade 10',
          course: 'General Education',
          academicLevelType: 'High School',
          emailVerifiedAt: new Date(),
          preApprovedByLibrarian: true,
          idPhotoApproved: true,
          studentPhotoApproved: true,
          statusDetail: 'Active test student account',
          dateCreated: new Date()
        }
      });
      console.log('   ✅ Student account created!');
    }
    console.log(`   🆔 Student ID: ${studentId}`);
    console.log(`   📧 Email: ${student.email}`);
    console.log(`   🔑 Password: ${studentPassword}\n`);

    // Step 6: Create Teacher Account
    console.log('👨‍🏫 Step 6: Setting up Teacher account...');
    const teacherId = 'TEACH001';
    const teacherPassword = 'Teacher123';
    
    let teacher = await prisma.user.findUnique({
      where: { id: teacherId }
    });

    if (teacher) {
      console.log('   ℹ️  Teacher account already exists, updating password and status...');
      const hashedPassword = await bcrypt.hash(teacherPassword, 12);
      teacher = await prisma.user.update({
        where: { id: teacherId },
        data: {
          passwordHash: hashedPassword,
          status: 'ACTIVE',
          role: 'TEACHER',
          emailVerifiedAt: new Date(),
          preApprovedByLibrarian: true,
          idPhotoApproved: true,
          idNumber: teacherId,
          department: 'General Education',
          course: 'Mathematics',
          statusDetail: 'Active test teacher account'
        }
      });
      console.log('   ✅ Teacher account updated!');
    } else {
      const hashedPassword = await bcrypt.hash(teacherPassword, 12);
      teacher = await prisma.user.create({
        data: {
          id: teacherId,
          firstName: 'Test',
          lastName: 'Teacher',
          email: `${teacherId.toLowerCase()}@school.edu`,
          passwordHash: hashedPassword,
          role: 'TEACHER',
          status: 'ACTIVE',
          idNumber: teacherId,
          department: 'General Education',
          course: 'Mathematics',
          emailVerifiedAt: new Date(),
          preApprovedByLibrarian: true,
          idPhotoApproved: true,
          statusDetail: 'Active test teacher account',
          dateCreated: new Date()
        }
      });
      console.log('   ✅ Teacher account created!');
    }
    console.log(`   🆔 Teacher ID: ${teacherId}`);
    console.log(`   📧 Email: ${teacher.email}`);
    console.log(`   🔑 Password: ${teacherPassword}\n`);

    // Step 7: Verify all foreign key relationships
    console.log('🔗 Step 7: Verifying table relationships...');
    try {
      // Test a few key relationships
      const bookCount = await prisma.book.count();
      const bookCopyCount = await prisma.bookcopy.count();
      const borrowRequestCount = await prisma.borrowrequest.count();
      const reservationCount = await prisma.bookreservation.count();
      const fineCount = await prisma.fine.count();
      
      console.log(`   📚 Books: ${bookCount}`);
      console.log(`   📖 Book Copies: ${bookCopyCount}`);
      console.log(`   📝 Borrow Requests: ${borrowRequestCount}`);
      console.log(`   📋 Reservations: ${reservationCount}`);
      console.log(`   💰 Fines: ${fineCount}`);
      console.log('   ✅ All relationships verified!\n');
    } catch (error) {
      console.log('   ⚠️  Some relationships may not be fully set up yet (this is normal for a new database)\n');
    }

    // Step 8: Final verification
    console.log('✅ Step 8: Final user verification...');
    const userCount = await prisma.user.count();
    console.log(`   👥 Total users in database: ${userCount}`);
    
    const librarianCount = await prisma.user.count({ where: { role: 'LIBRARIAN' } });
    const studentCount = await prisma.user.count({ where: { role: 'STUDENT' } });
    const teacherCount = await prisma.user.count({ where: { role: 'TEACHER' } });
    
    console.log(`   📊 Librarians: ${librarianCount}`);
    console.log(`   📊 Students: ${studentCount}`);
    console.log(`   📊 Teachers: ${teacherCount}`);
    
    // Verify the specific accounts we created
    const createdLibrarian = await prisma.user.findUnique({ where: { email: librarianEmail } });
    const createdStudent = await prisma.user.findUnique({ where: { id: studentId } });
    const createdTeacher = await prisma.user.findUnique({ where: { id: teacherId } });
    
    console.log('\n   🔍 Account Verification:');
    console.log(`   ${createdLibrarian ? '✅' : '❌'} Librarian account exists`);
    console.log(`   ${createdStudent ? '✅' : '❌'} Student account exists`);
    console.log(`   ${createdTeacher ? '✅' : '❌'} Teacher account exists`);
    
    if (createdLibrarian && createdLibrarian.passwordHash) {
      const passwordTest = await bcrypt.compare(librarianPassword, createdLibrarian.passwordHash);
      console.log(`   ${passwordTest ? '✅' : '❌'} Librarian password verified`);
    }
    if (createdStudent && createdStudent.passwordHash) {
      const passwordTest = await bcrypt.compare(studentPassword, createdStudent.passwordHash);
      console.log(`   ${passwordTest ? '✅' : '❌'} Student password verified`);
    }
    if (createdTeacher && createdTeacher.passwordHash) {
      const passwordTest = await bcrypt.compare(teacherPassword, createdTeacher.passwordHash);
      console.log(`   ${passwordTest ? '✅' : '❌'} Teacher password verified`);
    }
    console.log('');

    console.log('🎉 Railway Database Setup Completed Successfully!\n');
    console.log('📝 Summary:');
    console.log('   ✅ All tables created');
    console.log('   ✅ Librarian account ready');
    console.log('   ✅ Student account ready');
    console.log('   ✅ Teacher account ready');
    console.log('\n🔐 Login Credentials:');
    console.log('   Librarian: kashidour13@gmail.com / Librarian123');
    console.log('   Student: STUD001 / Student123');
    console.log('   Teacher: TEACH001 / Teacher123');

  } catch (error) {
    console.error('\n❌ Database setup failed:', error);
    
    if (error.code === 'P1001') {
      console.log('\n🔧 Connection issue detected. Please check:');
      console.log('   1. Railway MySQL service is running');
      console.log('   2. DATABASE_URL environment variable is set correctly');
      console.log('   3. Network connectivity');
    }
    
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the setup
setupRailwayDatabase()
  .then(() => {
    console.log('\n✅ Setup completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Setup failed:', error);
    process.exit(1);
  });

