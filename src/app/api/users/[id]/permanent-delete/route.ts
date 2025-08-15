import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Check if user exists and is archived
    const user = await prisma.user.findUnique({
      where: { id: params.id },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    if (user.status !== 'INACTIVE') {
      return NextResponse.json(
        { error: 'Only archived users can be permanently deleted' },
        { status: 400 }
      )
    }

    // Delete related records first (fines, book requests, reservations, borrow transactions)
    await prisma.fine.deleteMany({
      where: { userId: params.id },
    })

    await prisma.bookRequest.deleteMany({
      where: { userId: params.id },
    })

    await prisma.bookReservation.deleteMany({
      where: { userId: params.id },
    })

    await prisma.borrowTransaction.deleteMany({
      where: { userId: params.id },
    })

    // Permanently delete the user
    await prisma.user.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to permanently delete user:', error)
    return NextResponse.json(
      { error: 'Failed to permanently delete user' },
      { status: 500 }
    )
  }
}
