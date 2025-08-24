import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    console.log('Mobile Book Categories API: Fetching categories...')

    // Get all unique categories from books
    const categories = await prisma.book.findMany({
      where: {
        isArchived: false
      },
      select: {
        category: true
      },
      distinct: ['category']
    })

    // Transform to simple array format
    const categoryList = categories
      .map(cat => cat.category)
      .filter(cat => cat && cat.trim() !== '') // Filter out empty categories
      .sort() // Sort alphabetically

    console.log('Mobile Book Categories API: Found categories:', categoryList.length)

    return NextResponse.json({
      success: true,
      data: categoryList
    })

  } catch (error) {
    console.error('Mobile Book Categories API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
