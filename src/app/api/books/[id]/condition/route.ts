import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookCondition } from '@prisma/client'

// Define condition hierarchy for validation
const CONDITION_HIERARCHY = {
  'EXCELLENT': 5,
  'GOOD': 4,
  'FAIR': 3,
  'POOR': 2,
  'DAMAGED': 1
}

// Function to validate condition change
function isValidConditionChange(currentCondition: BookCondition, newCondition: BookCondition): boolean {
  const currentLevel = CONDITION_HIERARCHY[currentCondition]
  const newLevel = CONDITION_HIERARCHY[newCondition]
  
  // EXCELLENT can go to any condition
  if (currentCondition === 'EXCELLENT') {
    return true
  }
  
  // GOOD can go to FAIR, POOR, or DAMAGED (but not EXCELLENT)
  if (currentCondition === 'GOOD') {
    return newLevel <= 3
  }
  
  // FAIR can go to POOR or DAMAGED (but not GOOD or EXCELLENT)
  if (currentCondition === 'FAIR') {
    return newLevel <= 2
  }
  
  // POOR can go to DAMAGED (but not FAIR, GOOD, or EXCELLENT)
  if (currentCondition === 'POOR') {
    return newLevel <= 1
  }
  
  // DAMAGED can only stay DAMAGED or go to EXCELLENT (if restored)
  if (currentCondition === 'DAMAGED') {
    return newCondition === 'DAMAGED' || newCondition === 'EXCELLENT'
  }
  
  return false
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const data = await request.json()
    
    // Get the current book with copies and condition history
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      include: { 
        copies: {
          include: {
            conditionHistory: {
              orderBy: {
                date: 'desc'
              }
            }
          }
        }
      },
    })

    if (!book) {
      return NextResponse.json(
        { error: 'Book not found' },
        { status: 404 }
      )
    }

    // Validate the condition change
    if (!isValidConditionChange(book.condition as BookCondition, data.newCondition.toUpperCase() as BookCondition)) {
      return NextResponse.json(
        { error: `Invalid condition change: ${book.condition} cannot be changed to ${data.newCondition}. Please check the condition hierarchy rules.` },
        { status: 400 }
      )
    }

    // Update the book condition
    const updatedBook = await prisma.book.update({
      where: { id: params.id },
      data: {
        condition: data.newCondition.toUpperCase() as BookCondition,
      },
      include: { 
        copies: {
          include: {
            conditionHistory: {
              orderBy: {
                date: 'desc'
              }
            }
          }
        }
      }
    })

    // Create condition change history for each copy
    const conditionChanges = book.copies.map(copy => ({
      bookCopyId: copy.id,
      date: new Date(),
      previousCondition: copy.condition,
      newCondition: data.newCondition.toUpperCase() as BookCondition,
      reason: data.reason,
      librarianId: 'LIB001', // This should come from the authenticated user
    }))

    // Update all copies with the new condition
    await prisma.bookCopy.updateMany({
      where: { bookId: params.id },
      data: {
        condition: data.newCondition.toUpperCase() as BookCondition,
        lastUpdated: new Date(),
      },
    })

    // Create condition change records
    if (conditionChanges.length > 0) {
      await prisma.conditionChange.createMany({
        data: conditionChanges,
      })
    }

    // Fetch the updated book with fresh condition history
    const finalBook = await prisma.book.findUnique({
      where: { id: params.id },
      include: { 
        copies: {
          include: {
            conditionHistory: {
              orderBy: {
                date: 'desc'
              }
            }
          }
        }
      }
    })

    // Transform to include condition history at book level
    if (finalBook) {
      const allConditionChanges = finalBook.copies.flatMap(copy => 
        copy.conditionHistory.map(change => ({
          ...change,
          bookCopyId: copy.id,
          copyNumber: copy.copyNumber
        }))
      ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

      const bookWithConditionHistory = {
        ...finalBook,
        conditionHistory: allConditionChanges
      }

      return NextResponse.json(bookWithConditionHistory)
    }

    return NextResponse.json(updatedBook)
  } catch (error) {
    console.error('Failed to update book condition:', error)
    return NextResponse.json(
      { error: 'Failed to update book condition' }, 
      { status: 500 }
    )
  }
}
