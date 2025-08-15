"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Filter, Download, Eye, Calendar } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ReturnTransaction {
  id: string;
  borrowTransactionId: string;
  userId: string;
  bookId: string;
  bookCopyId: string;
  returnDate: string;
  returnCondition: string;
  librarianId: string;
  notes?: string;
  fineAmount: number;
  fineStatus: string;
  borrowtransaction: {
    user: {
      firstName: string;
      lastName: string;
      email: string;
    };
    book: {
      title: string;
      author: string;
      isbn: string;
    };
    bookcopy: {
      copyNumber: number;
    };
    borrowDate: string;
    dueDate: string;
    initialCondition: string;
  };
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
  book: {
    title: string;
    author: string;
    isbn: string;
  };
  bookcopy: {
    copyNumber: number;
  };
  librarian: {
    firstName: string;
    lastName: string;
  };
}

export function ReturnLogs() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [returnTransactions, setReturnTransactions] = useState<
    ReturnTransaction[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [selectedTransaction, setSelectedTransaction] =
    useState<ReturnTransaction | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);

  // Fetch return transactions from API
  const fetchReturnTransactions = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/return-transactions");
      if (response.ok) {
        const data = await response.json();
        setReturnTransactions(data);
      }
    } catch (error) {
      console.error("Error fetching return transactions:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturnTransactions();
  }, []);

  const viewTransaction = (transaction: ReturnTransaction) => {
    setSelectedTransaction(transaction);
    setIsViewDialogOpen(true);
  };

  // Convert return transactions to log format
  const returnLogs = returnTransactions.map((rt) => {
    const dueDate = new Date(rt.borrowtransaction.dueDate);
    const returnDate = new Date(rt.returnDate);
    const daysLate = Math.max(
      0,
      Math.ceil(
        (returnDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)
      )
    );

    return {
      id: rt.id,
      transactionId: rt.borrowTransactionId,
      borrowerId: rt.userId,
      borrowerName: `${rt.user.firstName} ${rt.user.lastName}`,
      bookId: rt.bookId,
      bookTitle: rt.book.title,
      borrowDate: rt.borrowtransaction.borrowDate,
      dueDate: rt.borrowtransaction.dueDate,
      returnDate: rt.returnDate,
      daysLate,
      fineAmount: rt.fineAmount,
      originalCondition: rt.borrowtransaction.initialCondition,
      returnCondition: rt.returnCondition,
      status: daysLate > 0 ? "Late" : "On Time",
      librarianId: rt.librarianId,
      librarianName: `${rt.librarian.firstName} ${rt.librarian.lastName}`,
    };
  });

  const filteredLogs = returnLogs.filter((log) => {
    const matchesSearch =
      searchTerm === "" ||
      log.borrowerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.bookTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.transactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.borrowerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.bookId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      log.status.toLowerCase().includes(statusFilter.toLowerCase());

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "On Time":
        return <Badge variant="default">On Time</Badge>;
      case "Late":
        return <Badge variant="secondary">Late</Badge>;
      case "Late + Damaged":
        return <Badge variant="destructive">Late + Damaged</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getConditionBadge = (condition: string) => {
    switch (condition) {
      case "Excellent":
        return <Badge variant="default">Excellent</Badge>;
      case "Good":
        return <Badge variant="secondary">Good</Badge>;
      case "Fair":
        return <Badge variant="outline">Fair</Badge>;
      case "Poor":
        return <Badge variant="destructive">Poor</Badge>;
      case "Damaged":
        return <Badge variant="destructive">Damaged</Badge>;
      default:
        return <Badge variant="outline">{condition}</Badge>;
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Return Logs</h1>
          <p className="text-gray-600">
            View and manage all book return transactions
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button onClick={fetchReturnTransactions} variant="outline">
            Refresh Data
          </Button>
          <span className="text-sm text-gray-600">
            Total: {returnLogs.length} | Loading: {loading ? "Yes" : "No"}
          </span>
          <Button>
            <Download className="w-4 h-4 mr-2" />
            Export Logs
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Returns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{returnLogs.length}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              On Time Returns
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {returnLogs.filter((log) => log.status === "On Time").length}
            </div>
            <p className="text-xs text-muted-foreground">
              {returnLogs.length > 0
                ? `${Math.round(
                    (returnLogs.filter((log) => log.status === "On Time")
                      .length /
                      returnLogs.length) *
                      100
                  )}% success rate`
                : "No returns yet"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Late Returns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {returnLogs.filter((log) => log.status === "Late").length}
            </div>
            <p className="text-xs text-muted-foreground">With fines applied</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Damaged Returns
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">8</div>
            <p className="text-xs text-muted-foreground">Need replacement</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filter Return Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Input
                placeholder="Search by borrower, book, or transaction ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="on time">On Time</SelectItem>
                <SelectItem value="late">Late</SelectItem>
                <SelectItem value="damaged">Damaged</SelectItem>
              </SelectContent>
            </Select>

            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger>
                <SelectValue placeholder="Date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>

            <Button>
              <Search className="w-4 h-4 mr-2" />
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Return Logs Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Return Transactions</h3>
            <p className="text-sm text-gray-600">
              {filteredLogs.length} records found
            </p>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Borrower</TableHead>
              <TableHead>Book</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Return Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Condition</TableHead>
              <TableHead>Fine Amount</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-medium">
                  {log.transactionId}
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{log.borrowerName}</div>
                    <div className="text-sm text-gray-600">
                      {log.borrowerId}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{log.bookTitle}</div>
                    <div className="text-sm text-gray-600">{log.bookId}</div>
                  </div>
                </TableCell>
                <TableCell>{log.dueDate}</TableCell>
                <TableCell>
                  <div>
                    <div>{log.returnDate}</div>
                    {log.daysLate > 0 && (
                      <div className="text-xs text-red-600">
                        {log.daysLate} days late
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>{getStatusBadge(log.status)}</TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <div className="text-xs text-gray-500">
                      From: {getConditionBadge(log.originalCondition)}
                    </div>
                    <div className="text-xs">
                      To: {getConditionBadge(log.returnCondition)}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {log.fineAmount > 0 ? (
                    <span className="text-red-600 font-medium">
                      ₱{log.fineAmount.toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-gray-500">₱0.00</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        viewTransaction(
                          returnTransactions.find((rt) => rt.id === log.id)!
                        )
                      }
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {loading && (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading return transactions...</p>
          </div>
        )}

        {!loading && filteredLogs.length === 0 && (
          <div className="p-8 text-center">
            <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No return logs found
            </h3>
            <p className="text-gray-600">
              Try adjusting your search criteria or filters.
            </p>
          </div>
        )}
      </div>

      {/* Transaction Details Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Return Transaction Details</DialogTitle>
            <DialogDescription>
              Transaction ID: {selectedTransaction?.id}
            </DialogDescription>
          </DialogHeader>

          {selectedTransaction && (
            <div className="space-y-6 py-4">
              {/* Borrower Information */}
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-3 flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  Borrower Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">Name:</span>
                    <span className="font-medium text-right">
                      {selectedTransaction.user.firstName}{" "}
                      {selectedTransaction.user.lastName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">ID:</span>
                    <span className="font-medium text-right text-xs">
                      {selectedTransaction.userId}
                    </span>
                  </div>
                  <div className="flex justify-between md:col-span-2">
                    <span className="text-blue-700">Email:</span>
                    <span className="font-medium text-right">
                      {selectedTransaction.user.email}
                    </span>
                  </div>
                </div>
              </div>

              {/* Book Information */}
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-medium text-green-900 mb-3 flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  Book Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="flex justify-between md:col-span-2">
                    <span className="text-green-700">Title:</span>
                    <span className="font-medium text-right">
                      {selectedTransaction.book.title}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Author:</span>
                    <span className="font-medium text-right">
                      {selectedTransaction.book.author}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">ISBN:</span>
                    <span className="font-medium text-right text-xs">
                      {selectedTransaction.book.isbn}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Copy Number:</span>
                    <span className="font-medium text-right">
                      {selectedTransaction.bookcopy.copyNumber}
                    </span>
                  </div>
                </div>
              </div>

              {/* Transaction Information */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  Transaction Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-700">Borrow Date:</span>
                    <span className="font-medium text-right">
                      {new Date(
                        selectedTransaction.borrowtransaction.borrowDate
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700">Due Date:</span>
                    <span className="font-medium text-right">
                      {new Date(
                        selectedTransaction.borrowtransaction.dueDate
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700">Return Date:</span>
                    <span className="font-medium text-right">
                      {new Date(
                        selectedTransaction.returnDate
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700">Initial Condition:</span>
                    <span className="font-medium text-right">
                      {selectedTransaction.borrowtransaction.initialCondition}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700">Return Condition:</span>
                    <span className="font-medium text-right">
                      {selectedTransaction.returnCondition}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700">Fine Amount:</span>
                    <span className="font-medium text-right text-red-600">
                      ₱{selectedTransaction.fineAmount.toFixed(2)}
                    </span>
                  </div>
                  {selectedTransaction.notes && (
                    <div className="flex justify-between md:col-span-2">
                      <span className="text-gray-700">Return Notes:</span>
                      <span className="font-medium text-right">
                        {selectedTransaction.notes}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Librarian Information */}
              <div className="p-4 bg-purple-50 rounded-lg">
                <h4 className="font-medium text-purple-900 mb-3 flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  Processed By
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-purple-700">Librarian:</span>
                    <span className="font-medium text-right">
                      {selectedTransaction.librarian.firstName}{" "}
                      {selectedTransaction.librarian.lastName}
                    </span>
                  </div>
                  {selectedTransaction.notes && (
                    <div className="flex justify-between">
                      <span className="text-purple-700">Notes:</span>
                      <span className="font-medium text-right">
                        {selectedTransaction.notes}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
