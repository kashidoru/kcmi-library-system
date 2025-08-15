import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { bookcopy_condition, bookcopy_status } from '@prisma/client'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await request.json()
    
    const updateData: any = {
      condition: data.condition ? data.condition.toUpperCase() as bookcopy_condition : undefined,
      status: data.status ? data.status.toUpperCase() as bookcopy_status : undefined,
      location: data.location,
      lastUpdated: new Date(),
    }

    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key]
      }
    })

    const copy = await prisma.bookcopy.update({
      where: { id },
      data: updateData,
    })

    // Update book counts
    const book = await prisma.book.findUnique({
      where: { id: copy.bookId },
      include: { bookcopy: true },
    })

    if (book) {
      const availableCopies = book.bookcopy.filter(c => c.status === 'AVAILABLE').length
      
      await prisma.book.update({
        where: { id: copy.bookId },
        data: {
          totalCopies: book.bookcopy.length,
          availableCopies: availableCopies,
        },
      })
    }

    return NextResponse.json(copy)
  } catch (error) {
    console.error('Failed to update copy:', error)
    return NextResponse.json(
      { error: 'Failed to update copy' }, 
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const copy = await prisma.bookcopy.findUnique({
      where: { id },
    })

    if (!copy) {
      return NextResponse.json(
        { error: 'Copy not found' },
        { status: 404 }
      )
    }

    // Disallow deletion if this copy is currently borrowed
    if (copy.status === 'BORROWED') {
      return NextResponse.json(
        { error: 'Cannot delete a copy that is currently borrowed. Please return it first.' },
        { status: 400 }
      )
    }

    // Soft-archive the copy: mark LOST to remove from active listings
    await prisma.bookcopy.update({
      where: { id },
      data: {
        status: 'LOST' as bookcopy_status,
        lastUpdated: new Date(),
      },
    })

    // Update book counts
    const book = await prisma.book.findUnique({
      where: { id: copy.bookId },
      include: { bookcopy: true },
    })

    if (book) {
      const availableCopies = book.bookcopy.filter(c => c.status === 'AVAILABLE').length
      
      await prisma.book.update({
        where: { id: copy.bookId },
        data: {
          totalCopies: book.bookcopy.length, // keep total; archived copies still exist
          availableCopies: availableCopies,
        },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete copy:', error)
    return NextResponse.json(
      { error: 'Failed to delete copy' }, 
      { status: 500 }
    )
  }
}
