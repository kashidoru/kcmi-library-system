import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await request.json()

    if (!data.status) {
      return NextResponse.json(
        { error: 'Status is required' },
        { status: 400 }
      )
    }

    const updatedCopy = await prisma.bookcopy.update({
      where: { id },
      data: {
        status: data.status.toUpperCase() as any,
        lastUpdated: new Date(),
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            qrCode: true,
          },
        },
        conditionchange: {
          orderBy: {
            date: 'desc'
          }
        }
      },
    })

    return NextResponse.json(updatedCopy)
  } catch (error) {
    console.error('Failed to update book copy:', error)
    return NextResponse.json(
      { error: 'Failed to update book copy' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await request.json()

    // Get the current book copy to check for condition changes
    const currentCopy = await prisma.bookcopy.findUnique({
      where: { id },
      select: { condition: true }
    })

    if (!currentCopy) {
      return NextResponse.json(
        { error: 'Book copy not found' },
        { status: 404 }
      )
    }

    // Prepare update data
    const updateData: any = {
      lastUpdated: new Date(),
    }

    // Add status if provided
    if (data.status) {
      updateData.status = data.status.toUpperCase()
    }

    // Add condition if provided
    if (data.condition) {
      updateData.condition = data.condition
    }

    // Update the book copy
    const updatedCopy = await prisma.bookcopy.update({
      where: { id },
      data: updateData,
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            qrCode: true,
          },
        },
        conditionchange: {
          orderBy: {
            date: 'desc'
          }
        }
      },
    })

    // Create condition history record if condition changed
    if (data.condition && currentCopy.condition !== data.condition) {
      console.log('Creating condition history record:', {
        bookCopyId: id,
        previousCondition: currentCopy.condition,
        newCondition: data.condition,
        reason: data.reason || 'Condition updated via book management',
        librarianId: data.librarianId || 'system',
      })
      
      await prisma.conditionchange.create({
        data: {
          id: `cc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          bookCopyId: id,
          date: new Date(),
          previousCondition: currentCopy.condition as any,
          newCondition: data.condition as any,
          reason: data.reason || 'Condition updated via book management',
          librarianId: data.librarianId || 'system',
        },
      })
      
      console.log('Condition history record created successfully')
    } else {
      console.log('No condition change detected:', {
        currentCondition: currentCopy.condition,
        newCondition: data.condition,
        conditionChanged: data.condition && currentCopy.condition !== data.condition
      })
    }

    return NextResponse.json(updatedCopy)
  } catch (error) {
    console.error('Failed to update book copy:', error)
    return NextResponse.json(
      { error: 'Failed to update book copy' },
      { status: 500 }
    )
  }
}
