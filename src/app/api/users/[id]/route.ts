import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { user_status } from '@prisma/client'
import bcrypt from 'bcryptjs'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    let data: any
    // Support both JSON and FormData for flexibility
    const contentType = request.headers.get('content-type') || ''
    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData()
      data = Object.fromEntries(form.entries())
      // If photos are included, upload to Cloudinary first
      const updates: Record<string, string> = {}
      const studentPhoto = form.get('studentPhoto') as File | string | null
      const idPhoto = form.get('idPhoto') as File | string | null
      const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
      async function upload(file: File, type: 'studentPhoto' | 'idPhoto') {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('type', type)
        fd.append('userId', id)
        const res = await fetch(`${baseUrl}/api/upload`, { method: 'POST', body: fd })
        if (!res.ok) throw new Error(await res.text())
        const { url } = await res.json()
        updates[type] = url
      }
      const tasks: Promise<void>[] = []
      const maybeSetDirect = (value: File | string | null | undefined, key: 'studentPhoto' | 'idPhoto') => {
        if (typeof value === 'string' && value.trim() !== '') {
          updates[key] = value.trim()
        } else if (value instanceof File) {
          tasks.push(upload(value, key))
        }
      }
      maybeSetDirect(studentPhoto, 'studentPhoto')
      maybeSetDirect(idPhoto, 'idPhoto')
      if (tasks.length) {
        try { await Promise.all(tasks) } catch (e) { console.error('Photo upload failed on PATCH:', e) }
      }
      data = { ...data, ...updates }
    } else {
      data = await request.json()
      // Accept direct Cloudinary URL/public_id or base64 for photos in JSON
      const looksLikeBase64 = (val: string) => val.startsWith('data:image/') || (val.length > 100 && /^[A-Za-z0-9+/=\n\r]+$/.test(val))
      const sp = data.studentPhoto
      const ip = data.idPhoto
      if (typeof sp === 'string' && sp.trim() !== '') {
        if (!looksLikeBase64(sp)) {
          // direct
          data.studentPhoto = sp.trim()
        } else {
          // leave as is; upstream upload route may be used elsewhere
        }
      }
      if (typeof ip === 'string' && ip.trim() !== '') {
        if (!looksLikeBase64(ip)) {
          data.idPhoto = ip.trim()
        }
      }
    }
    console.log('Updating user:', id, 'with data:', data)
    
    const updateData: any = {}

    // Only update fields that are provided
    if (data.firstName) updateData.firstName = data.firstName.trim()
    if (data.lastName) updateData.lastName = data.lastName.trim()
    if (data.email) updateData.email = data.email.toLowerCase().trim()
    if (data.middleInitial !== undefined) updateData.middleInitial = data.middleInitial?.trim() || null
    // Normalize academic level and clear incompatible fields (match create behavior)
    if (data.academicLevelType !== undefined) {
      const normalized = String(data.academicLevelType || '').toLowerCase() || null
      updateData.academicLevelType = normalized
      // When switching academic level, ensure mutually exclusive fields are consistent
      if (normalized === 'college') {
        updateData.gradeLevel = null
      } else if (normalized === 'elementary' || normalized === 'highschool' || normalized === 'seniorhigh') {
        updateData.course = null
      }
    }
    if (data.gradeLevel !== undefined) updateData.gradeLevel = data.gradeLevel || null
    if (data.course !== undefined) updateData.course = data.course || null
    if (data.department !== undefined) updateData.department = data.department || null
    if (data.librarianRole !== undefined) updateData.librarianRole = data.librarianRole || null
    
    // Note: shsDepartment and shsStrand are not in the database schema, so we ignore them
    
    // Handle photo fields
    if (data.studentPhoto !== undefined) updateData.studentPhoto = data.studentPhoto
    if (data.idPhoto !== undefined) updateData.idPhoto = data.idPhoto

    if (data.status) {
      updateData.status = (data.status as string).toUpperCase() as user_status
    }

    if (data.deactivationReason) {
      updateData.deactivationReason = data.deactivationReason
      updateData.deactivationDate = new Date()
    }

    // Handle password change
    if (data.currentPassword && data.newPassword) {
      // First, get the current user to verify the current password
      const currentUser = await prisma.user.findUnique({
        where: { id },
        select: { passwordHash: true }
      })

      if (!currentUser) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }

      // Verify current password
      if (!currentUser.passwordHash) {
        return NextResponse.json({ error: 'No password set for this account' }, { status: 400 })
      }
      const isCurrentPasswordValid = await bcrypt.compare(
        data.currentPassword,
        currentUser.passwordHash
      )
      if (!isCurrentPasswordValid) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 })
      }

      // Hash the new password
      const hashedNewPassword = await bcrypt.hash(data.newPassword, 10)
      updateData.passwordHash = hashedNewPassword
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