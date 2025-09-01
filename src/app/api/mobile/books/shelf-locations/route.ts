import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    console.log('Mobile Shelf Locations API: Fetching shelf locations...')

    // Get all unique shelf location prefixes from books
    const shelfLocations = await prisma.book.findMany({
      where: {
        isArchived: false
      },
      select: {
        shelfLocationPrefix: true
      },
      distinct: ['shelfLocationPrefix']
    })

    // Define the shelf location mappings with human-readable names
    const shelfLocationMappings = [
      { id: "Fi", name: "College", description: "College collection" },
      { id: "Fi/senH", name: "Senior High School", description: "Senior High School collection" },
      { id: "Fi/HS", name: "High School", description: "High School collection" },
      { id: "Fi/E", name: "Elementary", description: "Elementary collection" },
      { id: "Fi/K", name: "Kindergarten", description: "Kindergarten collection" }
    ]

    // Transform to the expected format, filtering only those that exist in the database
    const availableShelfLocations = shelfLocations
      .map(sl => sl.shelfLocationPrefix)
      .filter(prefix => prefix && prefix.trim() !== '') // Filter out empty prefixes
      .map(prefix => {
        const mapping = shelfLocationMappings.find(m => m.id === prefix)
        return mapping || { id: prefix, name: prefix, description: `${prefix} collection` }
      })
      .sort((a, b) => a.name.localeCompare(b.name)) // Sort alphabetically by name

    console.log('Mobile Shelf Locations API: Found shelf locations:', availableShelfLocations.length)

    return NextResponse.json({
      success: true,
      data: availableShelfLocations
    })

  } catch (error) {
    console.error('Mobile Shelf Locations API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
