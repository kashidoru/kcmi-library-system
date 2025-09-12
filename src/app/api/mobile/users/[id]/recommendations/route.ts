import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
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

    console.log('Mobile User Recommendations API: Fetching recommendations for user:', userId)

    // Basic Bearer token check (align with mobile contract). In production, verify JWT.
    const authHeader = request.headers.get('authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Validate user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, firstName: true, lastName: true, role: true }
    })

    if (!user) {
      return new Response(JSON.stringify({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Get user's borrowing history (last 50 transactions)
    const userHistory = await prisma.borrowtransaction.findMany({
      where: {
        userId: userId,
        status: { in: ['BORROWED', 'RETURNED'] }
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            category: true,
            publisher: true,
            subject: true,
            shelfLocation: true,
            ddcClassification: true,
            publicationYear: true,
            availableCopies: true,
            totalCopies: true,
            isbn: true,
            description: true,
            status: true
          }
        }
      },
      orderBy: { borrowedAt: 'desc' },
      take: 50
    })

    // Analyze user preferences
    const preferences = analyzeUserPreferences(userHistory)
    
    // Get all active books
    const allBooks = await prisma.book.findMany({
      where: {
        status: 'ACTIVE',
        availableCopies: { gt: 0 }
      },
      select: {
        id: true,
        title: true,
        author: true,
        category: true,
        publisher: true,
        subject: true,
        shelfLocation: true,
        ddcClassification: true,
        publicationYear: true,
        availableCopies: true,
        totalCopies: true,
        isbn: true,
        description: true,
        status: true
      }
    })

    // Get books already borrowed by user
    const borrowedBookIds = await prisma.borrowtransaction.findMany({
      where: {
        userId: userId,
        status: 'BORROWED'
      },
      select: { bookId: true }
    })

    const borrowedBookIdSet = new Set(borrowedBookIds.map(t => t.bookId))

    // Generate recommendations
    const recommendations = generateRecommendations(allBooks, preferences, borrowedBookIdSet)

    // Calculate analysis statistics
    const analysis = {
      totalBooksAnalyzed: allBooks.length,
      userHistoryCount: userHistory.length,
      recommendationCount: recommendations.length,
      lastUpdated: new Date().toISOString()
    }

    console.log('Mobile User Recommendations API: Successfully generated recommendations for user:', userId)

    return new Response(JSON.stringify({
      success: true,
      data: {
        recommendations,
        preferences,
        analysis
      }
    }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })

  } catch (error) {
    console.error('Mobile User Recommendations API Error:', error)
    return new Response(JSON.stringify({ 
      success: false, 
      message: 'Failed to generate recommendations',
      error: 'RECOMMENDATION_ERROR'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
    })
  }
}

// Helper function to analyze user preferences
function analyzeUserPreferences(userHistory: any[]) {
  const categoryCount = new Map<string, number>()
  const authorCount = new Map<string, number>()
  const publisherCount = new Map<string, number>()
  const subjectCount = new Map<string, number>()
  const shelfLocationCount = new Map<string, number>()
  const ddcPrefixCount = new Map<string, number>()
  const seasonalPatterns = { Spring: 0, Summer: 0, Fall: 0, Winter: 0 }
  let totalBorrowDuration = 0
  let borrowCount = 0

  userHistory.forEach(transaction => {
    const book = transaction.book
    if (!book) return

    // Count categories
    if (book.category) {
      categoryCount.set(book.category, (categoryCount.get(book.category) || 0) + 1)
    }

    // Count authors
    if (book.author) {
      authorCount.set(book.author, (authorCount.get(book.author) || 0) + 1)
    }

    // Count publishers
    if (book.publisher) {
      publisherCount.set(book.publisher, (publisherCount.get(book.publisher) || 0) + 1)
    }

    // Count subjects
    if (book.subject) {
      subjectCount.set(book.subject, (subjectCount.get(book.subject) || 0) + 1)
    }

    // Count shelf locations
    if (book.shelfLocation) {
      shelfLocationCount.set(book.shelfLocation, (shelfLocationCount.get(book.shelfLocation) || 0) + 1)
    }

    // Count DDC prefixes
    if (book.ddcClassification) {
      const ddcPrefix = book.ddcClassification.split('.')[0]
      ddcPrefixCount.set(ddcPrefix, (ddcPrefixCount.get(ddcPrefix) || 0) + 1)
    }

    // Calculate borrow duration
    if (transaction.returnDate && transaction.borrowedAt) {
      const duration = Math.ceil((transaction.returnDate.getTime() - transaction.borrowedAt.getTime()) / (1000 * 60 * 60 * 24))
      totalBorrowDuration += duration
      borrowCount++
    }

    // Seasonal patterns
    const month = transaction.borrowedAt.getMonth()
    if (month >= 2 && month <= 4) seasonalPatterns.Spring++
    else if (month >= 5 && month <= 7) seasonalPatterns.Summer++
    else if (month >= 8 && month <= 10) seasonalPatterns.Fall++
    else seasonalPatterns.Winter++
  })

  // Convert maps to sorted arrays
  const topCategories = Array.from(categoryCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([category, count]) => ({ category, count }))

  const topAuthors = Array.from(authorCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([author, count]) => ({ author, count }))

  const topPublishers = Array.from(publisherCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([publisher, count]) => ({ publisher, count }))

  const topSubjects = Array.from(subjectCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([subject, count]) => ({ subject, count }))

  const topShelfLocations = Array.from(shelfLocationCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([location, count]) => ({ location, count }))

  const topDdcPrefixes = Array.from(ddcPrefixCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([ddc, count]) => ({ ddc, count }))

  return {
    topCategories,
    topAuthors,
    topPublishers,
    topSubjects,
    topShelfLocations,
    topDdcPrefixes,
    readingStats: {
      totalBooksBorrowed: userHistory.length,
      averageBorrowDuration: borrowCount > 0 ? Math.round(totalBorrowDuration / borrowCount) : 0,
      seasonalPatterns
    }
  }
}

// Helper function to generate recommendations
function generateRecommendations(allBooks: any[], preferences: any, borrowedBookIdSet: Set<string>) {
  const recommendations = []

  allBooks.forEach(book => {
    // Skip if already borrowed
    if (borrowedBookIdSet.has(book.id)) return

    let score = 0
    const reasons = []

    // Category match: +10 points
    const categoryMatch = preferences.topCategories.find(c => c.category === book.category)
    if (categoryMatch) {
      score += 10
      reasons.push(`Similar to your favorite category: ${book.category}`)
    }

    // Author match: +8 points
    const authorMatch = preferences.topAuthors.find(a => a.author === book.author)
    if (authorMatch) {
      score += 8
      reasons.push(`From your preferred author: ${book.author}`)
    }

    // Publisher match: +5 points
    const publisherMatch = preferences.topPublishers.find(p => p.publisher === book.publisher)
    if (publisherMatch) {
      score += 5
      reasons.push(`From your preferred publisher: ${book.publisher}`)
    }

    // Subject match: +6 points
    const subjectMatch = preferences.topSubjects.find(s => s.subject === book.subject)
    if (subjectMatch) {
      score += 6
      reasons.push(`Similar subject: ${book.subject}`)
    }

    // Shelf location match: +3 points
    const shelfMatch = preferences.topShelfLocations.find(l => l.location === book.shelfLocation)
    if (shelfMatch) {
      score += 3
      reasons.push(`From your frequent shelf location: ${book.shelfLocation}`)
    }

    // DDC classification match: +2 points
    if (book.ddcClassification) {
      const ddcPrefix = book.ddcClassification.split('.')[0]
      const ddcMatch = preferences.topDdcPrefixes.find(d => d.ddc === ddcPrefix)
      if (ddcMatch) {
        score += 2
        reasons.push(`Similar classification: ${ddcPrefix}`)
      }
    }

    // Availability bonus: +1 point
    if (book.availableCopies > 0) {
      score += 1
      reasons.push('Currently available')
    }

    // Recency bonus: +1 point (books ≤5 years old)
    const currentYear = new Date().getFullYear()
    if (book.publicationYear && (currentYear - book.publicationYear) <= 5) {
      score += 1
      reasons.push('Recent publication')
    }

    // Only include books with positive scores
    if (score > 0) {
      let recommendationType = 'Suggested'
      if (score >= 15) recommendationType = 'Highly Recommended'
      else if (score >= 10) recommendationType = 'Strong Match'
      else if (score >= 5) recommendationType = 'Good Match'

      recommendations.push({
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        publisher: book.publisher,
        subject: book.subject,
        shelfLocation: book.shelfLocation,
        ddcClassification: book.ddcClassification,
        publicationYear: book.publicationYear,
        availableCopies: book.availableCopies,
        totalCopies: book.totalCopies,
        isbn: book.isbn,
        description: book.description,
        recommendationScore: score,
        recommendationType,
        recommendationReasons: reasons
      })
    }
  })

  // Sort by score (highest first) and return top 20
  return recommendations
    .sort((a, b) => b.recommendationScore - a.recommendationScore)
    .slice(0, 20)
}