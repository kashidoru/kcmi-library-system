import { useState, useEffect } from 'react'

interface BorrowTransaction {
  id: string
  userId: string
  user: {
    id: string
    firstName: string
    middleInitial?: string
    lastName: string
    email: string
    role: 'STUDENT' | 'TEACHER' | 'LIBRARIAN'
    status: 'ACTIVE' | 'INACTIVE' | 'PENDING'
  }
  bookId: string
  book: {
    id: string
    title: string
    author: string
    isbn: string
  }
  bookCopyId: string
  bookcopy: {
    id: string
    copyNumber: number
    condition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED'
    status: 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'LOST' | 'DAMAGED'
  }
  borrowDate: string
  dueDate: string
  returnDate?: string
  initialCondition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED'
  returnCondition?: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED'
  fine?: {
    id: string
    amount: number
    status: 'UNPAID' | 'PARTIAL' | 'PAID' | 'WAIVED'
  }
}

interface CreateBorrowTransactionData {
  userId: string
  bookCopyId: string
  initialCondition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED'
  notes?: string
  reservationId?: string // Optional: for marking reservation as completed
  librarianId?: string // Optional: librarian who processed the borrow
}

export function useBorrowTransactions() {
  const [transactions, setTransactions] = useState<BorrowTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/borrow-transactions')
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch borrow transactions')
      }
      const data = await response.json()
      
      // Handle both paginated and direct array responses
      let transactionsArray = []
      if (data?.transactions && Array.isArray(data.transactions)) {
        transactionsArray = data.transactions
      } else if (Array.isArray(data)) {
        transactionsArray = data
      } else {
        console.warn("Unexpected borrow transactions data structure:", data)
        transactionsArray = []
      }
      
      setTransactions(transactionsArray)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error fetching borrow transactions:', err)
    } finally {
      setLoading(false)
    }
  }

  const createTransaction = async (transactionData: CreateBorrowTransactionData) => {
    try {
      const response = await fetch('/api/borrow-transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(transactionData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create borrow transaction')
      }

      const newTransaction = await response.json()
      setTransactions(prev => [newTransaction, ...prev])
      return newTransaction
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create borrow transaction')
      throw err
    }
  }

  const returnBook = async (transactionId: string, returnCondition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED') => {
    try {
      const response = await fetch(`/api/borrow-transactions/${transactionId}/return`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ returnCondition }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to return book')
      }

      const updatedTransaction = await response.json()
      setTransactions(prev => 
        prev.map(t => t.id === transactionId ? updatedTransaction : t)
      )
      return updatedTransaction
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to return book')
      throw err
    }
  }

  useEffect(() => {
    fetchTransactions()
  }, [])

  return {
    transactions,
    loading,
    error,
    createTransaction,
    returnBook,
    refreshTransactions: fetchTransactions,
  }
}
