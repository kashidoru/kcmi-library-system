import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        status: 'INACTIVE',
        deactivationReason: 'Registration rejected',
        deactivationDate: new Date(),
      },
    })
    return NextResponse.json(user)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to reject user' }, { status: 500 })
  }
}
