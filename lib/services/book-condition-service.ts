import { prisma } from '@/lib/prisma'
import { book_condition } from '@prisma/client'

export interface ConditionChangeData {
  bookCopyId: string
  previousCondition: book_condition
  newCondition: book_condition
  reason: string
  librarianId: string
  operation?: 'borrow' | 'return' | 'manual' | 'system'
  notes?: string
}

export interface BookConditionUpdate {
  bookId: string
  bookCopyId: string
  newCondition: book_condition
  reason: string
  librarianId: string
  operation?: 'borrow' | 'return' | 'manual' | 'system'
  notes?: string
}

export class BookConditionService {
  /**
   * Update book copy condition and record in history
   * This is the main method that should be called from all modules
   */
  static async updateBookCondition(data: BookConditionUpdate): Promise<boolean> {
    try {
      console.log('BookConditionService: Updating book condition:', data)

      // Get current book copy
      const currentCopy = await prisma.bookcopy.findUnique({
        where: { id: data.bookCopyId },
        include: {
          book: true
        }
      })

      if (!currentCopy) {
        console.error('BookConditionService: Book copy not found:', data.bookCopyId)
        return false
      }

      const previousCondition = currentCopy.condition

      // Validate condition change if it's a deterioration
      if (!this.isValidConditionChange(previousCondition, data.newCondition)) {
        console.error('BookConditionService: Invalid condition change:', {
          from: previousCondition,
          to: data.newCondition
        })
        return false
      }

      // Start transaction to ensure data consistency
      await prisma.$transaction(async (tx) => {
        // 1. Update book copy condition
        await tx.bookcopy.update({
          where: { id: data.bookCopyId },
          data: {
            condition: data.newCondition,
            lastUpdated: new Date()
          }
        })

        // 2. Create condition change history record
        await tx.conditionchange.create({
          data: {
            id: `cc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            bookCopyId: data.bookCopyId,
            date: new Date(),
            previousCondition: previousCondition,
            newCondition: data.newCondition,
            reason: data.reason,
            librarianId: data.librarianId
          }
        })

        // 3. Update book's overall condition if needed
        await this.updateBookOverallCondition(tx, data.bookId)

        // 4. Update book copy counts if condition affects availability
        if (data.newCondition === 'DAMAGED') {
          await this.updateBookCopyCounts(tx, data.bookId)
        }
      })

      console.log('BookConditionService: Condition updated successfully')
      return true

    } catch (error) {
      console.error('BookConditionService: Error updating condition:', error)
      return false
    }
  }

  /**
   * Update book copy condition during borrowing
   */
  static async updateConditionOnBorrow(data: {
    bookCopyId: string
    initialCondition: book_condition
    librarianId: string
    notes?: string
  }): Promise<boolean> {
    try {
      // First get the book ID from the copy
      const bookCopy = await prisma.bookcopy.findUnique({
        where: { id: data.bookCopyId },
        select: { bookId: true }
      })

      if (!bookCopy) {
        console.error('BookConditionService: Book copy not found:', data.bookCopyId)
        return false
      }

      return this.updateBookCondition({
        bookId: bookCopy.bookId,
        bookCopyId: data.bookCopyId,
        newCondition: data.initialCondition,
        reason: 'Condition assessed during borrowing',
        librarianId: data.librarianId,
        operation: 'borrow',
        notes: data.notes
      })
    } catch (error) {
      console.error('BookConditionService: Error in updateConditionOnBorrow:', error)
      return false
    }
  }

  /**
   * Update book copy condition during return
   */
  static async updateConditionOnReturn(data: {
    bookCopyId: string
    returnCondition: book_condition
    librarianId: string
    notes?: string
  }): Promise<boolean> {
    try {
      // First get the book ID from the copy
      const bookCopy = await prisma.bookcopy.findUnique({
        where: { id: data.bookCopyId },
        select: { bookId: true }
      })

      if (!bookCopy) {
        console.error('BookConditionService: Book copy not found:', data.bookCopyId)
        return false
      }

      return this.updateBookCondition({
        bookId: bookCopy.bookId,
        bookCopyId: data.bookCopyId,
        newCondition: data.returnCondition,
        reason: 'Condition assessed during return',
        librarianId: data.librarianId,
        operation: 'return',
        notes: data.notes
      })
    } catch (error) {
      console.error('BookConditionService: Error in updateConditionOnReturn:', error)
      return false
    }
  }

  /**
   * Manual condition update by librarian
   */
  static async manualConditionUpdate(data: {
    bookCopyId: string
    newCondition: book_condition
    reason: string
    librarianId: string
    notes?: string
  }): Promise<boolean> {
    try {
      // First get the book ID from the copy
      const bookCopy = await prisma.bookcopy.findUnique({
        where: { id: data.bookCopyId },
        select: { bookId: true }
      })

      if (!bookCopy) {
        console.error('BookConditionService: Book copy not found:', data.bookCopyId)
        return false
      }

      return this.updateBookCondition({
        bookId: bookCopy.bookId,
        bookCopyId: data.bookCopyId,
        newCondition: data.newCondition,
        reason: data.reason,
        librarianId: data.librarianId,
        operation: 'manual',
        notes: data.notes
      })
    } catch (error) {
      console.error('BookConditionService: Error in manualConditionUpdate:', error)
      return false
    }
  }

  /**
   * Get condition history for a book copy
   */
  static async getConditionHistory(bookCopyId: string) {
    try {
      const history = await prisma.conditionchange.findMany({
        where: { bookCopyId },
        include: {
          bookcopy: {
            include: {
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true,
                  isbn: true
                }
              }
            }
          }
        },
        orderBy: { date: 'desc' }
      })

      return history
    } catch (error) {
      console.error('BookConditionService: Error fetching condition history:', error)
      return []
    }
  }

  /**
   * Get condition history for a book (all copies)
   */
  static async getBookConditionHistory(bookId: string) {
    try {
      const copies = await prisma.bookcopy.findMany({
        where: { bookId },
        include: {
          conditionchange: {
            orderBy: { date: 'desc' }
          }
        }
      })

      const allHistory = copies.flatMap(copy =>
        copy.conditionchange.map(change => ({
          ...change,
          copyNumber: copy.copyNumber
        }))
      ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

      return allHistory
    } catch (error) {
      console.error('BookConditionService: Error fetching book condition history:', error)
      return []
    }
  }

  /**
   * Validate condition change based on strict hierarchy rules (no improvements allowed)
   */
  private static isValidConditionChange(
    currentCondition: book_condition,
    newCondition: book_condition
  ): boolean {
    const HIERARCHY = { EXCELLENT: 5, GOOD: 4, FAIR: 3, POOR: 2, DAMAGED: 1 }
    
    // Allow no change (same condition)
    if (currentCondition === newCondition) {
      return true
    }
    
    // EXCELLENT → Any condition (can deteriorate to any level)
    if (currentCondition === 'EXCELLENT') {
      return true
    }
    
    // GOOD → Only FAIR, POOR, DAMAGED (cannot improve to EXCELLENT)
    if (currentCondition === 'GOOD') {
      return ['FAIR', 'POOR', 'DAMAGED'].includes(newCondition)
    }
    
    // FAIR → Only POOR, DAMAGED (cannot improve to GOOD or EXCELLENT)
    if (currentCondition === 'FAIR') {
      return ['POOR', 'DAMAGED'].includes(newCondition)
    }
    
    // POOR → Only DAMAGED (cannot improve to FAIR, GOOD, or EXCELLENT)
    if (currentCondition === 'POOR') {
      return newCondition === 'DAMAGED'
    }
    
    // DAMAGED → Only DAMAGED (cannot improve at all - book is permanently damaged)
    if (currentCondition === 'DAMAGED') {
      return newCondition === 'DAMAGED'
    }
    
    return false
  }

  /**
   * Update book's overall condition based on copy conditions
   */
  private static async updateBookOverallCondition(tx: any, bookId: string) {
    try {
      const copies = await tx.bookcopy.findMany({
        where: { bookId },
        select: { condition: true }
      })

      if (copies.length === 0) return

      // Calculate overall condition (average of all copies)
      const conditionScores = copies.map((copy: { condition: book_condition }) => {
        const scores: Record<book_condition, number> = { 'EXCELLENT': 5, 'GOOD': 4, 'FAIR': 3, 'POOR': 2, 'DAMAGED': 1 }
        return scores[copy.condition] || 3
      })

      const averageScore = conditionScores.reduce((a: number, b: number) => a + b, 0) / conditionScores.length

      let overallCondition: book_condition = 'FAIR'
      if (averageScore >= 4.5) overallCondition = 'EXCELLENT'
      else if (averageScore >= 3.5) overallCondition = 'GOOD'
      else if (averageScore >= 2.5) overallCondition = 'FAIR'
      else if (averageScore >= 1.5) overallCondition = 'POOR'
      else overallCondition = 'DAMAGED'

      await tx.book.update({
        where: { id: bookId },
        data: { condition: overallCondition }
      })

      console.log('BookConditionService: Updated book overall condition to:', overallCondition)
    } catch (error) {
      console.error('BookConditionService: Error updating book overall condition:', error)
    }
  }

  /**
   * Update book copy counts when copies become damaged
   */
  private static async updateBookCopyCounts(tx: any, bookId: string) {
    try {
      const copies = await tx.bookcopy.findMany({
        where: { bookId },
        select: { status: true, condition: true }
      })

      const totalCopies = copies.length
      const availableCopies = copies.filter((copy: { status: string; condition: book_condition }) => 
        copy.status === 'AVAILABLE' && copy.condition !== 'DAMAGED'
      ).length

      await tx.book.update({
        where: { id: bookId },
        data: {
          totalCopies,
          availableCopies
        }
      })

      console.log('BookConditionService: Updated book copy counts:', { totalCopies, availableCopies })
    } catch (error) {
      console.error('BookConditionService: Error updating book copy counts:', error)
    }
  }

  /**
   * Get condition statistics for a book
   */
  static async getBookConditionStats(bookId: string) {
    try {
      const copies = await prisma.bookcopy.findMany({
        where: { bookId },
        select: { condition: true, status: true }
      })

      const stats = {
        totalCopies: copies.length,
        excellent: copies.filter((c: { condition: book_condition; status: string }) => c.condition === 'EXCELLENT').length,
        good: copies.filter((c: { condition: book_condition; status: string }) => c.condition === 'GOOD').length,
        fair: copies.filter((c: { condition: book_condition; status: string }) => c.condition === 'FAIR').length,
        poor: copies.filter((c: { condition: book_condition; status: string }) => c.condition === 'POOR').length,
        damaged: copies.filter((c: { condition: book_condition; status: string }) => c.condition === 'DAMAGED').length,
        available: copies.filter((c: { condition: book_condition; status: string }) => c.status === 'AVAILABLE' && c.condition !== 'DAMAGED').length
      }

      return stats
    } catch (error) {
      console.error('BookConditionService: Error fetching condition stats:', error)
      return null
    }
  }
}
