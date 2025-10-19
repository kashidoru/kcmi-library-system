const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function addLibraryBooks() {
  try {
    console.log('📚 Adding library books and main librarian...')
    
    // First, add the main librarian
    console.log('👤 Creating main librarian...')
    const hashedPassword = await bcrypt.hash('jadelawrence13', 10)
    
    const librarian = await prisma.user.upsert({
      where: { email: 'kashidoru13@gmail.com' },
      update: {},
      create: {
        id: 'librarian-main-001',
        email: 'kashidoru13@gmail.com',
        passwordHash: hashedPassword,
        firstName: 'Jade',
        lastName: 'Lawrence',
        role: 'LIBRARIAN',
        status: 'ACTIVE',
        idNumber: 'LIB001',
      }
    })
    
    console.log(`✅ Main librarian created: ${librarian.firstName} ${librarian.lastName} (${librarian.email})`)
    
    const booksToAdd = [
      {
        id: '978-0123456789', // Use ISBN as ID
        title: 'World literature: Asian, African, Islamic and South American',
        author: 'Renato de Guzman Rosales',
        isbn: '978-0123456789',
        isSpecialBook: false,
        specialBookType: null,
        publisher: 'Katha Publishing',
        year: '2010',
        edition: '1st Edition',
        category: 'Literature',
        ddcClassification: '808',
        callNumber: '808 R710',
        shelfLocation: 'Literature Section',
        shelfLocationPrefix: 'Lit',
        pages: 372,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-WL-001',
        totalCopies: 3,
        availableCopies: 3,
        isBorrowable: true,
        isArchived: false,
      },
      {
        id: '978-971-072599-1', // Use ISBN as ID
        title: 'Values and Virtues III: Getting Work Done',
        author: 'Constantina S Arrogante, Erlinda A Bilog, Francisca R Reyes, Teresita T Tanching',
        isbn: '978-971-072599-1',
        isSpecialBook: false,
        specialBookType: null,
        publisher: 'VIBAL Publishing House, Inc.',
        year: '2010',
        edition: 'New Edition',
        category: 'Values Education',
        ddcClassification: '179.9',
        callNumber: '179.9 V249',
        shelfLocation: 'Values Section',
        shelfLocationPrefix: 'Val',
        pages: 298,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-VV-001',
        totalCopies: 2,
        availableCopies: 2,
        isBorrowable: true,
        isArchived: false,
      },
      {
        id: '978-971-07-2900-5', // Use ISBN as ID
        title: 'Our World of MAPEH 3: Teacher\'s Manual and Resource Materials',
        author: 'Hazel P Copiaco, Alvenia P Palu-ay, Rufina A Darilag, Agripino G Darilag, Grace R Sumayo',
        isbn: '978-971-07-2900-5',
        isSpecialBook: false,
        specialBookType: null,
        publisher: 'VIBAL Publishing House, Inc.',
        year: '2013',
        edition: 'K to 12 Edition',
        category: 'Education',
        ddcClassification: '700',
        callNumber: '700 Ou7',
        shelfLocation: 'Education Section',
        shelfLocationPrefix: 'Edu',
        pages: 104,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-MAPEH-001',
        totalCopies: 4,
        availableCopies: 4,
        isBorrowable: true,
        isArchived: false,
        subtitle: 'Teacher\'s Manual and Resource Materials for MAPEH 3, covering Music, Arts, Physical Education, and Health.'
      },
      {
        id: '971-48-0636-4', // Use ISBN as ID
        title: 'Science and Technology for the Future 1: Integrated Science',
        author: 'Teresita A Amasol, Marina Balce, Elvira Galvez, Lourdes F Lozano',
        isbn: '971-48-0636-4',
        isSpecialBook: false,
        specialBookType: null,
        publisher: 'DIWA Learning Systems Inc.',
        year: '2003',
        edition: '1st Edition',
        category: 'Science',
        ddcClassification: '500',
        callNumber: '500 Am14',
        shelfLocation: 'Science Section',
        shelfLocationPrefix: 'Sci',
        pages: 362,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-ST-001',
        totalCopies: 3,
        availableCopies: 3,
        isBorrowable: true,
        isArchived: false,
        subtitle: 'A comprehensive textbook covering integrated science and technology concepts, focusing on the Philippines context.'
      },
      {
        id: '971-642-044-7', // Use ISBN as ID
        title: 'Jose Rizal: Buhay, mga ginawa at mga sinulat ng isang henyo, manunulat, siyentipiko at pambansang bayani',
        author: 'Gregorio F Zaide, Sonia M Zaide',
        isbn: '971-642-044-7',
        isSpecialBook: false,
        specialBookType: null,
        publisher: 'All Nations Publishing',
        year: '2011',
        edition: '1st Edition',
        category: 'History',
        ddcClassification: '959.9092',
        callNumber: '959.9092 Z13',
        shelfLocation: 'History Section',
        shelfLocationPrefix: 'His',
        pages: 545,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-RIZAL-001',
        totalCopies: 2,
        availableCopies: 2,
        isBorrowable: true,
        isArchived: false,
        subtitle: 'Comprehensive biography of Jose Rizal, covering his life, works, and writings as a genius, writer, scientist, and national hero.'
      },
      {
        id: '971-0412-05-1', // Use ISBN as ID
        title: 'National Development Via National Service Training Program - R.R. 9163',
        author: 'Sonia Gasilla Dela Cruz',
        isbn: '971-0412-05-1',
        isSpecialBook: false,
        specialBookType: null,
        publisher: 'Books Atbp. Publishing',
        year: '2010',
        edition: '1st Edition',
        category: 'Education',
        ddcClassification: '378.103',
        callNumber: '378.103 D372',
        shelfLocation: 'Education Section',
        shelfLocationPrefix: 'Edu',
        pages: 366,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-NSTP-001',
        totalCopies: 3,
        availableCopies: 3,
        isBorrowable: true,
        isArchived: false,
        subtitle: 'A comprehensive guide on national development through the National Service Training Program (NSTP) and Civic Welfare Training Service (CWTS) in the Philippines.'
      },
      {
        id: '978-1416607892', // Use ISBN as ID
        title: 'Multiple Intelligences in the Classroom',
        author: 'Thomas Armstrong',
        isbn: '978-1416607892',
        isSpecialBook: false,
        specialBookType: null,
        publisher: 'ASCD',
        year: '2009',
        edition: '3rd Edition',
        category: 'Education',
        ddcClassification: '370.1',
        callNumber: '370.1 Ar58',
        shelfLocation: 'Education Section',
        shelfLocationPrefix: 'Edu',
        pages: 246,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-MI-001',
        totalCopies: 2,
        availableCopies: 2,
        isBorrowable: true,
        isArchived: false,
        subtitle: 'A comprehensive guide to understanding and applying multiple intelligences in educational settings.'
      },
      {
        id: '978-971-0581-64-1', // Use ISBN as ID
        title: 'Conceptual Math and Beyond 7',
        author: 'Reymond Anthony M Quan, Alberto M Madilo, Marc Paul G Fulgencio',
        isbn: '978-971-0581-64-1',
        isSpecialBook: false,
        specialBookType: null,
        publisher: 'Brilliant Creations Publishing, Inc.',
        year: '2015',
        edition: 'K to 12 Edition',
        category: 'Mathematics',
        ddcClassification: '510',
        callNumber: '510 Qu25',
        shelfLocation: 'Math Section',
        shelfLocationPrefix: 'Mat',
        pages: 385,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-CM-001',
        totalCopies: 4,
        availableCopies: 4,
        isBorrowable: true,
        isArchived: false,
        subtitle: 'A textbook for K to 12 education covering conceptual mathematics, including problems, exercises, and teaching methodologies.'
      },
      {
        id: '978-971-07-3463-4', // Use ISBN as ID
        title: 'World History',
        author: 'Mark Alvin M Cruz, Mark Andrew F Fietas, Michael M Mercado',
        isbn: '978-971-07-3463-4',
        isSpecialBook: false,
        specialBookType: null,
        publisher: 'VIBAL Group, Inc.',
        year: '2015',
        edition: '2015 Edition',
        category: 'History',
        ddcClassification: '909',
        callNumber: '909 C889',
        shelfLocation: 'History Section',
        shelfLocationPrefix: 'His',
        pages: 472,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-WH-001',
        totalCopies: 3,
        availableCopies: 3,
        isBorrowable: true,
        isArchived: false,
        subtitle: 'A comprehensive textbook on world history, aligned with the K to 12 curriculum, featuring contributions from multiple authors and consultants.'
      }
    ]
    
    console.log(`📖 Processing ${booksToAdd.length} books...`)
    
    let addedCount = 0
    let skippedCount = 0
    
    for (const bookData of booksToAdd) {
      try {
        // Check if book already exists by ID (which is now ISBN)
        const existingBook = await prisma.book.findUnique({
          where: { id: bookData.id }
        })
        
        if (existingBook) {
          console.log(`⚠️  Book already exists: "${bookData.title}" (ID: ${bookData.id})`)
          skippedCount++
          continue
        }
        
        // Create the book with copies in a transaction
        const result = await prisma.$transaction(async (tx) => {
          // Create the book
          const newBook = await tx.book.create({
            data: bookData
          })
          
          // Create the copies
          const composedCopyLocation = `${bookData.shelfLocationPrefix}${bookData.shelfLocation ? ' ' + bookData.shelfLocation : ''}`
          
          // Generate sequential copy IDs
          const lastCopy = await tx.bookcopy.findFirst({
            orderBy: { id: 'desc' },
            select: { id: true }
          });
          
          let nextCopyNumber = 1;
          if (lastCopy && lastCopy.id.startsWith('cp')) {
            // Extract number from existing ID (e.g., "cp014" -> 14)
            const lastNumber = parseInt(lastCopy.id.replace('cp', ''));
            nextCopyNumber = lastNumber + 1;
          }
          
          const copiesToCreate = Array.from({ length: bookData.totalCopies }, (_, index) => ({
            id: `cp${String(nextCopyNumber + index).padStart(3, '0')}`,
            bookId: newBook.id,
            copyNumber: index + 1,
            condition: bookData.condition,
            status: 'AVAILABLE',
            location: composedCopyLocation,
            dateAcquired: new Date(),
            lastUpdated: new Date(),
          }))
          
          // Create all copies
          const createdCopies = await Promise.all(
            copiesToCreate.map(copyData => 
              tx.bookcopy.create({
                data: copyData,
              })
            )
          )
          
          return { book: newBook, copies: createdCopies }
        })
        
        console.log(`✅ Added: "${result.book.title}" by ${result.book.author} (${result.copies.length} copies)`)
        addedCount++
        
      } catch (error) {
        console.error(`❌ Error adding book "${bookData.title}":`, error.message)
      }
    }
    
    console.log('\n📊 Book Addition Summary:')
    console.log(`✅ Successfully added: ${addedCount} books`)
    console.log(`⚠️  Skipped (already exist): ${skippedCount} books`)
    console.log(`📚 Total books processed: ${booksToAdd.length}`)
    
    // Display final book count
    const totalBooks = await prisma.book.count()
    console.log(`📖 Total books in database: ${totalBooks}`)
    
  } catch (error) {
    console.error('❌ Error in book addition process:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
addLibraryBooks()
  .then(() => {
    console.log('🎉 Book addition completed successfully!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Book addition failed:', error)
    process.exit(1)
  })
