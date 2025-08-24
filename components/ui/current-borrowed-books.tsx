"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, Clock, AlertCircle, CheckCircle } from "lucide-react";

interface BorrowedBook {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCover?: string;
  borrowDate: string;
  dueDate: string;
  status: "borrowed" | "overdue" | "returned";
  daysRemaining: number;
  isOverdue: boolean;
  fineAmount: number;
  fineStatus: "pending" | "paid" | "none";
  copyNumber?: string;
  condition?: string;
}

interface CurrentBorrowedBooksProps {
  userId: string;
}

export function CurrentBorrowedBooks({ userId }: CurrentBorrowedBooksProps) {
  const [borrowedBooks, setBorrowedBooks] = useState<BorrowedBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBorrowedBooks();
  }, [userId]);

  const fetchBorrowedBooks = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/mobile/users/${userId}/books?status=borrowed`
      );
      if (!response.ok) {
        throw new Error("Failed to fetch borrowed books");
      }

      const data = await response.json();
      if (data.success) {
        setBorrowedBooks(data.data.borrowedBooks || []);
      } else {
        setBorrowedBooks([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch borrowed books"
      );
      setBorrowedBooks([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (book: BorrowedBook) => {
    if (book.isOverdue) {
      return (
        <Badge variant="destructive" className="text-xs">
          <AlertCircle className="w-3 h-3 mr-1" />
          Overdue
        </Badge>
      );
    }

    if (book.daysRemaining <= 1) {
      return (
        <Badge variant="secondary" className="text-xs">
          <Clock className="w-3 h-3 mr-1" />
          Due Soon
        </Badge>
      );
    }

    return (
      <Badge variant="default" className="text-xs">
        <CheckCircle className="w-3 h-3 mr-1" />
        Active
      </Badge>
    );
  };

  const getDaysRemainingText = (days: number) => {
    if (days < 0) {
      return `${Math.abs(days)} days overdue`;
    } else if (days === 0) {
      return "Due today";
    } else if (days === 1) {
      return "Due tomorrow";
    } else {
      return `${days} days remaining`;
    }
  };

  const getDaysRemainingColor = (days: number) => {
    if (days < 0) return "text-red-600";
    if (days <= 1) return "text-orange-600";
    if (days <= 3) return "text-yellow-600";
    return "text-green-600";
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
        <p className="text-sm text-gray-600 mt-2">Loading borrowed books...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
        <p className="text-sm text-red-600 mb-2">
          Error loading borrowed books
        </p>
        <Button variant="outline" size="sm" onClick={fetchBorrowedBooks}>
          Try Again
        </Button>
      </div>
    );
  }

  if (borrowedBooks.length === 0) {
    return (
      <div className="text-center py-8">
        <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <p className="text-sm text-gray-600 mb-2">
          No books currently borrowed
        </p>
        <p className="text-xs text-gray-500">All books have been returned</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {borrowedBooks.map((book) => (
        <Card key={book.id} className="border-l-4 border-l-blue-500">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-base font-semibold text-gray-900 mb-1">
                  {book.bookTitle}
                </CardTitle>
                <p className="text-sm text-gray-600 mb-2">
                  by {book.bookAuthor}
                </p>
                <div className="flex items-center gap-2 mb-2">
                  {getStatusBadge(book)}
                  {book.copyNumber && (
                    <Badge variant="outline" className="text-xs">
                      Copy {book.copyNumber}
                    </Badge>
                  )}
                  {book.condition && (
                    <Badge variant="outline" className="text-xs">
                      {book.condition}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 mb-1">Borrowed</p>
                <p className="font-medium">
                  {new Date(book.borrowDate).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Due Date</p>
                <p className="font-medium">
                  {new Date(book.dueDate).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t">
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className={`text-sm font-medium ${getDaysRemainingColor(
                      book.daysRemaining
                    )}`}
                  >
                    {getDaysRemainingText(book.daysRemaining)}
                  </p>
                  {book.isOverdue && book.fineAmount > 0 && (
                    <p className="text-xs text-red-600 mt-1">
                      Fine: ₱{book.fineAmount.toFixed(2)}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Transaction ID</p>
                  <p className="text-xs font-mono text-gray-700">
                    {book.id.slice(-8)}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
        <div className="flex items-start gap-2">
          <BookOpen className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Borrowing Summary</p>
            <p className="text-xs">
              Total borrowed: {borrowedBooks.length} | Overdue:{" "}
              {borrowedBooks.filter((b) => b.isOverdue).length} | Total fines: ₱
              {borrowedBooks
                .reduce((sum, b) => sum + b.fineAmount, 0)
                .toFixed(2)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
