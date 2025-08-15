import { useState, useEffect } from 'react'

interface BookCopy {
  id: string
  bookId: string
  book: {
    id: string
    title: string
    author: string
    isbn: string
    qrCode: string
  }
  copyNumber: number
  condition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED'
  status: 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'LOST' | 'DAMAGED'
  location: string
  qr?: string
  dateAcquired: string
  lastUpdated: string
}

export function useBookCopies() {
  const [copies, setCopies] = useState<BookCopy[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCopies = async (filters?: {
    status?: 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'LOST' | 'DAMAGED'
    condition?: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED'
    search?: string
  }) => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams()
      if (filters?.status) params.append('status', filters.status)
      if (filters?.condition) params.append('condition', filters.condition)
      if (filters?.search) params.append('search', filters.search)

      const response = await fetch(`/api/book-copies?${params.toString()}`)
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch book copies')
      }
      const data = await response.json()
      // Handle both array and object responses for backward compatibility
      if (Array.isArray(data)) {
        setCopies(data)
      } else if (data.copies && Array.isArray(data.copies)) {
        setCopies(data.copies)
      } else {
        setCopies([])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Error fetching book copies:', err)
    } finally {
      setLoading(false)
    }
  }

  const getAvailableCopies = () => {
    if (!Array.isArray(copies)) {
      console.warn('copies is not an array:', copies)
      return []
    }
    return copies.filter(copy => copy.status === 'AVAILABLE')
  }

  const getCopyById = (id: string) => {
    if (!Array.isArray(copies)) {
      console.warn('copies is not an array:', copies)
      return undefined
    }
    return copies.find(copy => copy.id === id)
  }

  const updateCopyStatus = async (copyId: string, status: 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'LOST' | 'DAMAGED') => {
    try {
      const response = await fetch(`/api/book-copies/${copyId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update copy status')
      }

      const updatedCopy = await response.json()
      setCopies(prev => {
        if (!Array.isArray(prev)) {
          console.warn('prev copies is not an array:', prev)
          return [updatedCopy]
        }
        return prev.map(copy => copy.id === copyId ? updatedCopy : copy)
      })
      return updatedCopy
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update copy status')
      throw err
    }
  }

  const updateCopyCondition = async (copyId: string, condition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED', reason: string) => {
    try {
      const response = await fetch(`/api/book-copies/${copyId}/condition`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ condition, reason }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update copy condition')
      }

      const updatedCopy = await response.json()
      setCopies(prev => {
        if (!Array.isArray(prev)) {
          console.warn('prev copies is not an array:', prev)
          return [updatedCopy]
        }
        return prev.map(copy => copy.id === copyId ? updatedCopy : copy)
      })
      return updatedCopy
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update copy condition')
      throw err
    }
  }

  useEffect(() => {
    fetchCopies()
  }, [])

  return {
    copies,
    loading,
    error,
    fetchCopies,
    getAvailableCopies,
    getCopyById,
    updateCopyStatus,
    updateCopyCondition,
  }
}
