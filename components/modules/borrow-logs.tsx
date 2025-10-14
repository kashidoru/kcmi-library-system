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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Search, Filter, Eye, Calendar } from "lucide-react";

interface BorrowTransaction {
  id: string;
  userId: string;
  bookId: string;
  bookCopyId: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  initialCondition: string;
  returnCondition?: string;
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
  notes?: string;
}

export function BorrowLogs() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [transactions, setTransactions] = useState<BorrowTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTransaction, setSelectedTransaction] =
    useState<BorrowTransaction | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);

  // Fetch transactions from API
  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/borrow-transactions");
      if (response.ok) {
        const data = await response.json();

        // Handle both paginated and direct array responses
        let transactionsArray = [];
        if (data?.transactions && Array.isArray(data.transactions)) {
          transactionsArray = data.transactions;
        } else if (Array.isArray(data)) {
          transactionsArray = data;
        } else {
          console.warn("Unexpected borrow transactions data structure:", data);
          transactionsArray = [];
        }

        setTransactions(transactionsArray);
      }
    } catch (error) {
      console.error("Error fetching transactions:", error);
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch data on component mount
  useEffect(() => {
    fetchTransactions();
  }, []);

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
  };

  // Ensure transactions is always an array to prevent map errors
  const safeTransactions = Array.isArray(transactions) ? transactions : [];

  // Convert transactions to log format for compatibility
  const borrowLogs = safeTransactions.map((txn) => ({
    id: txn.id,
    transactionId: txn.id,
    borrowerId: txn.userId,
    borrowerName: `${txn.user.firstName} ${txn.user.lastName}`,
    bookId: txn.bookId,
    bookTitle: txn.book.title,
    borrowDate: txn.borrowDate,
    dueDate: txn.dueDate,
    returnDate: txn.returnDate || null,
    status: txn.returnDate
      ? "Returned"
      : new Date(txn.dueDate) < new Date()
      ? "Overdue"
      : "Active",
    renewalCount: 0, // This would need to be calculated from renewal records
    librarianId: "LIB001", // This would need to be added to the transaction
    librarianName: "Admin User", // This would need to be added to the transaction
  }));

  const filteredLogs = borrowLogs.filter((log) => {
    const matchesSearch =
      searchTerm === "" ||
      log.borrowerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.bookTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.transactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.borrowerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.bookId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || log.status.toLowerCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Active":
        return <Badge variant="default">Active</Badge>;
      case "Returned":
        return <Badge variant="secondary">Returned</Badge>;
      case "Overdue":
        return <Badge variant="destructive">Overdue</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getDaysRemaining = (dueDate: string, status: string) => {
    if (status === "Returned") return "N/A";

    const due = new Date(dueDate);
    const today = new Date();
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return `${Math.abs(diffDays)} days overdue`;
    } else if (diffDays === 0) {
      return "Due today";
    } else {
      return `${diffDays} days remaining`;
    }
  };

  const viewTransaction = (transaction: BorrowTransaction) => {
    setSelectedTransaction(transaction);
    setIsViewDialogOpen(true);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Borrow Logs</h1>
          <p className="text-gray-600">
            View and manage all borrowing transactions
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button onClick={fetchTransactions} variant="outline">
            Refresh Data
          </Button>
          <span className="text-sm text-gray-600">
            Total: {safeTransactions.length} | Filtered: {filteredLogs.length} |
            Loading: {loading ? "Yes" : "No"}
          </span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Borrows</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{safeTransactions.length}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Active Borrows
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {safeTransactions.filter((t) => !t.returnDate).length}
            </div>
            <p className="text-xs text-muted-foreground">Currently borrowed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overdue Books</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {
                safeTransactions.filter(
                  (t) => !t.returnDate && new Date(t.dueDate) < new Date()
                ).length
              }
            </div>
            <p className="text-xs text-muted-foreground">Need attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Returned Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {
                safeTransactions.filter(
                  (t) =>
                    t.returnDate &&
                    new Date(t.returnDate).toDateString() ===
                      new Date().toDateString()
                ).length
              }
            </div>
            <p className="text-xs text-muted-foreground">Books returned</p>
          </CardContent>
        </Card>
      </div>

      {/* Simple Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Search className="w-5 h-5 mr-2" />
            Search & Filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search
              </label>
              <Input
                placeholder="Search by borrower, book, or transaction ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="returned">Returned</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Borrow Logs Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Borrowing Transactions</h3>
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
              <TableHead>Borrow Date</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Days Remaining</TableHead>
              <TableHead>Renewals</TableHead>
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
                <TableCell>{log.borrowDate}</TableCell>
                <TableCell>{log.dueDate}</TableCell>
                <TableCell>{getStatusBadge(log.status)}</TableCell>
                <TableCell>
                  <span
                    className={
                      log.status === "Overdue" ? "text-red-600 font-medium" : ""
                    }
                  >
                    {getDaysRemaining(log.dueDate, log.status)}
                  </span>
                </TableCell>
                <TableCell>{log.renewalCount}</TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        viewTransaction(
                          transactions.find((t) => t.id === log.id)!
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
            <p className="text-gray-600">Loading transactions...</p>
          </div>
        )}

        {!loading && filteredLogs.length === 0 && (
          <div className="p-8 text-center">
            <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No borrow logs found
            </h3>
            <p className="text-gray-600">
              Try adjusting your search criteria or filters.
            </p>
          </div>
        )}
      </div>

      {/* Transaction Details Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Transaction ID: {selectedTransaction?.id}
            </DialogDescription>
          </DialogHeader>

          {selectedTransaction && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg">
                <div>
                  <h3 className="font-medium text-slate-900">
                    {selectedTransaction.user.firstName}{" "}
                    {selectedTransaction.user.lastName}
                  </h3>
                  <p className="text-sm text-slate-600">
                    {selectedTransaction.user.email}
                  </p>
                  <p className="text-xs text-slate-500">
                    {selectedTransaction.userId}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg">
                <h4 className="font-medium text-slate-900 mb-2">
                  Book Details
                </h4>
                <p className="font-medium">{selectedTransaction.book.title}</p>
                <p className="text-sm text-slate-600">
                  by {selectedTransaction.book.author}
                </p>
                <p className="text-sm text-slate-500">
                  ISBN: {selectedTransaction.book.isbn}
                </p>
                <p className="text-sm text-slate-500">
                  Copy Number: {selectedTransaction.bookcopy.copyNumber}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Borrow Date
                  </label>
                  <p className="text-sm text-slate-600">
                    {new Date(
                      selectedTransaction.borrowDate
                    ).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Due Date
                  </label>
                  <p className="text-sm text-slate-600">
                    {new Date(selectedTransaction.dueDate).toLocaleDateString()}
                  </p>
                </div>
                {selectedTransaction.returnDate && (
                  <div>
                    <label className="text-sm font-medium text-slate-700">
                      Return Date
                    </label>
                    <p className="text-sm text-slate-600">
                      {new Date(
                        selectedTransaction.returnDate
                      ).toLocaleDateString()}
                    </p>
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Initial Condition
                  </label>
                  <p className="text-sm text-slate-600">
                    {selectedTransaction.initialCondition}
                  </p>
                </div>
                {selectedTransaction.notes && (
                  <div>
                    <label className="text-sm font-medium text-slate-700">
                      Condition Notes
                    </label>
                    <p className="text-sm text-slate-600">
                      {selectedTransaction.notes}
                    </p>
                  </div>
                )}
                {selectedTransaction.returnCondition && (
                  <div>
                    <label className="text-sm font-medium text-slate-700">
                      Return Condition
                    </label>
                    <p className="text-sm text-slate-600">
                      {selectedTransaction.returnCondition}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
