import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Get unique shelf locations from the database
    const shelfLocations = await prisma.book.findMany({
      select: {
        shelfLocation: true,
      },
      distinct: ['shelfLocation'],
      where: {
        shelfLocation: {
          not: '',
        },
        isArchived: false,
      },
      orderBy: {
        shelfLocation: 'asc',
      },
    })

    // Extract just the shelf location strings
    const locations = shelfLocations.map(book => book.shelfLocation).filter(Boolean)

    return NextResponse.json({
      success: true,
      data: locations,
    })
  } catch (error) {
    console.error('Error fetching shelf locations:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch shelf locations' },
      { status: 500 }
    )
  }
}
