import { useState, useEffect } from 'react'

interface User {
  id: string
  firstName: string
  middleInitial?: string
  lastName: string
  email: string
  role: 'STUDENT' | 'TEACHER' | 'LIBRARIAN'
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING'
  dateCreated: string
  lastLogin?: string
  gradeLevel?: string
  course?: string
  department?: string
  librarianRole?: string
  studentPhoto?: string
  idPhoto?: string
  deactivationReason?: string
  deactivationDate?: string
  // Borrowing information
  currentBorrows: number
  maxBorrows: number
  hasOverdue: boolean
  hasFines: boolean
  fineAmount: number
}

export function useUsers(type: string) {
  const [users, setUsers] = useState<User[]>([])
  const [pendingUsers, setPendingUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch(`/api/users?type=${type}`)
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`)
      }
      
      const data: User[] = await response.json()
      
      // Filter users by status
      const activeUsers = data.filter((user) => user.status === 'ACTIVE')
      const pendingUsers = data.filter((user) => user.status === 'PENDING')
      const inactiveUsers = data.filter((user) => user.status === 'INACTIVE')
      
      setUsers(activeUsers)
      setPendingUsers(pendingUsers)
      // Note: inactiveUsers are handled separately in the component
    } catch (err) {
      console.error('Error fetching users:', err)
      setError(err instanceof Error ? err.message : 'An error occurred while fetching users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [type])

  return {
    users,
    pendingUsers,
    loading,
    error,
    refreshUsers: fetchUsers
  }
}