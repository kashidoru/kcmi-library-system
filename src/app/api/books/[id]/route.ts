import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookCondition, BookStatus } from '@prisma/client'

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const data = await request.json()
    
    const updateData: any = {
      isbn: data.isbn,
      title: data.title,
      subtitle: data.subtitle || null,
      author: data.author,
      publisher: data.publisher,
      year: data.year || '',
      edition: data.edition || '',
      category: data.category || '',
      ddcClassification: data.ddc || '',
      callNumber: data.callNumber || '',
      shelfLocation: data.location || '',
      pages: parseInt(data.pages) || 0,
    }

    const book = await prisma.book.update({
      where: { id: params.id },
      data: updateData,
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

    // Transform to include condition history at book level
    const allConditionChanges = book.copies.flatMap(copy => 
      copy.conditionHistory.map(change => ({
        ...change,
        bookCopyId: copy.id,
        copyNumber: copy.copyNumber
      }))
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    const bookWithConditionHistory = {
      ...book,
      conditionHistory: allConditionChanges
    }

    return NextResponse.json(bookWithConditionHistory)
  } catch (error) {
    console.error('Failed to update book:', error)
    return NextResponse.json(
      { error: 'Failed to update book' }, 
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { reason } = await request.json()

    // Prevent archiving if there are active/overdue borrows for this book
    const activeBorrows = await prisma.borrowtransaction.count({
      where: {
        bookId: params.id,
        status: { in: ['ACTIVE', 'OVERDUE'] },
      },
    })

    if (activeBorrows > 0) {
      return NextResponse.json(
        { error: 'Cannot delete/archive a book that is currently borrowed. Please return all copies first.' },
        { status: 400 }
      )
    }

    // Archive the book instead of deleting it
    const book = await prisma.book.update({
      where: { id: params.id },
      data: {
        isArchived: true,
        deletionReason: reason,
        deletionDate: new Date(),
      },
      include: {
        bookcopy: {
          include: {
            conditionchange: {
              orderBy: {
                date: 'desc',
              },
            },
          },
        },
      },
    })

    // Transform to include condition history at book level
    const allConditionChanges = book.bookcopy
      .flatMap((copy) =>
        copy.conditionchange.map((change) => ({
          ...change,
          bookCopyId: copy.id,
          copyNumber: copy.copyNumber,
        }))
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    const bookWithConditionHistory = {
      ...book,
      conditionHistory: allConditionChanges,
    }

    return NextResponse.json(bookWithConditionHistory)
  } catch (error) {
    console.error('Failed to archive book:', error)
    return NextResponse.json(
      { error: 'Failed to archive book' }, 
      { status: 500 }
    )
  }
}
