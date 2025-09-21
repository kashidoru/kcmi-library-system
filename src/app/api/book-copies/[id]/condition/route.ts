import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookCondition } from '@prisma/client'

// Define condition hierarchy for validation
const CONDITION_HIERARCHY = {
  'EXCELLENT': 5,
  'GOOD': 4,
  'FAIR': 3,
  'POOR': 2,
  'DAMAGED': 1
}

// Function to validate condition change
function isValidConditionChange(currentCondition: BookCondition, newCondition: BookCondition): boolean {
  const currentLevel = CONDITION_HIERARCHY[currentCondition]
  const newLevel = CONDITION_HIERARCHY[newCondition]
  
  // Allow same condition (for maintenance purposes)
  if (currentCondition === newCondition) {
    return true
  }
  
  // EXCELLENT can go to any condition
  if (currentCondition === 'EXCELLENT') {
    return true
  }
  
  // GOOD can go to FAIR, POOR, or DAMAGED (but not EXCELLENT)
  if (currentCondition === 'GOOD') {
    return newLevel <= 3
  }
  
  // FAIR can go to POOR or DAMAGED (but not GOOD or EXCELLENT)
  if (currentCondition === 'FAIR') {
    return newLevel <= 2
  }
  
  // POOR can go to DAMAGED (but not FAIR, GOOD, or EXCELLENT)
  if (currentCondition === 'POOR') {
    return newLevel <= 1
  }
  
  // DAMAGED can only stay DAMAGED or go to EXCELLENT (if restored)
  if (currentCondition === 'DAMAGED') {
    return newCondition === 'DAMAGED' || newCondition === 'EXCELLENT'
  }
  
  return false
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const data = await request.json()

    if (!data.condition || !data.reason) {
      return NextResponse.json(
        { error: 'Condition and reason are required' },
        { status: 400 }
      )
    }

    // Get the current copy to record the condition change
    const currentCopy = await prisma.bookcopy.findUnique({
      where: { id },
    })

    if (!currentCopy) {
      return NextResponse.json(
        { error: 'Book copy not found' },
        { status: 404 }
      )
    }

    // Validate the condition change
    if (!isValidConditionChange(currentCopy.condition as BookCondition, data.condition.toUpperCase() as BookCondition)) {
      return NextResponse.json(
        { error: `Invalid condition change: ${currentCopy.condition} cannot be changed to ${data.condition}. Please check the condition hierarchy rules.` },
        { status: 400 }
      )
    }

    // Update the copy condition
    const updatedCopy = await prisma.bookcopy.update({
      where: { id },
      data: {
        condition: data.condition.toUpperCase() as any,
        lastUpdated: new Date(),
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            qrCode: true,
          },
        },
      },
    })

    // Create condition change record separately
    await prisma.conditionchange.create({
      data: {
        id: `cc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        bookCopyId: id,
        previousCondition: currentCopy.condition as any,
        newCondition: data.condition.toUpperCase() as any,
        reason: data.reason,
        librarianId: 'LIB001', // TODO: Get from session
        date: new Date(),
      },
    })

    return NextResponse.json(updatedCopy)
  } catch (error) {
    console.error('Failed to update book copy condition:', error)
    return NextResponse.json(
      { error: 'Failed to update book copy condition' },
      { status: 500 }
    )
  }
}
