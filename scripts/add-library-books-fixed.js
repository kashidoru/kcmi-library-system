const { PrismaClient } = require('@prisma/client')
const { getCombinedBookList } = require('./library-books-data')

const prisma = new PrismaClient()

// Function to generate random number of copies (2-5)
function getRandomCopies() {
  return Math.floor(Math.random() * 4) + 2; // Returns 2, 3, 4, or 5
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
    
    const { books: booksToAdd, stats: bookStats } = getCombinedBookList()

    console.log(`📖 Processing ${bookStats.uniqueCount} unique books (from ${bookStats.sourceCount} source entries, ${bookStats.duplicatesRemoved} duplicates removed)...`)
    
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
          const copyLocation = bookData.shelfLocationPrefix
            ? `${bookData.shelfLocationPrefix} ${bookData.shelfLocation}`.trim()
            : bookData.shelfLocation
          await prisma.bookcopy.create({
            data: {
              id: copyId,
              bookId: bookId,
              copyNumber: i,
              condition: bookData.condition,
              status: 'AVAILABLE',
              location: copyLocation,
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
