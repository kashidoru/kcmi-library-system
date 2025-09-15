const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function fixRemainingShelfLocations() {
  try {
    console.log('📚 Fixing remaining shelf locations...')
    
    // Get all books that still have old shelf locations
    const booksToFix = await prisma.book.findMany({
      where: {
        OR: [
          { shelfLocation: 'Tech Section' },
          { shelfLocation: 'Math Section' },
          { shelfLocation: 'History Section' },
          { shelfLocation: 'Education Section' },
          { shelfLocation: 'Science Section' },
          { shelfLocation: 'Values Section' }
        ]
      }
    })
    
    console.log(`📖 Found ${booksToFix.length} books to fix...`)
    
    let updatedCount = 0
    
    for (const book of booksToFix) {
      try {
        let newShelfLocation = ''
        
        // Determine shelf location based on book content and category
        if (book.category === 'Technology' || book.title.toLowerCase().includes('computer') || book.title.toLowerCase().includes('science')) {
          newShelfLocation = 'Fi/HS' // Science and technology books are typically high school level
        } else if (book.category === 'Mathematics' || book.title.toLowerCase().includes('math')) {
          newShelfLocation = 'Fi/HS' // Math books are typically high school level
        } else if (book.category === 'History' || book.title.toLowerCase().includes('history')) {
          newShelfLocation = 'Fi-college' // History books are typically college level
        } else if (book.category === 'Education' || book.title.toLowerCase().includes('teacher') || book.title.toLowerCase().includes('classroom')) {
          newShelfLocation = 'Fi-college' // Education books are typically college level
        } else if (book.category === 'Literature' || book.title.toLowerCase().includes('literature')) {
          newShelfLocation = 'Fi-college' // Literature books are typically college level
        } else {
          newShelfLocation = 'Fi/HS' // Default to high school level
        }
        
        // Update the book
        const updatedBook = await prisma.book.update({
          where: { id: book.id },
          data: {
            shelfLocation: newShelfLocation
          }
        })
        
        console.log(`✅ Updated: "${updatedBook.title}"`)
        console.log(`   📍 Old: ${book.shelfLocation} → New: ${updatedBook.shelfLocation}`)
        console.log('')
        updatedCount++
        
      } catch (error) {
        console.error(`❌ Error updating book "${book.title}":`, error.message)
      }
    }
    
    console.log('📊 Shelf Location Fix Summary:')
    console.log(`✅ Successfully updated: ${updatedCount} books`)
    
    // Show final shelf location distribution
    const shelfDistribution = await prisma.book.groupBy({
      by: ['shelfLocation'],
      _count: {
        id: true
      }
    })
    
    console.log('\n📍 Final Shelf Location Distribution:')
    shelfDistribution.forEach(shelf => {
      console.log(`   ${shelf.shelfLocation}: ${shelf._count.id} books`)
    })
    
  } catch (error) {
    console.error('❌ Error in shelf location fix process:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
fixRemainingShelfLocations()
  .then(() => {
    console.log('🎉 Shelf location fix completed successfully!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Shelf location fix failed:', error)
    process.exit(1)
  })
