import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    console.log('Mobile Course Programs API: Fetching course programs...')

    // Get all unique course programs from books
    const coursePrograms = await prisma.book.findMany({
      where: {
        isArchived: false,
        courseProgram: { not: null } // Only get books that have a course program set
      },
      select: {
        courseProgram: true
      },
      distinct: ['courseProgram']
    })

    // Define the course program mappings with human-readable names
    const courseProgramMappings = [
      { id: "BEED", name: "Bachelor of Elementary Education" },
      { id: "BSED", name: "Bachelor of Secondary Education" }
    ]

    // Transform to the expected format, filtering only those that exist in the database
    const availableCoursePrograms = coursePrograms
      .map(cp => cp.courseProgram)
      .filter((program): program is string => program !== null && program.trim() !== '') // Filter out empty programs
      .map(program => {
        const mapping = courseProgramMappings.find(m => m.id === program)
        return mapping || { id: program, name: program }
      })
      .sort((a, b) => a.name.localeCompare(b.name)) // Sort alphabetically by name

    console.log('Mobile Course Programs API: Found course programs:', availableCoursePrograms.length)

    return NextResponse.json({
      success: true,
      data: availableCoursePrograms
    })

  } catch (error) {
    console.error('Mobile Course Programs API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
