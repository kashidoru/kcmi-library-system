import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookCondition, BookStatus } from '@prisma/client'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const data = await request.json()
    
    // Get the book to check if it exists
    const book = await prisma.book.findUnique({
      where: { id: params.id },
    })

    if (!book) {
      return NextResponse.json(
        { error: 'Book not found' },
        { status: 404 }
      )
    }

    // Get the next copy number
    const existingCopies = await prisma.bookCopy.findMany({
      where: { bookId: params.id },
      orderBy: { copyNumber: 'desc' },
      take: 1,
    })

    const nextCopyNumber = existingCopies.length > 0 
      ? existingCopies[0].copyNumber + 1 
      : 1

    const copy = await prisma.bookCopy.create({
      data: {
        bookId: params.id,
        copyNumber: nextCopyNumber,
        condition: (data.condition || 'GOOD').toUpperCase() as BookCondition,
        status: (data.status || 'AVAILABLE').toUpperCase() as BookStatus,
        location: data.location || book.shelfLocation,
        dateAcquired: new Date(),
        lastUpdated: new Date(),
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
          }
        }
      }
    })

    // Update book counts
    const allCopies = await prisma.bookCopy.findMany({
      where: { bookId: params.id },
    })

    const availableCopies = allCopies.filter(c => c.status === 'AVAILABLE').length

    await prisma.book.update({
      where: { id: params.id },
      data: {
        totalCopies: allCopies.length,
        availableCopies: availableCopies,
      },
    })

    return NextResponse.json(copy)
  } catch (error) {
    console.error('Failed to add copy:', error)
    return NextResponse.json(
      { error: 'Failed to add copy' }, 
      { status: 500 }
    )
  }
}
