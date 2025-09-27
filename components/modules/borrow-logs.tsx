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
import { Search, Filter, Eye, Calendar, Download } from "lucide-react";
import { generateBorrowLogsPDF } from "@/lib/pdf-utils";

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
  const [dateRange, setDateRange] = useState("all");
  const [fromYear, setFromYear] = useState<number | undefined>(undefined);
  const [toYear, setToYear] = useState<number | undefined>(undefined);
  const [fromMonth, setFromMonth] = useState<number | undefined>(undefined);
  const [toMonth, setToMonth] = useState<number | undefined>(undefined);
  const [filtersApplied, setFiltersApplied] = useState(false);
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

  // Remove automatic data fetching - now manual only
  // useEffect(() => {
  //   fetchTransactions();
  // }, []);

  // Manual filter application
  const applyFilters = () => {
    setFiltersApplied(true);
    fetchTransactions();
  };

  const clearFilters = () => {
    setFiltersApplied(false);
    setFromYear(undefined);
    setToYear(undefined);
    setFromMonth(undefined);
    setToMonth(undefined);
    setSearchTerm("");
    setStatusFilter("all");
    setDateRange("all");
  };

  const exportBorrowLogs = () => {
    try {
      // Create a more descriptive date range string
      let dateRangeString = "";
      if (filtersApplied) {
        if (fromYear || toYear) {
          const fromYearStr = fromYear ? fromYear.toString() : "All";
          const toYearStr = toYear ? toYear.toString() : "All";
          dateRangeString = `Years: ${fromYearStr} - ${toYearStr}`;
          
          if (fromMonth && toMonth) {
            const fromMonthStr = new Date(0, fromMonth - 1).toLocaleString('default', { month: 'long' });
            const toMonthStr = new Date(0, toMonth - 1).toLocaleString('default', { month: 'long' });
            if (fromYear === toYear) {
              dateRangeString = `Year ${fromYearStr}: ${fromMonthStr} - ${toMonthStr}`;
            } else {
              dateRangeString += ` (Months: ${fromMonthStr} - ${toMonthStr})`;
            }
          }
        } else {
          dateRangeString = `Quick Range: ${dateRange}`;
        }
      } else {
        dateRangeString = "All Data (No filters applied)";
      }

      generateBorrowLogsPDF({
        data: filteredLogs,
        dateRange: dateRangeString,
        generatedBy: "Library System",
      });
    } catch (err) {
      console.error("Failed to export borrow logs:", err);
      alert("Failed to export borrow logs. Please try again.");
    }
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

    // Date filtering (only when filters are applied)
    let matchesDate = true;
    if (filtersApplied) {
      const borrowDate = new Date(log.borrowDate);
      const year = borrowDate.getFullYear();
      const month = borrowDate.getMonth() + 1;

      // Year filtering
      if (fromYear && year < fromYear) matchesDate = false;
      if (toYear && year > toYear) matchesDate = false;

      // Month filtering
      if (fromMonth && toMonth) {
        if (fromYear && toYear && fromYear === toYear) {
          // Same year, check month range
          if (year === fromYear && (month < fromMonth || month > toMonth)) matchesDate = false;
        } else if (!fromYear && !toYear) {
          // No year specified, check if current year and month range
          const currentYear = new Date().getFullYear();
          if (year === currentYear && (month < fromMonth || month > toMonth)) matchesDate = false;
        }
      }
    }

    return matchesSearch && matchesStatus && matchesDate;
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
          <Button 
            onClick={exportBorrowLogs} 
            className="bg-blue-600 hover:bg-blue-700 text-white"
            disabled={!filtersApplied || filteredLogs.length === 0}
          >
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
          <span className="text-sm text-gray-600">
            Total: {safeTransactions.length} | Filtered: {filteredLogs.length} | Loading: {loading ? "Yes" : "No"}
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

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filter & Search Logs
          </CardTitle>
          <p className="text-sm text-gray-600">
            Set your filters and click "Apply Filter" to load data
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Basic Filters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quick Date Range
                </label>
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
              </div>
            </div>

            {/* Year Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Year Range (Optional)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    From Year
                  </label>
                  <Input
                    type="number"
                    placeholder="2020"
                    value={fromYear ?? ""}
                    onChange={(e) =>
                      setFromYear(
                        e.target.value ? Number(e.target.value) : undefined
                      )
                    }
                    className="w-40"
                    min="2020"
                    max={new Date().getFullYear()}
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    To Year
                  </label>
                  <Input
                    type="number"
                    placeholder={new Date().getFullYear().toString()}
                    value={toYear ?? ""}
                    onChange={(e) =>
                      setToYear(
                        e.target.value ? Number(e.target.value) : undefined
                      )
                    }
                    className="w-40"
                    min="2020"
                    max={new Date().getFullYear()}
                  />
                </div>
              </div>
            </div>

            {/* Month Range (only if year range is specified) */}
            {(fromYear || toYear) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Month Range (Optional)
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      From Month
                    </label>
                    <Select
                      value={fromMonth?.toString() ?? ""}
                      onValueChange={(value) =>
                        setFromMonth(value ? Number(value) : undefined)
                      }
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Select month" />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 12 }, (_, i) => (
                          <SelectItem key={i + 1} value={(i + 1).toString()}>
                            {new Date(0, i).toLocaleString('default', { month: 'long' })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      To Month
                    </label>
                    <Select
                      value={toMonth?.toString() ?? ""}
                      onValueChange={(value) =>
                        setToMonth(value ? Number(value) : undefined)
                      }
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Select month" />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 12 }, (_, i) => (
                          <SelectItem key={i + 1} value={(i + 1).toString()}>
                            {new Date(0, i).toLocaleString('default', { month: 'long' })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
              <Button
                onClick={applyFilters}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Filter className="w-4 h-4 mr-2" />
                {loading ? "Loading..." : "Apply Filter"}
              </Button>
              <Button
                variant="outline"
                onClick={clearFilters}
                disabled={loading}
                className="border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Clear All Filters
              </Button>
              {filtersApplied && (
                <div className="flex items-center text-sm text-green-600">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  Filters Applied
                </div>
              )}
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
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Transaction ID: {selectedTransaction?.id}
            </DialogDescription>
          </DialogHeader>

          {selectedTransaction && (
            <div className="space-y-6">
              {/* Borrower Information */}
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">
                  Borrower Information
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-blue-700">Name:</span>
                    <span className="ml-2 font-medium">
                      {selectedTransaction.user.firstName}{" "}
                      {selectedTransaction.user.lastName}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">ID:</span>
                    <span className="ml-2 font-medium">
                      {selectedTransaction.userId}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">Email:</span>
                    <span className="ml-2 font-medium">
                      {selectedTransaction.user.email}
                    </span>
                  </div>
                </div>
              </div>

              {/* Book Information */}
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-medium text-green-900 mb-2">
                  Book Information
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-green-700">Title:</span>
                    <span className="ml-2 font-medium">
                      {selectedTransaction.book.title}
                    </span>
                  </div>
                  <div>
                    <span className="text-green-700">Author:</span>
                    <span className="ml-2 font-medium">
                      {selectedTransaction.book.author}
                    </span>
                  </div>
                  <div>
                    <span className="text-green-700">ISBN:</span>
                    <span className="ml-2 font-medium">
                      {selectedTransaction.book.isbn}
                    </span>
                  </div>
                  <div>
                    <span className="text-green-700">Copy Number:</span>
                    <span className="ml-2 font-medium">
                      {selectedTransaction.bookcopy.copyNumber}
                    </span>
                  </div>
                </div>
              </div>

              {/* Transaction Information */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">
                  Transaction Information
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-700">Borrow Date:</span>
                    <span className="ml-2 font-medium">
                      {new Date(
                        selectedTransaction.borrowDate
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-700">Due Date:</span>
                    <span className="ml-2 font-medium">
                      {new Date(
                        selectedTransaction.dueDate
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  {selectedTransaction.returnDate && (
                    <div>
                      <span className="text-gray-700">Return Date:</span>
                      <span className="ml-2 font-medium">
                        {new Date(
                          selectedTransaction.returnDate
                        ).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="text-gray-700">Initial Condition:</span>
                    <span className="ml-2 font-medium">
                      {selectedTransaction.initialCondition}
                    </span>
                  </div>
                  {selectedTransaction.notes && (
                    <div>
                      <span className="text-gray-700">Condition Notes:</span>
                      <span className="ml-2 font-medium">
                        {selectedTransaction.notes}
                      </span>
                    </div>
                  )}
                  {selectedTransaction.returnCondition && (
                    <div>
                      <span className="text-gray-700">Return Condition:</span>
                      <span className="ml-2 font-medium">
                        {selectedTransaction.returnCondition}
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
