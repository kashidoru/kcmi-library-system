import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const dateFilter = searchParams.get('date') || ''

    const whereClause: any = {
      AND: [
        {
          OR: [
            { status: 'LOST' }, // Currently using LOST as archived status
            { status: 'DAMAGED' }, // Also include damaged copies
            { 
              book: {
                isArchived: true // Include copies from archived books
              }
            }
          ]
        },
        {
          OR: [
            {
              book: {
                title: { contains: search }
              }
            },
            {
              book: {
                author: { contains: search }
              }
            },
            {
              book: {
                isbn: { contains: search }
              }
            },
            {
              id: { contains: search }
            }
          ]
        }
      ]
    }

    // Add date filter if provided
    if (dateFilter) {
      whereClause.lastUpdated = {
        gte: new Date(dateFilter),
        lt: new Date(new Date(dateFilter).getTime() + 24 * 60 * 60 * 1000), // Next day
      }
    }

    console.log('Archived copies API - whereClause:', JSON.stringify(whereClause, null, 2));
    
    const archivedCopies = await prisma.bookcopy.findMany({
      where: whereClause,
      orderBy: {
        lastUpdated: 'desc',
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            qrCode: true,
            isArchived: true,
            deletionReason: true
          }
        },
        borrowtransaction: {
          where: {
            returnDate: null // Only active borrows
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            }
          },
          take: 1,
          orderBy: {
            borrowDate: 'desc'
          }
        }
      }
    })
    
    console.log(`Archived copies API - Found ${archivedCopies.length} archived copies`);
    archivedCopies.forEach(copy => {
      console.log(`- Copy ${copy.id}: ${copy.book.title} (Status: ${copy.status})`);
    });

    // Transform copies to include borrower info
    const transformedCopies = archivedCopies.map(copy => ({
      ...copy,
      borrowerId: copy.borrowtransaction[0]?.user?.id || null,
      borrowerName: copy.borrowtransaction[0]?.user ? 
        `${copy.borrowtransaction[0].user.firstName} ${copy.borrowtransaction[0].user.lastName}` : null,
      dueDate: copy.borrowtransaction[0]?.dueDate || null,
      // Use the actual stored archive reason, or book's deletionReason if book was archived, fallback to status-based mapping
      archiveReason: copy.archiveReason || 
                    (copy.book.isArchived && copy.book.deletionReason ? copy.book.deletionReason :
                     copy.status === 'LOST' ? 'Archived (Lost)' : 
                     copy.status === 'DAMAGED' ? 'Archived (Damaged)' : 'Archived'),
      archiveDate: copy.archiveDate || copy.lastUpdated
    }))

    return NextResponse.json(transformedCopies)
  } catch (error) {
    console.error('Failed to fetch archived book copies:', error)
    return NextResponse.json(
      { error: 'Failed to fetch archived book copies' },
      { status: 500 }
    )
  }
}
