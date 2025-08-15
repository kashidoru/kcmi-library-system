"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  QrCode,
  Search,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { QRScanner } from "@/components/ui/qr-scanner";
import { useBorrowTransactions } from "@/hooks/use-borrow-transactions";
import { useReturnTransactions } from "@/hooks/use-return-transactions";
import { useUsers } from "@/hooks/use-users";

interface ActiveBorrow {
  id: string;
  userId: string;
  bookId: string;
  bookCopyId: string;
  borrowDate: string;
  dueDate: string;
  initialCondition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  status: "ACTIVE" | "RETURNED" | "OVERDUE" | "LOST";
  user: {
    id: string;
    firstName: string;
    middleInitial?: string;
    lastName: string;
    email: string;
    role: "STUDENT" | "TEACHER" | "LIBRARIAN";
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
    condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
    status: "AVAILABLE" | "BORROWED" | "RESERVED" | "LOST" | "DAMAGED";
  };
}

export function ReturnBooks() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReturn, setSelectedReturn] = useState<ActiveBorrow | null>(
    null
  );
  const [bookCondition, setBookCondition] = useState("");
  const [returnNotes, setReturnNotes] = useState("");
  const [isProcessingReturn, setIsProcessingReturn] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // Use hooks for real data
  const {
    transactions: borrowTransactions,
    loading: borrowsLoading,
    error: borrowsError,
    refreshTransactions: refreshBorrows,
  } = useBorrowTransactions();

  const {
    createReturnTransaction,
    loading: returnLoading,
    error: returnError,
  } = useReturnTransactions();

  const { users: allUsers } = useUsers("all");

  // Get active borrows (not returned)
  const activeBorrows: ActiveBorrow[] = borrowTransactions
    .filter((t) => t.bookcopy && t.bookcopy.status === "BORROWED")
    .map((t) => ({
      id: t.id,
      userId: t.userId,
      bookId: t.bookId,
      bookCopyId: t.bookCopyId,
      borrowDate: t.borrowDate,
      dueDate: t.dueDate,
      initialCondition: t.initialCondition,
      status: "ACTIVE",
      user: t.user,
      book: t.book,
      bookcopy: t.bookcopy,
    }));

  // Calculate overdue status and fines
  const getBorrowStatus = (borrow: ActiveBorrow) => {
    const dueDate = new Date(borrow.dueDate);
    const today = new Date();
    const daysOverdue = Math.max(
      0,
      Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))
    );
    const isOverdue = daysOverdue > 0;
    
    // Calculate fine according to the correct rules
    let fineAmount = 0;
    if (daysOverdue > 0) {
      if (daysOverdue === 1) {
        fineAmount = 2; // Day 1: ₱2
      } else if (daysOverdue <= 25) {
        fineAmount = 2 + (daysOverdue - 1); // ₱2 for first day + ₱1 for each additional day
      } else {
        // After ₱25 (day 25), double to ₱50, then add ₱25 per day
        const baseAmount = 25; // Amount at day 25
        const doubledAmount = baseAmount * 2; // ₱50
        const additionalDays = daysOverdue - 25;
        const additionalAmount = additionalDays * 25; // ₱25 per day after doubling
        fineAmount = doubledAmount + additionalAmount;
      }
    }

    return {
      daysOverdue,
      isOverdue,
      fineAmount,
      status: isOverdue ? "OVERDUE" : "ACTIVE",
    };
  };

  // Filter borrows based on search
  const filteredBorrows = activeBorrows.filter(
    (borrow) =>
      searchTerm === "" ||
      borrow.user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      borrow.user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      borrow.book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      borrow.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      borrow.user.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      borrow.book.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handle QR scan for book return
  const handleBookScan = (scanData: any) => {
    if (scanData.type === "LIBRARY_BOOK_COPY" && scanData.bookCopyId) {
      const foundBorrow = activeBorrows.find(
        (borrow) => borrow.bookCopyId === scanData.bookCopyId
      );

      if (foundBorrow) {
        setSelectedReturn(foundBorrow);
        setBookCondition(foundBorrow.initialCondition);
        toast({
          title: "Book Found",
          description: `Found borrowed book: ${foundBorrow.book.title}`,
        });
      } else {
        toast({
          title: "Book Not Found",
          description: "This book is not currently borrowed.",
          variant: "destructive",
        });
      }
    }
  };

  // Process book return
  const handleProcessReturn = async () => {
    if (!selectedReturn || !bookCondition) {
      toast({
        title: "Error",
        description: "Please select a book and assess its condition.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessingReturn(true);

    try {
      // Get current librarian (for demo, using first librarian found)
      const currentLibrarian = allUsers.find((u) => u.role === "LIBRARIAN");
      if (!currentLibrarian) {
        throw new Error("No librarian found to process return");
      }

      // Create return transaction
      await createReturnTransaction({
        borrowTransactionId: selectedReturn.id,
        returnCondition: bookCondition as
          | "EXCELLENT"
          | "GOOD"
          | "FAIR"
          | "POOR"
          | "DAMAGED",
        librarianId: currentLibrarian.id,
        notes: `Returned via return module`, // Temporarily using default notes until Prisma connection is fixed
      });

      // Refresh data
      await refreshBorrows();

      setIsProcessingReturn(false);
      setSelectedReturn(null);
      setBookCondition("");
      setReturnNotes("");

      toast({
        title: "Return Successful",
        description: "Book has been returned successfully!",
      });
    } catch (error) {
      setIsProcessingReturn(false);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to process return",
        variant: "destructive",
      });
    }
  };

  // Calculate summary statistics
  const summaryStats = {
    booksOut: activeBorrows.length,
    dueToday: activeBorrows.filter((b) => {
      const dueDate = new Date(b.dueDate);
      const today = new Date();
      return dueDate.toDateString() === today.toDateString();
    }).length,
    overdue: activeBorrows.filter((b) => getBorrowStatus(b).isOverdue).length,
    totalFines: activeBorrows.reduce(
      (total, b) => total + getBorrowStatus(b).fineAmount,
      0
    ),
  };

  if (borrowsLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (borrowsError) {
    return (
      <div className="p-6">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Error Loading Data
          </h3>
          <p className="text-gray-600">{borrowsError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Return Books</h1>
        <p className="text-gray-600">
          Process book returns and manage overdue items
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Books Out</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summaryStats.booksOut}</div>
            <p className="text-xs text-muted-foreground">Currently borrowed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Due Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {summaryStats.dueToday}
            </div>
            <p className="text-xs text-muted-foreground">Need to be returned</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {summaryStats.overdue}
            </div>
            <p className="text-xs text-muted-foreground">Past due date</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Fines</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₱{summaryStats.totalFines.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">Outstanding fines</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Return with QR Scanner */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <QrCode className="w-5 h-5 mr-2" />
            Quick Return
          </CardTitle>
          <CardDescription>
            Scan book QR code or search to process returns quickly
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <QRScanner
              onScan={handleBookScan}
              onError={(error) => {
                toast({
                  title: "QR Scan Error",
                  description: error,
                  variant: "destructive",
                });
              }}
              isActive={isCameraActive}
              className="w-full"
            />

            <div className="flex space-x-2">
              <Button
                variant="outline"
                onClick={() => setIsCameraActive(!isCameraActive)}
              >
                {isCameraActive ? "Stop Camera" : "Start Camera"}
              </Button>
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search by book ID, title, or borrower..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Borrows Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Active Borrows</h3>
            <p className="text-sm text-gray-600">
              {filteredBorrows.length} books to return
            </p>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Borrower</TableHead>
              <TableHead>Book Details</TableHead>
              <TableHead>Borrow Date</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Fine Amount</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredBorrows.map((borrow) => {
              const status = getBorrowStatus(borrow);
              return (
                <TableRow key={borrow.id}>
                  <TableCell className="font-medium">{borrow.id}</TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">
                        {borrow.user.firstName} {borrow.user.middleInitial}{" "}
                        {borrow.user.lastName}
                      </div>
                      <div className="text-sm text-gray-600">
                        {borrow.user.id}
                      </div>
                      <div className="text-xs text-gray-500 capitalize">
                        {borrow.user.role}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{borrow.book.title}</div>
                      <div className="text-sm text-gray-600">
                        {borrow.book.author}
                      </div>
                      <div className="text-xs text-gray-500">
                        Copy #{borrow.bookcopy.copyNumber} • {borrow.book.id}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(borrow.borrowDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    {new Date(borrow.dueDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    {status.isOverdue ? (
                      <Badge
                        variant="destructive"
                        className="flex items-center w-fit"
                      >
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        {status.daysOverdue} days overdue
                      </Badge>
                    ) : (
                      <Badge variant="default">Active</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {status.fineAmount > 0 ? (
                      <span className="text-red-600 font-medium">
                        ₱{status.fineAmount.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-gray-500">₱0.00</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          onClick={() => setSelectedReturn(borrow)}
                        >
                          Return Book
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                          <DialogTitle>Process Book Return</DialogTitle>
                          <DialogDescription>
                            Review and confirm the book return details
                          </DialogDescription>
                        </DialogHeader>

                        {selectedReturn && (
                          <div className="space-y-4">
                            {/* Return Details */}
                            <div className="grid gap-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-sm font-medium">
                                    Borrower
                                  </Label>
                                  <div className="text-sm">
                                    {selectedReturn.user.firstName}{" "}
                                    {selectedReturn.user.middleInitial}{" "}
                                    {selectedReturn.user.lastName}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {selectedReturn.user.id}
                                  </div>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">
                                    Book
                                  </Label>
                                  <div className="text-sm">
                                    {selectedReturn.book.title}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    Copy #{selectedReturn.bookcopy.copyNumber} •{" "}
                                    {selectedReturn.book.id}
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-sm font-medium">
                                    Due Date
                                  </Label>
                                  <div className="text-sm">
                                    {new Date(
                                      selectedReturn.dueDate
                                    ).toLocaleDateString()}
                                  </div>
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">
                                    Return Date
                                  </Label>
                                  <div className="text-sm">
                                    {new Date().toLocaleDateString()}
                                  </div>
                                </div>
                              </div>

                              {(() => {
                                const status = getBorrowStatus(selectedReturn);
                                return status.isOverdue ? (
                                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                                    <div className="flex items-center text-red-800">
                                      <AlertTriangle className="w-4 h-4 mr-2" />
                                      <span className="font-medium">
                                        Overdue Book
                                      </span>
                                    </div>
                                    <div className="text-sm text-red-700 mt-1">
                                      This book is {status.daysOverdue} days
                                      overdue. Fine amount: ₱
                                      {status.fineAmount.toFixed(2)}
                                    </div>
                                  </div>
                                ) : null;
                              })()}

                              <div>
                                <Label htmlFor="condition">
                                  Book Condition Upon Return
                                </Label>
                                <Select
                                  value={bookCondition}
                                  onValueChange={setBookCondition}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select book condition" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="EXCELLENT">
                                      Excellent
                                    </SelectItem>
                                    <SelectItem value="GOOD">Good</SelectItem>
                                    <SelectItem value="FAIR">Fair</SelectItem>
                                    <SelectItem value="POOR">Poor</SelectItem>
                                    <SelectItem value="DAMAGED">
                                      Damaged
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                                <div className="text-xs text-gray-500 mt-1">
                                  Original condition:{" "}
                                  {selectedReturn.initialCondition}
                                </div>
                              </div>

                              <div>
                                <Label htmlFor="return-notes">
                                  Return Notes (Optional)
                                </Label>
                                <Input
                                  id="return-notes"
                                  placeholder="Add specific details about the book's condition upon return..."
                                  value={returnNotes}
                                  onChange={(e) =>
                                    setReturnNotes(e.target.value)
                                  }
                                />
                                <div className="text-xs text-gray-500 mt-1">
                                  Describe any damage, wear, or condition
                                  changes
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        <DialogFooter>
                          <Button
                            onClick={handleProcessReturn}
                            disabled={isProcessingReturn || !bookCondition}
                          >
                            {isProcessingReturn
                              ? "Processing..."
                              : "Confirm Return"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {filteredBorrows.length === 0 && (
          <div className="p-8 text-center">
            <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No active borrows found
            </h3>
            <p className="text-gray-600">
              All books have been returned or no matches found.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
