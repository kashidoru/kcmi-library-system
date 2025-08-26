import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateUserQRData, generateQRCodeDataURL } from '@/lib/qr-utils'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params

    console.log('Mobile User Profile API: Fetching profile for user:', userId)

    // Validate user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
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

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        status: user.status,
        lastLogin: user.lastLogin,
        
        // Role-specific data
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

        // QR Code information
        qrCode: {
          data: qrCodeData,
          image: qrCodeImage,
          type: 'LIBRARY_USER',
          userType: user.role
        },

        // Statistics
        statistics: {
          borrowedBooks: borrowedCount,
          overdueBooks: overdueCount,
          totalFines: totalFines._sum.amountDue || 0,
          maxBorrows: 3, // Default value
          currentBorrows: borrowedCount
        }
      }
    })

  } catch (error) {
    console.error('Mobile User Profile API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
