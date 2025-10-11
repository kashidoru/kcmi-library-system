import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const bookId = searchParams.get('bookId')
    
    let copies: any[] = []
    
    if (bookId) {
      // Get copies for a specific book
      copies = await prisma.bookcopy.findMany({
        where: { 
          bookId,
          status: { not: 'LOST' } // Exclude archived copies
        },
        orderBy: { dateAcquired: 'desc' },
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              isbn: true,
              qrCode: true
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
    } else {
      // Get all active copies
      console.log('Regular copies API - Fetching active copies (excluding LOST status)');
      copies = await prisma.bookcopy.findMany({
        where: { 
          status: { not: 'LOST' } // Exclude archived copies
        },
        orderBy: { dateAcquired: 'desc' },
        take: 100,
        include: {
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              isbn: true,
              qrCode: true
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
      console.log(`Regular copies API - Found ${copies.length} active copies`);
    }
    
    // Transform copies to include borrower info and conditionHistory for compatibility
    const transformedCopies = copies.map(copy => ({
      ...copy,
      borrowerId: copy.borrowtransaction[0]?.user?.id || null,
      borrowerName: copy.borrowtransaction[0]?.user ? 
        `${copy.borrowtransaction[0].user.firstName} ${copy.borrowtransaction[0].user.lastName}` : null,
      dueDate: copy.borrowtransaction[0]?.dueDate || null,
      conditionHistory: []
    }))
    
    return NextResponse.json(transformedCopies)
  } catch (error) {
    console.error('Error fetching book copies:', error)
    return NextResponse.json(
      { error: 'Failed to fetch book copies' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { bookId, copyNumber, condition, status, location, locationSpec, qr, dateAcquired, userId, dueDate } = body
    
    // Validate required fields (location will be derived from book.shelfLocationPrefix)
    if (!bookId || !condition || !status) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate user selection for borrowed/reserved status
    if ((status === 'BORROWED' || status === 'RESERVED') && !userId) {
      return NextResponse.json(
        { error: 'User selection is required for borrowed/reserved status' },
        { status: 400 }
      )
    }

    // Validate due date for borrowed status
    if (status === 'BORROWED' && !dueDate) {
      return NextResponse.json(
        { error: 'Due date is required for borrowed status' },
        { status: 400 }
      )
    }

    // Get the book to check if it exists
    const book = await prisma.book.findUnique({
      where: { id: bookId }
    })

    if (!book) {
      return NextResponse.json(
        { error: 'Book not found' },
        { status: 404 }
      )
    }

    // Get the next copy number if not provided
    let nextCopyNumber = copyNumber
    if (!nextCopyNumber) {
      const existingCopies = await prisma.bookcopy.findMany({
        where: { bookId },
        orderBy: { copyNumber: 'desc' },
        take: 1,
      })
      nextCopyNumber = existingCopies.length > 0 ? existingCopies[0].copyNumber + 1 : 1
    }

    // Compose location from selected base (location) or default prefix, plus optional specification
    const baseLocation = (typeof location === 'string' && location.trim().length > 0)
      ? String(location)
      : 'Fi'
    const spec = (typeof locationSpec === 'string' && locationSpec.trim().length > 0)
      ? ` ${locationSpec.trim()}`
      : ''
    const derivedLocation = `${baseLocation}${spec}`

    // Generate sequential copy ID
    const lastCopy = await prisma.bookcopy.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true }
    });
    
    let nextCopyId = 'cp001';
    if (lastCopy && lastCopy.id.startsWith('cp')) {
      // Extract number from existing ID (e.g., "cp014" -> 14)
      const lastNumber = parseInt(lastCopy.id.replace('cp', ''));
      const nextNumber = lastNumber + 1;
      nextCopyId = `cp${String(nextNumber).padStart(3, '0')}`;
    }

    // Create new book copy
    const newCopy = await prisma.bookcopy.create({
      data: {
        id: nextCopyId,
        bookId,
        copyNumber: nextCopyNumber,
        condition: condition.toUpperCase() as any,
        status: status.toUpperCase() as any,
        location: derivedLocation,
        qr: qr || null,
        dateAcquired: dateAcquired ? new Date(dateAcquired) : new Date(),
        lastUpdated: new Date(),
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            qrCode: true
          }
        }
      }
    })

    // Create borrow transaction if status is BORROWED or RESERVED
    if ((status === 'BORROWED' || status === 'RESERVED') && userId) {
      await prisma.borrowtransaction.create({
        data: {
          id: `bt-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
          userId,
          bookId,
          bookCopyId: newCopy.id,
          borrowDate: new Date(),
          dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // Default 14 days
          returnDate: null,
          initialCondition: condition.toUpperCase() as any,
          returnCondition: null,
          status: 'ACTIVE',
          librarianId: null,
          notes: null,
        }
      })
    }

    // Update book counts
    const allCopies = await prisma.bookcopy.findMany({
      where: { bookId },
    })

    const availableCopies = allCopies.filter(c => c.status === 'AVAILABLE').length

    await prisma.book.update({
      where: { id: bookId },
      data: {
        totalCopies: allCopies.length,
        availableCopies: availableCopies,
      },
    })

    return NextResponse.json(newCopy, { status: 201 })
  } catch (error) {
    console.error('Error creating book copy:', error)
    return NextResponse.json(
      { error: 'Failed to create book copy' },
      { status: 500 }
    )
  }
}
