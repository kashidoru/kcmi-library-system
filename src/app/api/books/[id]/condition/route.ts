import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { book_condition } from '@prisma/client'
import { BookConditionService } from '../../../../../lib/services/book-condition-service'

// Define condition hierarchy for validation (strict - no improvements allowed)
const CONDITION_HIERARCHY: Record<book_condition, number> = {
  'EXCELLENT': 5,
  'GOOD': 4,
  'FAIR': 3,
  'POOR': 2,
  'DAMAGED': 1
}

// Function to validate condition change (strict hierarchy - no improvements)
function isValidConditionChange(currentCondition: book_condition, newCondition: book_condition): boolean {
  // EXCELLENT → Any condition (can deteriorate to any level)
  if (currentCondition === 'EXCELLENT') {
    return true
  }
  
  // GOOD → Only FAIR, POOR, DAMAGED (cannot improve to EXCELLENT)
  if (currentCondition === 'GOOD') {
    return ['FAIR', 'POOR', 'DAMAGED'].includes(newCondition)
  }
  
  // FAIR → Only POOR, DAMAGED (cannot improve to GOOD or EXCELLENT)
  if (currentCondition === 'FAIR') {
    return ['POOR', 'DAMAGED'].includes(newCondition)
  }
  
  // POOR → Only DAMAGED (cannot improve to FAIR, GOOD, or EXCELLENT)
  if (currentCondition === 'POOR') {
    return newCondition === 'DAMAGED'
  }
  
  // DAMAGED → Only DAMAGED (cannot improve at all - book is permanently damaged)
  if (currentCondition === 'DAMAGED') {
    return newCondition === 'DAMAGED'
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
        bookcopy: {
          include: {
            conditionchange: {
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
    if (!isValidConditionChange(book.condition as book_condition, data.newCondition.toUpperCase() as book_condition)) {
      return NextResponse.json(
        { error: `Invalid condition change: ${book.condition} cannot be changed to ${data.newCondition}. Books cannot improve in condition - only deteriorate or stay the same.` },
        { status: 400 }
      )
    }

    // Update the book condition
    const updatedBook = await prisma.book.update({
      where: { id: params.id },
      data: {
        condition: data.newCondition.toUpperCase() as book_condition,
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

    // Update condition for each copy using the condition service
    const updatePromises = book.bookcopy.map(copy => 
      BookConditionService.manualConditionUpdate({
        bookCopyId: copy.id,
        newCondition: data.newCondition.toUpperCase() as book_condition,
        reason: data.reason,
        librarianId: 'LIB001', // This should come from the authenticated user
        notes: 'Manual condition update via book management'
      })
    )

    // Wait for all condition updates to complete
    const updateResults = await Promise.all(updatePromises)
    const successCount = updateResults.filter(result => result).length

    if (successCount !== book.bookcopy.length) {
      console.warn(`Book Condition API: Only ${successCount}/${book.bookcopy.length} copies were updated successfully`)
    }

    // Fetch the updated book with fresh condition history
    const finalBook = await prisma.book.findUnique({
      where: { id: params.id },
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

    // Transform to include condition history at book level
    if (finalBook) {
      const allConditionChanges = finalBook.bookcopy.flatMap((copy: any) => 
        copy.conditionchange.map((change: any) => ({
          ...change,
          bookCopyId: copy.id,
          copyNumber: copy.copyNumber
        }))
      ).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())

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
