import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Valid condition enum values
const VALID_CONDITIONS = ['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'] as const
type BookCondition = typeof VALID_CONDITIONS[number]

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { recoveryNotes, recoveryCondition } = body

    // Validate required fields
    if (!recoveryNotes || !recoveryCondition) {
      return NextResponse.json(
        { error: 'Recovery notes and condition are required' },
        { status: 400 }
      )
    }

    // Validate and normalize condition
    const normalizedCondition = recoveryCondition.toUpperCase().trim() as BookCondition
    if (!VALID_CONDITIONS.includes(normalizedCondition)) {
      return NextResponse.json(
        { error: `Invalid condition. Must be one of: ${VALID_CONDITIONS.join(', ')}` },
        { status: 400 }
      )
    }

    // Check if the copy exists and is archived
    const copy = await prisma.bookcopy.findUnique({
      where: { id },
    })

    if (!copy) {
      return NextResponse.json(
        { error: 'Book copy not found' },
        { status: 404 }
      )
    }

    // Only allow restoring LOST or DAMAGED copies (our archived statuses)
    if (copy.status !== 'LOST' && copy.status !== 'DAMAGED') {
      return NextResponse.json(
        { error: 'Only lost or damaged book copies can be restored' },
        { status: 400 }
      )
    }

    // Get a valid librarian ID (try multiple strategies to find an active librarian)
    let librarianId: string | null = null
    try {
      // Strategy 1: Try to find by ID or idNumber LIB001
      const librarianById = await prisma.user.findFirst({
        where: {
          OR: [
            { id: 'LIB001' },
            { idNumber: 'LIB001' }
          ]
        },
        select: { id: true }
      })
      
      if (librarianById) {
        librarianId = librarianById.id
      } else {
        // Strategy 2: Get any active librarian
        const anyLibrarian = await prisma.user.findFirst({
          where: {
            role: 'LIBRARIAN',
            status: 'ACTIVE'
          },
          select: { id: true },
          orderBy: { dateCreated: 'asc' }
        })
        
        if (anyLibrarian) {
          librarianId = anyLibrarian.id
        } else {
          // Strategy 3: Get librarian by email (kashidour13@gmail.com from setup)
          const librarianByEmail = await prisma.user.findFirst({
            where: {
              email: 'kashidour13@gmail.com',
              role: 'LIBRARIAN'
            },
            select: { id: true }
          })
          
          if (librarianByEmail) {
            librarianId = librarianByEmail.id
          }
        }
      }
      
      if (!librarianId) {
        throw new Error('No active librarian found in database. Please ensure at least one librarian account exists.')
      }
    } catch (librarianError) {
      console.error('Error finding librarian:', librarianError)
      return NextResponse.json(
        { error: 'System error: Could not find a valid librarian account. Please contact system administrator.' },
        { status: 500 }
      )
    }

    // Use transaction to restore copy and create condition change record
    const result = await prisma.$transaction(async (tx) => {
      // Normalize previous condition to ensure it matches enum
      const previousCondition = (String(copy.condition).toUpperCase().trim() as BookCondition) || 'FAIR'
      
      // Restore the copy by setting status to AVAILABLE with new condition
      const restoredCopy = await tx.bookcopy.update({
        where: { id },
        data: {
          status: 'AVAILABLE',
          condition: normalizedCondition as any,
          lastUpdated: new Date(),
        },
      })

      // Create condition change record
      await tx.conditionchange.create({
        data: {
          id: `cc_${Date.now()}_${id}_${Math.random().toString(36).slice(2, 9)}`,
          bookCopyId: id,
          previousCondition: previousCondition,
          newCondition: normalizedCondition,
          reason: `RECOVERY: ${recoveryNotes.trim()}`,
          librarianId: librarianId,
          date: new Date(),
        },
      })

      // Get the book with all copies to update counts and check if it needs to be restored
      const book = await tx.book.findUnique({
        where: { id: restoredCopy.bookId },
        include: { bookcopy: true },
      })

      if (book) {
        // Calculate available copies count
        const availableCopies = book.bookcopy.filter(c => c.status === 'AVAILABLE').length
        
        // Prepare update data for the book
        const bookUpdateData: any = {
          totalCopies: book.bookcopy.length,
          availableCopies: availableCopies,
        }

        // If the book was archived (isArchived = true), restore it so it appears in books tab
        // This happens when all copies were lost/damaged and the book was automatically archived
        if (book.isArchived) {
          bookUpdateData.isArchived = false
          bookUpdateData.deletionDate = null
          bookUpdateData.deletionReason = null
        }

        // Update the book with counts and potentially restore it
        await tx.book.update({
          where: { id: restoredCopy.bookId },
          data: bookUpdateData,
        })
      }

      return restoredCopy
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Failed to restore book copy:', error)
    
    // Provide more detailed error message
    const errorMessage = error?.message || 'Failed to restore book copy'
    const isPrismaError = error?.code?.startsWith('P')
    
    return NextResponse.json(
      { 
        error: 'Failed to restore book copy',
        details: isPrismaError ? errorMessage : undefined
      }, 
      { status: 500 }
    )
  }
}
