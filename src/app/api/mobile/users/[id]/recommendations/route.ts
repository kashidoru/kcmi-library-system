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

    // Get user's borrowing history (last 20 transactions to avoid "too many" error)
    const userHistory = await prisma.borrowtransaction.findMany({
      where: {
        userId: userId,
        status: { in: ['ACTIVE', 'RETURNED'] }
      },
      include: {
        book: {
      select: {
        id: true,
        title: true,
        author: true,
        category: true,
            publisher: true,
            year: true, // Use 'year' instead of 'publicationYear'
            courseProgram: true, // Add courseProgram field
            shelfLocation: true,
        ddcClassification: true,
        availableCopies: true,
        totalCopies: true,
        isbn: true,
            availabilityStatus: true
          }
        }
      },
      orderBy: { borrowDate: 'desc' }, // Use 'borrowDate' instead of 'borrowedAt'
      take: 20 // Reduced from 50 to 20 to avoid "too many" error
    })

    // Analyze user preferences
    const preferences = analyzeUserPreferences(userHistory)
    
    // Get available books (increased limit to analyze more books)
    const allBooks = await prisma.book.findMany({
        where: {
        availabilityStatus: 'AVAILABLE', // Use 'availabilityStatus' instead of 'status'
          availableCopies: { gt: 0 },
        isBorrowable: true
        },
        select: {
          id: true,
          title: true,
          author: true,
          category: true,
        publisher: true,
        year: true, // Use 'year' instead of 'publicationYear'
        courseProgram: true, // Add courseProgram field
        shelfLocation: true,
          ddcClassification: true,
          availableCopies: true,
          totalCopies: true,
          isbn: true,
        availabilityStatus: true
      },
      take: 1000 // Increased from 100 to 1000 to analyze more books
    })

    // Get books already borrowed by user
    const borrowedBookIds = await prisma.borrowtransaction.findMany({
        where: {
        userId: userId,
        status: 'ACTIVE' // Use 'ACTIVE' instead of 'BORROWED'
      },
      select: { bookId: true }
    })

    const borrowedBookIdSet = new Set(borrowedBookIds.map(t => t.bookId))

    // Generate recommendations
    let recommendations = generateRecommendations(allBooks, preferences, borrowedBookIdSet)
    
    // If user has no borrowing history, add more general recommendations
    if (userHistory.length === 0) {
      console.log('User has no borrowing history, adding general recommendations')
      // Add some popular books as general recommendations
      const popularBooks = allBooks
        .filter(book => book.availableCopies > 0)
        .sort((a, b) => (b.totalCopies || 0) - (a.totalCopies || 0))
        .slice(0, 50) // Top 50 most popular books
      
      const generalRecommendations = popularBooks.map(book => ({
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        publisher: book.publisher,
        courseProgram: book.courseProgram,
        shelfLocation: book.shelfLocation,
        ddcClassification: book.ddcClassification,
        year: book.year,
        availableCopies: book.availableCopies,
        totalCopies: book.totalCopies,
        isbn: book.isbn,
        recommendationScore: 1, // Low score but still recommended
        matchPercentage: 3, // 3% match for general recommendations
        recommendationType: 'Popular Choice',
        recommendationReasons: ['Popular book in our collection', 'Currently available']
      }))
      
      // Combine with existing recommendations and remove duplicates
      const existingIds = new Set(recommendations.map(r => r.id))
      const newGeneralRecs = generalRecommendations.filter(rec => !existingIds.has(rec.id))
      recommendations = [...recommendations, ...newGeneralRecs]
    }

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

    // Count course programs (using courseProgram instead of subject)
    if (book.courseProgram) {
      subjectCount.set(book.courseProgram, (subjectCount.get(book.courseProgram) || 0) + 1)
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
    if (transaction.returnDate && transaction.borrowDate) {
      const duration = Math.ceil((transaction.returnDate.getTime() - transaction.borrowDate.getTime()) / (1000 * 60 * 60 * 24))
      totalBorrowDuration += duration
      borrowCount++
    }

    // Seasonal patterns
    const month = transaction.borrowDate.getMonth()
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
    .map(([courseProgram, count]) => ({ courseProgram, count }))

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
    topCoursePrograms: topSubjects, // Rename to match actual field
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
  const recommendations: any[] = []

  allBooks.forEach(book => {
    // Skip if already borrowed
    if (borrowedBookIdSet.has(book.id)) return

    let score = 0
    const reasons = []

    // Category match: +25 points (highest weight)
    const categoryMatch = preferences.topCategories.find((c: any) => c.category === book.category)
    if (categoryMatch) {
      score += 25
      reasons.push(`Similar to your favorite category: ${book.category}`)
    }

    // Author match: +20 points
    const authorMatch = preferences.topAuthors.find((a: any) => a.author === book.author)
    if (authorMatch) {
      score += 20
      reasons.push(`From your preferred author: ${book.author}`)
    }

    // Course program match: +15 points
    const courseProgramMatch = preferences.topCoursePrograms.find((s: any) => s.courseProgram === book.courseProgram)
    if (courseProgramMatch) {
      score += 15
      reasons.push(`Similar course program: ${book.courseProgram}`)
    }

    // Publisher match: +10 points
    const publisherMatch = preferences.topPublishers.find((p: any) => p.publisher === book.publisher)
    if (publisherMatch) {
      score += 10
      reasons.push(`From your preferred publisher: ${book.publisher}`)
    }

    // Shelf location match: +8 points
    const shelfMatch = preferences.topShelfLocations.find((l: any) => l.location === book.shelfLocation)
    if (shelfMatch) {
      score += 8
      reasons.push(`From your frequent shelf location: ${book.shelfLocation}`)
    }

    // DDC classification match: +5 points
    if (book.ddcClassification) {
      const ddcPrefix = book.ddcClassification.split('.')[0]
      const ddcMatch = preferences.topDdcPrefixes.find((d: any) => d.ddc === ddcPrefix)
      if (ddcMatch) {
        score += 5
        reasons.push(`Similar classification: ${ddcPrefix}`)
      }
    }

    // Availability bonus: +3 points
    if (book.availableCopies > 0) {
      score += 3
      reasons.push('Currently available')
    }

    // Recency bonus: +2 points (books ≤5 years old)
    const currentYear = new Date().getFullYear()
    const bookYear = parseInt(book.year)
    if (book.year && !isNaN(bookYear) && (currentYear - bookYear) <= 5) {
      score += 2
      reasons.push('Recent publication')
    }

    // Calculate match percentage (0-100%)
    // Maximum possible score is 25+20+15+10+8+5+3+2 = 88 points
    const maxPossibleScore = 88
    const matchPercentage = Math.min(100, Math.max(0, Math.round((score / maxPossibleScore) * 100)))
    
    // Include ALL books as recommendations (more inclusive approach)
    let recommendationType = 'Suggested'
    if (score >= 50) recommendationType = 'Highly Recommended'
    else if (score >= 30) recommendationType = 'Strong Match'
    else if (score >= 15) recommendationType = 'Good Match'
    else if (score > 0) recommendationType = 'Suggested'
    else recommendationType = 'General Recommendation'

    // Add general reasons for books with no specific matches
    if (reasons.length === 0) {
      reasons.push('Popular book in our collection')
      if (book.availableCopies > 0) {
        reasons.push('Currently available')
      }
      if (book.year && !isNaN(parseInt(book.year))) {
        const currentYear = new Date().getFullYear()
        const bookYear = parseInt(book.year)
        if (currentYear - bookYear <= 5) {
          reasons.push('Recent publication')
        }
      }
    }

    recommendations.push({
      id: book.id,
      title: book.title,
      author: book.author,
      category: book.category,
      publisher: book.publisher,
      courseProgram: book.courseProgram, // Use courseProgram instead of subject
      shelfLocation: book.shelfLocation,
      ddcClassification: book.ddcClassification,
      year: book.year, // Use year instead of publicationYear
      availableCopies: book.availableCopies,
      totalCopies: book.totalCopies,
      isbn: book.isbn,
      recommendationScore: score,
      matchPercentage: matchPercentage, // Add match percentage
      recommendationType,
      recommendationReasons: reasons
    })
  })

  // Sort by score (highest first) and return more recommendations
  const sortedRecommendations = recommendations
    .sort((a, b) => b.recommendationScore - a.recommendationScore)
  
  // Return more recommendations - up to 200 or all available books
  return sortedRecommendations.slice(0, Math.min(200, sortedRecommendations.length))
}