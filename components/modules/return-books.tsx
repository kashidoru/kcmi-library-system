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
  RefreshCw,
  ArrowRight,
  BookOpen,
  User,
  Calendar,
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
  const [actionType, setActionType] = useState<"return" | "renew">("return");
  const [canRenew, setCanRenew] = useState(false);
  const [renewalReason, setRenewalReason] = useState("");
  const [renewalNotes, setRenewalNotes] = useState("");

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

  // Check if book can be renewed
  const checkRenewalEligibility = async (borrow: ActiveBorrow) => {
    try {
      // Check if the book is reserved
      const reservationResponse = await fetch(
        `/api/book-reservations?bookId=${borrow.bookId}&status=ACTIVE`
      );
      if (reservationResponse.ok) {
        const reservations = await reservationResponse.json();
        if (reservations.length > 0) {
          return {
            canRenew: false,
            reason: "Book is reserved by another user",
          };
        }
      }

      // Check if the book copy is available for renewal
      const copyResponse = await fetch(
        `/api/books/copies/${borrow.bookCopyId}`
      );
      if (copyResponse.ok) {
        const copy = await copyResponse.json();
        if (copy.status !== "BORROWED") {
          return { canRenew: false, reason: "Book is not currently borrowed" };
        }
      }

      return { canRenew: true, reason: "Book can be renewed" };
    } catch (error) {
      console.error("Error checking renewal eligibility:", error);
      return { canRenew: false, reason: "Error checking renewal eligibility" };
    }
  };

  // Calculate new due date for renewal
  const calculateNewDueDate = (userRole: string, currentDueDate: string) => {
    const currentDue = new Date(currentDueDate);
    const newDue = new Date(currentDue);

    if (userRole === "STUDENT") {
      // Extend by 3 days for students
      newDue.setDate(newDue.getDate() + 3);
    } else if (userRole === "TEACHER") {
      // Extend until end of semester (approximately 4 months from now)
      newDue.setMonth(newDue.getMonth() + 4);
    } else {
      // Default: extend by 14 days
      newDue.setDate(newDue.getDate() + 14);
    }

    return newDue.toISOString();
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
        setActionType("return");
        checkRenewalEligibility(foundBorrow).then((result) => {
          setCanRenew(result.canRenew);
          if (!result.canRenew) {
            setRenewalReason(result.reason);
          }
        });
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
        description: "Please select a book and condition.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessingReturn(true);

    try {
      if (actionType === "return") {
        // Process return with fine calculation
        const status = getBorrowStatus(selectedReturn);

        if (status.isOverdue) {
          toast({
            title: "Overdue Book",
            description: `This book is ${
              status.daysOverdue
            } days overdue. Fine: ₱${status.fineAmount.toFixed(2)}`,
            variant: "destructive",
          });
        }

        // Get current librarian for condition history
        const currentLibrarian = allUsers.find((u) => u.role === "LIBRARIAN");

        await createReturnTransaction({
          borrowTransactionId: selectedReturn.id,
          returnCondition: bookCondition as any,
          notes:
            returnNotes ||
            `Returned via return books module. Fine: ₱${status.fineAmount.toFixed(
              2
            )}`,
          librarianId: currentLibrarian?.id || "system",
        });

        toast({
          title: "Return Processed",
          description: "Book has been successfully returned.",
        });
      } else {
        // Process renewal
        const newDueDate = calculateNewDueDate(
          selectedReturn.user.role,
          selectedReturn.dueDate
        );

        const response = await fetch(
          `/api/borrow-transactions/${selectedReturn.id}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              dueDate: newDueDate,
              notes: `Renewed on ${new Date().toISOString()}. Original due date: ${
                selectedReturn.dueDate
              }. Reason: ${renewalNotes || "No reason provided"}`,
            }),
          }
        );

        if (!response.ok) {
          throw new Error("Failed to renew book");
        }

        toast({
          title: "Book Renewed Successfully",
          description: `Due date extended to ${new Date(
            newDueDate
          ).toLocaleDateString()}`,
        });
      }

      // Reset form and refresh data
      setSelectedReturn(null);
      setBookCondition("");
      setReturnNotes("");
      setActionType("return");
      setCanRenew(false);
      setRenewalReason("");
      setRenewalNotes("");
      await refreshBorrows();
    } catch (error) {
      console.error("Error processing action:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to process action",
        variant: "destructive",
      });
    } finally {
      setIsProcessingReturn(false);
    }
  };

  // Handle manual book selection
  const handleSelectBook = (borrow: ActiveBorrow) => {
    setSelectedReturn(borrow);
    setBookCondition(borrow.initialCondition);
    setActionType("return");
    checkRenewalEligibility(borrow).then((result) => {
      setCanRenew(result.canRenew);
      if (!result.canRenew) {
        setRenewalReason(result.reason);
      }
    });
  };

  if (borrowsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading borrowed books...</p>
        </div>
      </div>
    );
  }

  if (borrowsError) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-red-600">Error loading borrowed books</p>
          <Button onClick={refreshBorrows} className="mt-2">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Return & Renew Books
          </h1>
          <p className="text-muted-foreground">
            Process book returns and renewals with fine calculations
          </p>
        </div>
        <Button
          onClick={() => setIsCameraActive(!isCameraActive)}
          variant={isCameraActive ? "destructive" : "default"}
        >
          <QrCode className="h-4 w-4 mr-2" />
          {isCameraActive ? "Stop Scanner" : "Scan QR Code"}
        </Button>
      </div>

      {/* QR Scanner */}
      {isCameraActive && (
        <Card>
          <CardHeader>
            <CardTitle>QR Code Scanner</CardTitle>
            <CardDescription>
              Scan the QR code on the book to process return or renewal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <QRScanner onScan={handleBookScan} />
          </CardContent>
        </Card>
      )}

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Search Borrowed Books</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by borrower name, book title, or transaction ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </CardContent>
      </Card>

      {/* Borrowed Books Table */}
      <Card>
        <CardHeader>
          <CardTitle>Borrowed Books</CardTitle>
          <CardDescription>
            {filteredBorrows.length} book
            {filteredBorrows.length !== 1 ? "s" : ""} currently borrowed
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction ID</TableHead>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Book</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Fine</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBorrows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center text-muted-foreground"
                    >
                      No borrowed books found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBorrows.map((borrow) => {
                    const status = getBorrowStatus(borrow);
                    return (
                      <TableRow key={borrow.id}>
                        <TableCell className="font-mono text-sm">
                          {borrow.id}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            {borrow.user.firstName} {borrow.user.lastName}
                            <Badge variant="outline">{borrow.user.role}</Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <div className="font-medium">
                                {borrow.book.title}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Copy #{borrow.bookcopy.copyNumber}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            {new Date(borrow.dueDate).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          {status.isOverdue ? (
                            <Badge variant="destructive">
                              {status.daysOverdue} days overdue
                            </Badge>
                          ) : (
                            <Badge variant="default">Active</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {status.fineAmount > 0 ? (
                            <div className="flex items-center gap-2">
                              <DollarSign className="h-4 w-4 text-red-500" />
                              <span className="text-red-600 font-medium">
                                ₱{status.fineAmount.toFixed(2)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">
                              No fine
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSelectBook(borrow)}
                          >
                            <ArrowRight className="h-4 w-4 mr-2" />
                            Process
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Return/Renew Dialog */}
      <Dialog
        open={!!selectedReturn}
        onOpenChange={(open) => !open && setSelectedReturn(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {actionType === "return" ? "Return Book" : "Renew Book"}
            </DialogTitle>
            <DialogDescription>
              {actionType === "return"
                ? "Process the return of this borrowed book"
                : "Extend the due date for this borrowed book"}
            </DialogDescription>
          </DialogHeader>

          {selectedReturn && (
            <div className="space-y-6">
              {/* Book Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Book Title</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedReturn.book.title}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Copy Number</Label>
                  <p className="text-sm text-muted-foreground">
                    #{selectedReturn.bookcopy.copyNumber}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Borrower</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedReturn.user.firstName}{" "}
                    {selectedReturn.user.lastName} ({selectedReturn.user.role})
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">
                    Current Due Date
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {new Date(selectedReturn.dueDate).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Action Type Selection */}
              <div className="space-y-4">
                <Label className="text-sm font-medium">Action Type</Label>
                <div className="flex gap-4">
                  <Button
                    variant={actionType === "return" ? "default" : "outline"}
                    onClick={() => setActionType("return")}
                    className="flex items-center gap-2"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Return Book
                  </Button>
                  <Button
                    variant={actionType === "renew" ? "default" : "outline"}
                    onClick={() => setActionType("renew")}
                    disabled={!canRenew}
                    className="flex items-center gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Renew Book
                  </Button>
                </div>
                {!canRenew && (
                  <p className="text-sm text-red-600">
                    Cannot renew: {renewalReason}
                  </p>
                )}
              </div>

              {/* Return-specific fields */}
              {actionType === "return" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="condition">Book Condition</Label>
                    <Select
                      value={bookCondition}
                      onValueChange={setBookCondition}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select condition" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EXCELLENT">Excellent</SelectItem>
                        <SelectItem value="GOOD">Good</SelectItem>
                        <SelectItem value="FAIR">Fair</SelectItem>
                        <SelectItem value="POOR">Poor</SelectItem>
                        <SelectItem value="DAMAGED">Damaged</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Return Notes (Optional)</Label>
                    <Input
                      id="notes"
                      value={returnNotes}
                      onChange={(e) => setReturnNotes(e.target.value)}
                      placeholder="Add any notes about the return..."
                    />
                  </div>

                  {/* Fine Information */}
                  {(() => {
                    const status = getBorrowStatus(selectedReturn);
                    if (status.isOverdue) {
                      return (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-center gap-2 text-red-800">
                            <AlertTriangle className="h-4 w-4" />
                            <span className="font-medium">Overdue Fine</span>
                          </div>
                          <p className="text-sm text-red-700 mt-1">
                            This book is {status.daysOverdue} days overdue. Fine
                            amount: ₱{status.fineAmount.toFixed(2)}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </>
              )}

              {/* Renewal-specific fields */}
              {actionType === "renew" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="renewalNotes">
                      Renewal Notes (Optional)
                    </Label>
                    <Input
                      id="renewalNotes"
                      value={renewalNotes}
                      onChange={(e) => setRenewalNotes(e.target.value)}
                      placeholder="Add any notes about the renewal..."
                    />
                  </div>

                  {/* New Due Date Preview */}
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2 text-blue-800">
                      <Clock className="h-4 w-4" />
                      <span className="font-medium">New Due Date</span>
                    </div>
                    <p className="text-sm text-blue-700 mt-1">
                      {(() => {
                        const newDueDate = calculateNewDueDate(
                          selectedReturn.user.role,
                          selectedReturn.dueDate
                        );
                        return `Extended to: ${new Date(
                          newDueDate
                        ).toLocaleDateString()}`;
                      })()}
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      {selectedReturn.user.role === "STUDENT"
                        ? "Students: +3 days extension"
                        : selectedReturn.user.role === "TEACHER"
                        ? "Teachers: Extended to end of semester"
                        : "Default: +14 days extension"}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedReturn(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleProcessReturn}
              disabled={
                isProcessingReturn ||
                (actionType === "return" && !bookCondition)
              }
            >
              {isProcessingReturn ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                <>
                  {actionType === "return" ? (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Process Return
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Process Renewal
                    </>
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
