const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function updateBooksShelfLocations() {
  try {
    console.log('📚 Updating books with correct shelf locations and copy counts...')
    
    const bookUpdates = [
      {
        title: 'World literature: Asian, African, Islamic and South American',
        shelfLocation: 'Fi-college',
        totalCopies: 3,
        availableCopies: 3
      },
      {
        title: 'Values and Virtues III: Getting Work Done',
        shelfLocation: 'Fi/HS',
        totalCopies: 2,
        availableCopies: 2
      },
      {
        title: 'Our World of MAPEH 3: Teacher\'s Manual and Resource Materials',
        shelfLocation: 'Fi/E',
        totalCopies: 4,
        availableCopies: 4
      },
      {
        title: 'Science and Technology for the Future 1: Integrated Science',
        shelfLocation: 'Fi/HS',
        totalCopies: 3,
        availableCopies: 3
      },
      {
        title: 'Jose Rizal: Buhay, mga ginawa at mga sinulat ng isang henyo, manunulat, siyentipiko at pambansang bayani',
        shelfLocation: 'Fi-college',
        totalCopies: 2,
        availableCopies: 2
      },
      {
        title: 'National Development Via National Service Training Program - R.R. 9163',
        shelfLocation: 'Fi/HS',
        totalCopies: 3,
        availableCopies: 3
      },
      {
        title: 'Multiple Intelligences in the Classroom',
        shelfLocation: 'Fi/E',
        totalCopies: 2,
        availableCopies: 2
      },
      {
        title: 'Conceptual Math and Beyond 7',
        shelfLocation: 'Fi/HS',
        totalCopies: 4,
        availableCopies: 4
      },
      {
        title: 'World History',
        shelfLocation: 'Fi/E',
        totalCopies: 3,
        availableCopies: 3
      }
    ]
    
    console.log(`📖 Processing ${bookUpdates.length} book updates...`)
    
    let updatedCount = 0
    let notFoundCount = 0
    
    for (const updateData of bookUpdates) {
      try {
        // Find the book by title
        const existingBook = await prisma.book.findFirst({
          where: {
            title: updateData.title
          }
        })
        
        if (!existingBook) {
          console.log(`⚠️  Book not found: "${updateData.title}"`)
          notFoundCount++
          continue
        }
        
        // Update the book with correct shelf location and copy counts
        const updatedBook = await prisma.book.update({
          where: { id: existingBook.id },
          data: {
            shelfLocation: updateData.shelfLocation,
            totalCopies: updateData.totalCopies,
            availableCopies: updateData.availableCopies
          }
        })
        
        console.log(`✅ Updated: "${updatedBook.title}"`)
        console.log(`   📍 Shelf Location: ${updatedBook.shelfLocation}`)
        console.log(`   📚 Copies: ${updatedBook.totalCopies} total, ${updatedBook.availableCopies} available`)
        console.log('')
        updatedCount++
        
      } catch (error) {
        console.error(`❌ Error updating book "${updateData.title}":`, error.message)
      }
    }
    
    console.log('📊 Book Update Summary:')
    console.log(`✅ Successfully updated: ${updatedCount} books`)
    console.log(`⚠️  Not found: ${notFoundCount} books`)
    console.log(`📚 Total books processed: ${bookUpdates.length}`)
    
    // Display final book count and shelf distribution
    const totalBooks = await prisma.book.count()
    console.log(`📖 Total books in database: ${totalBooks}`)
    
    // Show shelf location distribution
    const shelfDistribution = await prisma.book.groupBy({
      by: ['shelfLocation'],
      _count: {
        id: true
      }
    })
    
    console.log('\n📍 Shelf Location Distribution:')
    shelfDistribution.forEach(shelf => {
      console.log(`   ${shelf.shelfLocation}: ${shelf._count.id} books`)
    })
    
  } catch (error) {
    console.error('❌ Error in book update process:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
updateBooksShelfLocations()
  .then(() => {
    console.log('🎉 Book shelf location update completed successfully!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Book update failed:', error)
    process.exit(1)
  })
