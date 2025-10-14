const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function addLibraryBooks() {
  try {
    console.log('📚 Adding library books from screenshots...')
    
    const booksToAdd = [
      {
        id: 'book-world-lit-001',
        title: 'World literature: Asian, African, Islamic and South American',
        author: 'Renato de Guzman Rosales',
        isbn: '978-0123456789',
        publisher: 'Katha Publishing',
        year: '2010',
        edition: '1st Edition',
        category: 'Literature',
        ddcClassification: '808',
        callNumber: '808 R710',
        shelfLocation: 'Literature Section',
        pages: 372,
        condition: 'GOOD',
        availabilityStatus: 'AVAILABLE',
        qrCode: 'QR-WL-001',
        totalCopies: 3,
        availableCopies: 3,
      },
      {
        id: 'book-values-virtues-001',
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
        qrCode: 'QR-VV-001',
        totalCopies: 2,
        availableCopies: 2,
      },
      {
        id: 'book-mapeh-001',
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
        qrCode: 'QR-MAPEH-001',
        totalCopies: 4,
        availableCopies: 4,
        description: 'Teacher\'s Manual and Resource Materials for MAPEH 3, covering Music, Arts, Physical Education, and Health.'
      },
      {
        id: 'book-science-tech-001',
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
        qrCode: 'QR-ST-001',
        totalCopies: 3,
        availableCopies: 3,
        description: 'A comprehensive textbook covering integrated science and technology concepts, focusing on the Philippines context.'
      },
      {
        id: 'book-rizal-001',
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
        qrCode: 'QR-RIZAL-001',
        totalCopies: 2,
        availableCopies: 2,
        description: 'Comprehensive biography of Jose Rizal, covering his life, works, and writings as a genius, writer, scientist, and national hero.'
      },
      {
        id: 'book-nstp-001',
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
        qrCode: 'QR-NSTP-001',
        totalCopies: 3,
        availableCopies: 3,
        description: 'A comprehensive guide on national development through the National Service Training Program (NSTP) and Civic Welfare Training Service (CWTS) in the Philippines.'
      },
      {
        id: 'book-multiple-intel-001',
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
        qrCode: 'QR-MI-001',
        totalCopies: 2,
        availableCopies: 2,
        description: 'A comprehensive guide to understanding and applying multiple intelligences in educational settings.'
      },
      {
        id: 'book-conceptual-math-001',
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
        qrCode: 'QR-CM-001',
        totalCopies: 4,
        availableCopies: 4,
        description: 'A textbook for K to 12 education covering conceptual mathematics, including problems, exercises, and teaching methodologies.'
      },
      {
        id: 'book-world-history-001',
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
        qrCode: 'QR-WH-001',
        totalCopies: 3,
        availableCopies: 3,
        description: 'A comprehensive textbook on world history, aligned with the K to 12 curriculum, featuring contributions from multiple authors and consultants.'
      }
    ]
    
    console.log(`📖 Processing ${booksToAdd.length} books...`)
    
    let addedCount = 0
    let skippedCount = 0
    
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
        
        // Create the book (map optional description -> subtitle; Prisma model has no description)
        const { description, ...rest } = bookData
        const createData = description ? { ...rest, subtitle: description } : rest
        const newBook = await prisma.book.create({
          data: createData
        })
        
        console.log(`✅ Added: "${newBook.title}" by ${newBook.author} (${newBook.totalCopies} copies)`)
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
