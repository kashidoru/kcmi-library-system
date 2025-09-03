import { useState, useEffect } from 'react';

interface ReturnTransaction {
  id: string;
  borrowTransactionId: string;
  userId: string;
  bookId: string;
  bookCopyId: string;
  returnDate: string;
  returnCondition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
  librarianId: string;
  notes?: string;
  fineAmount: number;
  fineStatus: 'NONE' | 'PENDING' | 'PAID' | 'WAIVED';
  createdAt: string;
  updatedAt: string;
  borrowtransaction: {
    user: {
      id: string;
      firstName: string;
      middleInitial?: string;
      lastName: string;
      email: string;
      role: 'STUDENT' | 'TEACHER' | 'LIBRARIAN';
      status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
    };
    book: {
      id: string;
      title: string;
      author: string;
      isbn: string;
    };
    bookcopy: {
      id: string;
      copyNumber: number;
      condition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
      status: 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'LOST' | 'DAMAGED';
    };
    borrowDate: string;
    dueDate: string;
    initialCondition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
  };
  user: {
    id: string;
    firstName: string;
    middleInitial?: string;
    lastName: string;
    email: string;
    role: 'STUDENT' | 'TEACHER' | 'LIBRARIAN';
  };
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
  };
  bookcopy: {
    id: string;
    copyNumber: number;
    condition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
    status: 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'LOST' | 'DAMAGED';
  };
  librarian: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

interface CreateReturnTransactionData {
  borrowTransactionId: string;
  returnCondition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
  librarianId: string;
  notes?: string;
}

export function useReturnTransactions() {
  const [transactions, setTransactions] = useState<ReturnTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/return-transactions');
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch return transactions');
      }
      const data = await response.json();
      
      // Handle both paginated and direct array responses
      let transactionsArray = [];
      if (data?.transactions && Array.isArray(data.transactions)) {
        transactionsArray = data.transactions;
      } else if (Array.isArray(data)) {
        transactionsArray = data;
      } else {
        console.warn("Unexpected return transactions data structure:", data);
        transactionsArray = [];
      }
      
      setTransactions(transactionsArray);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching return transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const createReturnTransaction = async (transactionData: CreateReturnTransactionData) => {
    try {
      const response = await fetch('/api/return-transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(transactionData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create return transaction');
      }

      const newTransaction = await response.json();
      setTransactions(prev => [newTransaction, ...prev]);
      return newTransaction;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create return transaction');
      throw err;
    }
  };

  const updateFineStatus = async (transactionId: string, fineStatus: 'PAID' | 'WAIVED') => {
    try {
      const response = await fetch(`/api/return-transactions/${transactionId}/fine-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fineStatus }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update fine status');
      }

      const updatedTransaction = await response.json();
      setTransactions(prev => 
        prev.map(t => t.id === transactionId ? updatedTransaction : t)
      );
      return updatedTransaction;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update fine status');
      throw err;
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  return {
    transactions,
    loading,
    error,
    createReturnTransaction,
    updateFineStatus,
    refreshTransactions: fetchTransactions,
  };
}
