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

    const archivedBooks = await prisma.book.findMany({
      where: whereClause,
      orderBy: {
        deletionDate: 'desc',
      },
      include: {
        bookcopy: {
          include: {
            conditionchange: {
              orderBy: {
                date: 'desc'
              }
            }
          }
        }
      }
    })

    // Transform the data to include condition history at the book level
    const archivedBooksWithConditionHistory = archivedBooks.map(book => {
      // Collect all condition changes from all copies
      const allConditionChanges = book.bookcopy.flatMap(copy => 
        copy.conditionchange.map(change => ({
          ...change,
          bookCopyId: copy.id,
          copyNumber: copy.copyNumber
        }))
      ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

      return {
        ...book,
        conditionHistory: allConditionChanges
      }
    })

    return NextResponse.json(archivedBooksWithConditionHistory)
  } catch (error) {
    console.error('Failed to fetch archived books:', error)
    return NextResponse.json(
      { error: 'Failed to fetch archived books' }, 
      { status: 500 }
    )
  }
}
