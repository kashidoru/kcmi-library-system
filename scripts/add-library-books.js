const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const { getCombinedBookList } = require('./library-books-data')

const prisma = new PrismaClient()

// Helpers ---------------------------------------------------------------

function getRandomCopies() {
  return Math.floor(Math.random() * 4) + 2 // Returns 2-5 copies
}

function generateBookId(index) {
  return `bk${String(index).padStart(3, '0')}`
}

function generateCopyId(index) {
  return `cp${String(index).padStart(3, '0')}`
}

async function convertExistingBooksToNewFormat() {
  console.log('🔄 Converting existing books to new ID format...')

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

    await prisma.book.update({
      where: { id: book.id },
      data: { id: newId }
    })

    await prisma.bookcopy.updateMany({
      where: { bookId: book.id },
      data: { bookId: newId }
    })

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
    nextBkId += 1
  }

  console.log(`🎉 Successfully converted ${oldFormatBooks.length} books to new format`)
}

async function ensureMainLibrarian() {
  console.log('👤 Ensuring main librarian account exists...')

  const email = 'kashidour13@gmail.com'
  const hashedPassword = await bcrypt.hash('Librarian123', 12)
    
    const librarian = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash: hashedPassword,
      firstName: 'Main',
      lastName: 'Librarian',
      role: 'LIBRARIAN',
      status: 'ACTIVE',
      idNumber: 'LIB001',
      librarianRole: 'Head Librarian',
      preApprovedByLibrarian: true,
      emailVerifiedAt: new Date(),
      statusDetail: 'Active main librarian account'
    },
      create: {
        id: 'librarian-main-001',
      email,
        passwordHash: hashedPassword,
      firstName: 'Main',
      lastName: 'Librarian',
        role: 'LIBRARIAN',
        status: 'ACTIVE',
        idNumber: 'LIB001',
      librarianRole: 'Head Librarian',
      preApprovedByLibrarian: true,
      emailVerifiedAt: new Date(),
      statusDetail: 'Active main librarian account',
      dateCreated: new Date()
    }
  })

  console.log(`✅ Main librarian ready: ${librarian.email}`)
}

// Main seeding ---------------------------------------------------------

async function addLibraryBooks() {
  try {
    console.log('📚 Adding library books and ensuring librarian account...')

    await ensureMainLibrarian()
    await convertExistingBooksToNewFormat()

    const { books: booksToAdd, stats: bookStats } = getCombinedBookList()
    console.log(`📖 Processing ${bookStats.uniqueCount} unique books (from ${bookStats.sourceCount} source entries, ${bookStats.duplicatesRemoved} duplicates removed)...`)

    const lastBook = await prisma.book.findFirst({
      orderBy: { id: 'desc' }
    })

    let nextBookId = 1
    if (lastBook && lastBook.id.startsWith('bk')) {
      const lastIdNumber = parseInt(lastBook.id.replace('bk', ''))
      nextBookId = lastIdNumber + 1
    }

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
          skippedCount += 1
          continue
        }
        
        const numberOfCopies = getRandomCopies()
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

        for (let i = 1; i <= numberOfCopies; i += 1) {
          const copyId = generateCopyId(nextCopyId)
          const copyLocation = bookData.shelfLocationPrefix
            ? `${bookData.shelfLocationPrefix} ${bookData.shelfLocation}`.trim()
            : bookData.shelfLocation

          await prisma.bookcopy.create({
            data: {
              id: copyId,
              bookId,
              copyNumber: i,
            condition: bookData.condition,
            status: 'AVAILABLE',
              location: copyLocation,
            dateAcquired: new Date(),
            lastUpdated: new Date(),
              qr: `${bookData.qrCode}-${i}`
            }
          })

          nextCopyId += 1
          totalCopiesAdded += 1
        }

        nextBookId += 1
        addedCount += 1
      } catch (error) {
        console.error(`❌ Error adding book "${bookData.title}":`, error.message)
      }
    }
    
    console.log('\n📊 Book Addition Summary:')
    console.log(`✅ Successfully added: ${addedCount} books`)
    console.log(`⚠️  Skipped (already exist): ${skippedCount} books`)
    console.log(`📚 Total books processed: ${bookStats.uniqueCount}`)
    console.log(`🪄 Copies created: ${totalCopiesAdded}`)
    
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

addLibraryBooks()
  .then(() => {
    console.log('🎉 Book addition completed successfully!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Book addition failed:', error)
    process.exit(1)
  })
