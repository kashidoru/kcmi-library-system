const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

// Function to generate random number of copies (1-3)
function getRandomCopies() {
  return Math.floor(Math.random() * 3) + 1; // Returns 1, 2, or 3
}

// Function to generate book ID in bk001 format
function generateBookId(index) {
  return `bk${String(index).padStart(3, '0')}`;
}

// Function to generate copy ID in cp001 format
function generateCopyId(index) {
  return `cp${String(index).padStart(3, '0')}`;
}

// Function to convert existing books to new ID format
async function convertExistingBooksToNewFormat() {
  try {
    console.log('🔄 Converting existing books to new ID format...')
    
    // Get all books that don't use the new bk format
    const oldFormatBooks = await prisma.book.findMany({
      where: {
        id: {
          not: {
            startsWith: 'bk'
          }
        }
      },
      orderBy: { id: 'asc' }
    })
    
    if (oldFormatBooks.length === 0) {
      console.log('✅ All books already use the new format')
      return
    }
    
    console.log(`📚 Found ${oldFormatBooks.length} books to convert`)
    
    // Get the highest existing bk ID
    const lastBkBook = await prisma.book.findFirst({
      where: { id: { startsWith: 'bk' } },
      orderBy: { id: 'desc' }
    })
    
    let nextBkId = 1
    if (lastBkBook) {
      const lastIdNumber = parseInt(lastBkBook.id.replace('bk', ''))
      nextBkId = lastIdNumber + 1
    }
    
    for (const book of oldFormatBooks) {
      const newId = generateBookId(nextBkId)
      
      // Update the book ID
      await prisma.book.update({
        where: { id: book.id },
        data: { id: newId }
      })
      
      // Update all related bookcopy records
      await prisma.bookcopy.updateMany({
        where: { bookId: book.id },
        data: { bookId: newId }
      })
      
      // Update all other related records
      await prisma.bookreservation.updateMany({
        where: { bookId: book.id },
        data: { bookId: newId }
      })
      
      await prisma.borrowrequest.updateMany({
        where: { bookId: book.id },
        data: { bookId: newId }
      })
      
      await prisma.borrowtransaction.updateMany({
        where: { bookId: book.id },
        data: { bookId: newId }
      })
      
      await prisma.return_transaction.updateMany({
        where: { bookId: book.id },
        data: { bookId: newId }
      })
      
      await prisma.lost_damaged_report.updateMany({
        where: { bookId: book.id },
        data: { bookId: newId }
      })
      
      await prisma.renewal_request.updateMany({
        where: { bookId: book.id },
        data: { bookId: newId }
      })
      
      console.log(`✅ Converted: "${book.title}" (${book.id} → ${newId})`)
      nextBkId++
    }
    
    console.log(`🎉 Successfully converted ${oldFormatBooks.length} books to new format`)
    
  } catch (error) {
    console.error('❌ Error converting books:', error)
    throw error
  }
}

async function addLibraryBooks() {
  try {
    console.log('📚 Adding library books from screenshots...')
    
    // First convert existing books to new format
    await convertExistingBooksToNewFormat()
    
    const booksToAdd = [
      {
        title: 'Values and Virtues III: Getting Work Done',
        author: 'Constantina S Arrogante, Erlinda A Bilog, Francisca R Reyes, Teresita T Tanching',
        isbn: '978-971-072599-1',
        publisher: 'VIBAL Publishing House, Inc.',
        year: '2010',
        edition: 'New Edition',
        category: 'Values Education',
        ddcClassification: '179.9',
        callNumber: '179.9 V249',
        shelfLocation: 'Values Section',
        pages: 298,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-VV-001'
      },
      {
        title: 'Our World of MAPEH 3: Teacher\'s Manual and Resource Materials',
        author: 'Hazel P Copiaco, Alvenia P Palu-ay, Rufina A Darilag, Agripino G Darilag, Grace R Sumayo',
        isbn: '978-971-07-2900-5',
        publisher: 'VIBAL Publishing House, Inc.',
        year: '2013',
        edition: 'K to 12 Edition',
        category: 'Education',
        ddcClassification: '700',
        callNumber: '700 Ou7',
        shelfLocation: 'Education Section',
        pages: 104,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-MAPEH-001'
      },
      {
        title: 'Science and Technology for the Future 1: Integrated Science',
        author: 'Teresita A Amasol, Marina Balce, Elvira Galvez, Lourdes F Lozano',
        isbn: '971-48-0636-4',
        publisher: 'DIWA Learning Systems Inc.',
        year: '2003',
        edition: '1st Edition',
        category: 'Science',
        ddcClassification: '500',
        callNumber: '500 Am14',
        shelfLocation: 'Science Section',
        pages: 362,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-ST-001'
      },
      {
        title: 'Jose Rizal: Buhay, mga ginawa at mga sinulat ng isang henyo, manunulat, siyentipiko at pambansang bayani',
        author: 'Gregorio F Zaide, Sonia M Zaide',
        isbn: '971-642-044-7',
        publisher: 'All Nations Publishing',
        year: '2011',
        edition: '1st Edition',
        category: 'History',
        ddcClassification: '959.9092',
        callNumber: '959.9092 Z13',
        shelfLocation: 'History Section',
        pages: 545,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-RIZAL-001'
      },
      {
        title: 'National Development Via National Service Training Program - R.R. 9163',
        author: 'Sonia Gasilla Dela Cruz',
        isbn: '971-0412-05-1',
        publisher: 'Books Atbp. Publishing',
        year: '2010',
        edition: '1st Edition',
        category: 'Education',
        ddcClassification: '378.103',
        callNumber: '378.103 D372',
        shelfLocation: 'Education Section',
        pages: 366,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-NSTP-001'
      },
      {
        title: 'Multiple Intelligences in the Classroom',
        author: 'Thomas Armstrong',
        isbn: '978-1416607892',
        publisher: 'ASCD',
        year: '2009',
        edition: '3rd Edition',
        category: 'Education',
        ddcClassification: '370.1',
        callNumber: '370.1 Ar58',
        shelfLocation: 'Education Section',
        pages: 246,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-MI-001'
      },
      {
        title: 'Conceptual Math and Beyond 7',
        author: 'Reymond Anthony M Quan, Alberto M Madilo, Marc Paul G Fulgencio',
        isbn: '978-971-0581-64-1',
        publisher: 'Brilliant Creations Publishing, Inc.',
        year: '2015',
        edition: 'K to 12 Edition',
        category: 'Mathematics',
        ddcClassification: '510',
        callNumber: '510 Qu25',
        shelfLocation: 'Math Section',
        pages: 385,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-CM-001'
      },
      {
        title: 'World History',
        author: 'Mark Alvin M Cruz, Mark Andrew F Fietas, Michael M Mercado',
        isbn: '978-971-07-3463-4',
        publisher: 'VIBAL Group, Inc.',
        year: '2015',
        edition: '2015 Edition',
        category: 'History',
        ddcClassification: '909',
        callNumber: '909 C889',
        shelfLocation: 'History Section',
        pages: 472,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-WH-001'
      },
      {
        title: 'Introduction to Computer Science',
        author: 'John Smith, Jane Doe',
        isbn: '978-1234567890',
        publisher: 'Tech Publishing Inc.',
        year: '2023',
        edition: '2nd Edition',
        category: 'Computer Science',
        ddcClassification: '004',
        callNumber: '004 Sm52',
        shelfLocation: 'Computer Science Section',
        pages: 450,
        condition: 'EXCELLENT',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-CS-001'
      },
      {
        title: 'Advanced Mathematics',
        author: 'Dr. Maria Garcia, Prof. Robert Johnson',
        isbn: '978-0987654321',
        publisher: 'Math Publishers Ltd.',
        year: '2022',
        edition: '3rd Edition',
        category: 'Mathematics',
        ddcClassification: '510',
        callNumber: '510 Ga72',
        shelfLocation: 'Math Section',
        pages: 600,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-MATH-001'
      },
      {
        title: 'Modern Physics',
        author: 'Dr. Albert Einstein, Dr. Stephen Hawking',
        isbn: '978-1122334455',
        publisher: 'Physics World',
        year: '2021',
        edition: '1st Edition',
        category: 'Physics',
        ddcClassification: '530',
        callNumber: '530 Ei57',
        shelfLocation: 'Physics Section',
        pages: 800,
        condition: 'EXCELLENT',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-PHYS-001'
      }
    ]
    
    console.log(`📖 Processing ${booksToAdd.length} books...`)
    
    // Get the next available book ID
    const lastBook = await prisma.book.findFirst({
      orderBy: { id: 'desc' }
    })
    
    let nextBookId = 1
    if (lastBook && lastBook.id.startsWith('bk')) {
      const lastIdNumber = parseInt(lastBook.id.replace('bk', ''))
      nextBookId = lastIdNumber + 1
    } else if (lastBook) {
      // If existing books don't use bk format, start from 1
      // We'll convert them later
      nextBookId = 1
    }
    
    // Get the next available copy ID
    const lastCopy = await prisma.bookcopy.findFirst({
      orderBy: { id: 'desc' }
    })
    
    let nextCopyId = 1
    if (lastCopy && lastCopy.id.startsWith('cp')) {
      const lastIdNumber = parseInt(lastCopy.id.replace('cp', ''))
      nextCopyId = lastIdNumber + 1
    }
    
    let addedCount = 0
    let skippedCount = 0
    let totalCopiesAdded = 0
    
    for (const bookData of booksToAdd) {
      try {
        // Check if book already exists by ISBN
        const existingBook = await prisma.book.findFirst({
          where: {
            OR: [
              { isbn: bookData.isbn },
              { title: bookData.title }
            ]
          }
        })
        
        if (existingBook) {
          console.log(`⚠️  Book already exists: "${bookData.title}" (ISBN: ${bookData.isbn})`)
          skippedCount++
          continue
        }
        
        // Generate random number of copies (1-3)
        const numberOfCopies = getRandomCopies()
        
        // Create the book with generated ID
        const bookId = generateBookId(nextBookId)
        const newBook = await prisma.book.create({
          data: {
            id: bookId,
            ...bookData,
            totalCopies: numberOfCopies,
            availableCopies: numberOfCopies
          }
        })
        
        console.log(`✅ Added: "${newBook.title}" by ${newBook.author} (${numberOfCopies} copies)`)
        
        // Create individual copies
        for (let i = 1; i <= numberOfCopies; i++) {
          const copyId = generateCopyId(nextCopyId)
          await prisma.bookcopy.create({
            data: {
              id: copyId,
              bookId: bookId,
              copyNumber: i,
              condition: bookData.condition,
              status: 'AVAILABLE',
              location: bookData.shelfLocation,
              qr: `${bookData.qrCode}-${i}`,
              lastUpdated: new Date()
            }
          })
          nextCopyId++
          totalCopiesAdded++
        }
        
        nextBookId++
        addedCount++
        
      } catch (error) {
        console.error(`❌ Error adding book "${bookData.title}":`, error.message)
      }
    }
    
    console.log('\n📊 Book Addition Summary:')
    console.log(`✅ Successfully added: ${addedCount} books`)
    console.log(`📚 Total copies created: ${totalCopiesAdded}`)
    console.log(`⚠️  Skipped (already exist): ${skippedCount} books`)
    console.log(`📖 Total books processed: ${booksToAdd.length}`)
    
    // Display final book count
    const totalBooks = await prisma.book.count()
    const totalBookCopies = await prisma.bookcopy.count()
    console.log(`📖 Total books in database: ${totalBooks}`)
    console.log(`📚 Total book copies in database: ${totalBookCopies}`)
    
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
