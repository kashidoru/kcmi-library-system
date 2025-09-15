const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function migrateEssentialData() {
  try {
    console.log('🔄 Migrating essential data to Railway database...')
    
    // Check if we have any users
    const userCount = await prisma.user.count()
    console.log(`👥 Current users: ${userCount}`)
    
    if (userCount === 0) {
      console.log('📝 Creating essential users...')
      
      // Create admin user
      const hashedPassword = await bcrypt.hash('admin123', 10)
      const adminUser = await prisma.user.create({
        data: {
          id: 'admin-001',
          firstName: 'Admin',
          lastName: 'User',
          email: 'admin@kcmi.edu',
          role: 'ADMIN',
          status: 'ACTIVE',
          passwordHash: hashedPassword
        }
      })
      console.log('✅ Admin user created:', adminUser.email)
      
      // Create librarian user (davie villar)
      const librarianPassword = await bcrypt.hash('librarian123', 10)
      const librarianUser = await prisma.user.create({
        data: {
          id: 'librarian-001',
          firstName: 'Davie',
          lastName: 'Villar',
          email: 'davie@school.edu',
          role: 'LIBRARIAN',
          status: 'ACTIVE',
          passwordHash: librarianPassword
        }
      })
      console.log('✅ Librarian user created:', librarianUser.email)
      
      // Create sample student
      const studentPassword = await bcrypt.hash('student123', 10)
      const studentUser = await prisma.user.create({
        data: {
          id: 'student-001',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john.doe@student.kcmi.edu',
          role: 'STUDENT',
          status: 'ACTIVE',
          passwordHash: studentPassword,
          gradeLevel: 'Grade 12'
        }
      })
      console.log('✅ Student user created:', studentUser.email)
    }
    
    // Check if we have any books
    const bookCount = await prisma.book.count()
    console.log(`📚 Current books: ${bookCount}`)
    
    if (bookCount === 0) {
      console.log('📝 Creating sample books...')
      
      const sampleBooks = [
        {
          id: 'book-001',
          title: 'Introduction to Computer Science',
          author: 'John Smith',
          isbn: '978-0123456789',
          publisher: 'Tech Publishers',
          year: '2023',
          edition: '1st Edition',
          category: 'Technology',
          ddcClassification: '004',
          callNumber: 'CS001',
          shelfLocation: 'Tech Section',
          pages: 500,
          condition: 'GOOD',
          availabilityStatus: 'AVAILABLE',
          qrCode: 'QR-CS-001',
          totalCopies: 5,
          availableCopies: 5
        },
        {
          id: 'book-002',
          title: 'Mathematics for Engineers',
          author: 'Dr. Jane Wilson',
          isbn: '978-0987654321',
          publisher: 'Academic Press',
          year: '2022',
          edition: '2nd Edition',
          category: 'Mathematics',
          ddcClassification: '510',
          callNumber: 'MATH001',
          shelfLocation: 'Math Section',
          pages: 400,
          condition: 'GOOD',
          availabilityStatus: 'AVAILABLE',
          qrCode: 'QR-MATH-001',
          totalCopies: 3,
          availableCopies: 3
        },
        {
          id: 'book-003',
          title: 'History of the Philippines',
          author: 'Prof. Maria Santos',
          isbn: '978-1122334455',
          publisher: 'National History Press',
          year: '2021',
          edition: '3rd Edition',
          category: 'History',
          ddcClassification: '959.9',
          callNumber: 'HIST001',
          shelfLocation: 'History Section',
          pages: 600,
          condition: 'GOOD',
          availabilityStatus: 'AVAILABLE',
          qrCode: 'QR-HIST-001',
          totalCopies: 4,
          availableCopies: 4
        }
      ]
      
      for (const bookData of sampleBooks) {
        const book = await prisma.book.create({
          data: bookData
        })
        console.log(`✅ Book created: ${book.title}`)
      }
    }
    
    // Categories are handled as strings in the book model, no separate table needed
    
    console.log('🎉 Essential data migration completed!')
    
    // Display summary
    const finalUserCount = await prisma.user.count()
    const finalBookCount = await prisma.book.count()
    
    console.log('\n📊 Database Summary:')
    console.log(`👥 Users: ${finalUserCount}`)
    console.log(`📚 Books: ${finalBookCount}`)
    
  } catch (error) {
    console.error('❌ Data migration failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the migration
migrateEssentialData()
  .then(() => {
    console.log('✅ Migration completed!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  })
