import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { UserStatus } from '@prisma/client'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await request.json()
    console.log('Updating user:', id, 'with data:', data)
    
    const updateData: any = {}

    // Only update fields that are provided
    if (data.firstName) updateData.firstName = data.firstName.trim()
    if (data.lastName) updateData.lastName = data.lastName.trim()
    if (data.email) updateData.email = data.email.toLowerCase().trim()
    if (data.middleInitial !== undefined) updateData.middleInitial = data.middleInitial?.trim() || null
    if (data.gradeLevel !== undefined) updateData.gradeLevel = data.gradeLevel || null
    if (data.course !== undefined) updateData.course = data.course || null
    if (data.department !== undefined) updateData.department = data.department || null
    if (data.librarianRole !== undefined) updateData.librarianRole = data.librarianRole || null

    if (data.status) {
      updateData.status = data.status.toUpperCase() as UserStatus
    }

    if (data.deactivationReason) {
      updateData.deactivationReason = data.deactivationReason
      updateData.deactivationDate = new Date()
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
    })

    console.log('User updated successfully:', user.id)
    return NextResponse.json(user)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    console.log('Deleting user:', id)
    
    await prisma.user.delete({
      where: { id },
    })

    console.log('User deleted successfully:', id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 })
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    console.log('Fetching user:', id)
    
    const user = await prisma.user.findUnique({
      where: { id },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    console.log('User found:', user.id)
    return NextResponse.json(user)
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 })
  }
}