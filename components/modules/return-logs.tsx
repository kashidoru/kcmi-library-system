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
import { Search, Filter, Eye, Calendar, Download } from "lucide-react";
import { generateReturnLogsPDF } from "@/lib/pdf-utils";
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
  const [fromYear, setFromYear] = useState<number | undefined>(undefined);
  const [toYear, setToYear] = useState<number | undefined>(undefined);
  const [fromMonth, setFromMonth] = useState<number | undefined>(undefined);
  const [toMonth, setToMonth] = useState<number | undefined>(undefined);
  const [filtersApplied, setFiltersApplied] = useState(false);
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

  // Remove automatic data fetching - now manual only
  // useEffect(() => {
  //   fetchReturnTransactions();
  // }, []);

  // Manual filter application
  const applyFilters = () => {
    setFiltersApplied(true);
    fetchReturnTransactions();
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

  const exportReturnLogs = () => {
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

      generateReturnLogsPDF({
        data: filteredLogs,
        dateRange: dateRangeString,
        generatedBy: "Library System",
      });
    } catch (err) {
      console.error("Failed to export return logs:", err);
      alert("Failed to export return logs. Please try again.");
    }
  };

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

    // Date filtering (only when filters are applied)
    let matchesDate = true;
    if (filtersApplied) {
      const returnDate = new Date(log.returnDate);
      const year = returnDate.getFullYear();
      const month = returnDate.getMonth() + 1;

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
          <Button 
            onClick={exportReturnLogs} 
            className="bg-blue-600 hover:bg-blue-700 text-white"
            disabled={!filtersApplied || filteredLogs.length === 0}
          >
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
          <span className="text-sm text-gray-600">
            Total: {returnLogs.length} | Filtered: {filteredLogs.length} | Loading: {loading ? "Yes" : "No"}
          </span>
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
            <div className="text-2xl font-bold text-red-600">
              {returnLogs.filter((log) => log.returnCondition === "Damaged").length}
            </div>
            <p className="text-xs text-muted-foreground">Need replacement</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filter & Search Return Logs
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
                    <SelectItem value="on time">On Time</SelectItem>
                    <SelectItem value="late">Late</SelectItem>
                    <SelectItem value="damaged">Damaged</SelectItem>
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
