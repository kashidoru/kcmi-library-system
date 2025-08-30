import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const dateFilter = searchParams.get('date') || ''

    const whereClause: any = {
      isArchived: true,
      OR: [
        { title: { contains: search } },
        { author: { contains: search } },
        { isbn: { contains: search } },
        { callNumber: { contains: search } },
      ],
    }

    // Add date filter if provided
    if (dateFilter) {
      whereClause.deletionDate = {
        gte: new Date(dateFilter),
        lt: new Date(new Date(dateFilter).getTime() + 24 * 60 * 60 * 1000), // Next day
      }
    }

    // Only select fields that definitely exist in the database
    const archivedBooks = await prisma.book.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        author: true,
        isbn: true,
        callNumber: true,
        category: true,
        publisher: true,
        year: true,
        edition: true,
        pages: true,
        condition: true,
        availabilityStatus: true,
        qrCode: true,
        dateAdded: true,
        totalCopies: true,
        availableCopies: true,
        deletionDate: true,
        deletionReason: true,
        isArchived: true,
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true,
            status: true,
            location: true,
            dateAcquired: true,
            lastUpdated: true,
            conditionchange: {
              select: {
                id: true,
                date: true,
                previousCondition: true,
                newCondition: true,
                reason: true,
                librarianId: true
              },
              orderBy: {
                date: 'desc'
              }
            }
          }
        }
      },
      orderBy: {
        deletionDate: 'desc',
      }
    })

    // Transform the data to include condition history at the book level
    const archivedBooksWithConditionHistory = archivedBooks.map((book: any) => {
      // Collect all condition changes from all copies
      const allConditionChanges = (book.bookcopy || []).flatMap((copy: any) => 
        (copy.conditionchange || []).map((change: any) => ({
          ...change,
          bookCopyId: copy.id,
          copyNumber: copy.copyNumber
        }))
      ).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())

      // Return book with condition history and default values for new fields
      return {
        ...book,
        conditionHistory: allConditionChanges,
        // Add new fields with defaults until database is migrated
        shelfLocationPrefix: 'Fi', // Default value
        courseProgram: null, // Default value
        isBorrowable: true // Default value
      }
    })

    return NextResponse.json(archivedBooksWithConditionHistory)
  } catch (error) {
    console.error('Failed to fetch archived books:', error)
    
    // Return a more detailed error response
    return NextResponse.json(
      { 
        error: 'Failed to fetch archived books',
        details: error instanceof Error ? error.message : 'Unknown error'
      }, 
      { status: 500 }
    )
  }
}
