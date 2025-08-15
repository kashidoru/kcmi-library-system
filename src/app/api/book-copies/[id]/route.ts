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
