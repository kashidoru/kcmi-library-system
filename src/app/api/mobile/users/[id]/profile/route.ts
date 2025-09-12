import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateUserQRData, generateQRCodeDataURL } from '@/lib/qr-utils'
import { corsHeaders } from '../../../../_utils/cors'

export const runtime = 'nodejs'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params

    console.log('Mobile User Profile API: Fetching profile for user:', userId)

    // Basic Bearer token check (align with mobile contract). In production, verify JWT.
    const authHeader = request.headers.get('authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Validate user exists and include studentPhoto field
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        status: true,
        lastLogin: true,
        academicLevelType: true,
        gradeLevel: true,
        course: true,
        department: true,
        librarianRole: true,
        studentPhoto: true, // CRITICAL: Include studentPhoto field
        idPhoto: true
      }
    })

    if (!user) {
      return new Response(JSON.stringify({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Generate QR code data based on user role
    let qrCodeData = ''
    let qrCodeImage = ''
    let additionalData: Record<string, any> = {}

    try {
      if (user.role === 'STUDENT') {
        additionalData = {
          academicLevelType: user.academicLevelType,
          gradeLevel: user.gradeLevel,
          course: user.course,
          studentId: user.id // Use user ID as student ID
        }
      } else if (user.role === 'TEACHER') {
        additionalData = {
          department: user.department,
          employeeId: user.id // Use user ID as employee ID
        }
      } else if (user.role === 'LIBRARIAN') {
        additionalData = {
          department: user.department,
          employeeId: user.id, // Use user ID as employee ID
          librarianRole: user.librarianRole
        }
      }

      // Generate QR code data
      qrCodeData = generateUserQRData(
        user.id,
        user.firstName,
        user.lastName,
        user.email,
        user.role as 'STUDENT' | 'TEACHER' | 'LIBRARIAN',
        additionalData
      )

      // Generate QR code image (base64 data URL)
      qrCodeImage = await generateQRCodeDataURL(qrCodeData, {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      })

    } catch (qrError) {
      console.error('Mobile User Profile API: QR code generation error:', qrError)
      // Continue without QR code if generation fails
    }

    // Get user statistics
    const borrowedCount = await prisma.borrowtransaction.count({
      where: {
        userId: userId,
        returnDate: null,
        dueDate: { gte: new Date() }
      }
    })

    const overdueCount = await prisma.borrowtransaction.count({
      where: {
        userId: userId,
        returnDate: null,
        dueDate: { lt: new Date() }
      }
    })

    const totalFines = await prisma.fine.aggregate({
      where: {
        userId: userId,
        status: { in: ['UNPAID', 'PARTIAL'] }
      },
      _sum: {
        amountDue: true
      }
    })

    console.log('Mobile User Profile API: Successfully fetched profile for user:', userId)

    return new Response(JSON.stringify({
      success: true,
      data: {
        // Minimal display block for mobile UI
        display: {
          fullName: `${user.firstName} ${user.lastName}`,
          role: user.role
        },

        // Contract-aligned QR fields
        qrCodeImage: qrCodeImage || '',
        qrCodeData: qrCodeData ? JSON.parse(qrCodeData) : null,

        // Keep extended fields for flexibility
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: `${user.firstName} ${user.lastName}`, // Add fullName for consistency
        email: user.email,
        role: user.role,
        status: user.status,
        lastLogin: user.lastLogin,
        
        // CRITICAL: Add profile image fields
        profileImage: user.studentPhoto, // Map studentPhoto to profileImage
        studentPhoto: user.studentPhoto, // Keep original field name
        idPhoto: user.idPhoto,

        studentInfo: user.role === 'STUDENT' ? {
          academicLevelType: user.academicLevelType,
          gradeLevel: user.gradeLevel,
          course: user.course,
          studentId: user.id
        } : null,

        teacherInfo: user.role === 'TEACHER' ? {
          department: user.department,
          employeeId: user.id
        } : null,

        librarianInfo: user.role === 'LIBRARIAN' ? {
          department: user.department,
          employeeId: user.id,
          librarianRole: user.librarianRole
        } : null,

        statistics: {
          borrowedBooks: borrowedCount,
          overdueBooks: overdueCount,
          totalFines: totalFines._sum.amountDue || 0,
          maxBorrows: 3,
          currentBorrows: borrowedCount
        }
      }
    }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })

  } catch (error) {
    console.error('Mobile User Profile API Error:', error)
    return new Response(JSON.stringify({ success: false, message: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
    })
  }
}
