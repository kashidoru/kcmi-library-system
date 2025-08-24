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
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  Camera,
  CameraOff,
  XCircle,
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

interface TransactionDetails {
  borrower: ActiveBorrow["user"];
  book: ActiveBorrow["book"];
  bookCopy: ActiveBorrow["bookcopy"];
  condition: string;
  dueDate: string;
  borrowDate: string;
  fineAmount: number;
  daysOverdue: number;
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

  // New state for better UX
  const [showTransactionDialog, setShowTransactionDialog] = useState(false);
  const [transactionDetails, setTransactionDetails] =
    useState<TransactionDetails | null>(null);
  const [showFineDialog, setShowFineDialog] = useState(false);
  const [fineAmount, setFineAmount] = useState(0);
  const [daysOverdue, setDaysOverdue] = useState(0);

  // Bulk return state
  const [bulkReturnItems, setBulkReturnItems] = useState<ActiveBorrow[]>([]);
  const [isBulkReturnMode, setIsBulkReturnMode] = useState(false);
  const [bulkReturnProcessing, setBulkReturnProcessing] = useState(false);
  const [bulkReturnConditions, setBulkReturnConditions] = useState<
    Record<string, string>
  >({});

  // Error dialog states
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [errorTitle, setErrorTitle] = useState("");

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
      // Check if the book has overdue fines - if so, cannot renew
      const status = getBorrowStatus(borrow);
      if (status.isOverdue) {
        return {
          canRenew: false,
          reason: `Book is ${
            status.daysOverdue
          } days overdue with ₱${status.fineAmount.toFixed(
            2
          )} fine. Overdue books cannot be renewed.`,
        };
      }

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
    try {
      if (scanData.type === "LIBRARY_BOOK_COPY" && scanData.bookCopyId) {
        const foundBorrow = activeBorrows.find(
          (borrow) => borrow.bookCopyId === scanData.bookCopyId
        );

        if (foundBorrow) {
          setSelectedReturn(foundBorrow);
          setBookCondition(foundBorrow.initialCondition);

          // Check if book is overdue - if so, disable renewal but allow return
          const status = getBorrowStatus(foundBorrow);
          if (status.isOverdue) {
            setActionType("return");
            setCanRenew(false);
            setRenewalReason(
              `Book is ${
                status.daysOverdue
              } days overdue with ₱${status.fineAmount.toFixed(
                2
              )} fine. Overdue books cannot be renewed.`
            );
          } else {
            // Check renewal eligibility for non-overdue books
            checkRenewalEligibility(foundBorrow).then((result) => {
              setCanRenew(result.canRenew);
              if (!result.canRenew) {
                setRenewalReason(result.reason);
              } else {
                setRenewalReason("");
              }
            });
          }

          toast({
            title: "Book Found",
            description: `Found borrowed book: ${foundBorrow.book.title}`,
          });
        } else {
          // Show error dialog for book not borrowed
          setErrorTitle("Book Not Borrowed");
          setErrorMessage(
            "This book is not currently borrowed. Please scan a book that has been borrowed by a user."
          );
          setShowErrorDialog(true);
        }
      } else {
        // Show error dialog for invalid QR code type
        setErrorTitle("Invalid QR Code");
        setErrorMessage(
          "This QR code is not a valid book copy. Please scan a book copy QR code."
        );
        setShowErrorDialog(true);
      }
    } catch (error) {
      console.error("Error parsing QR data:", error);
      setErrorTitle("Invalid QR Code");
      setErrorMessage(
        "The scanned QR code is not valid. Please scan a valid book copy QR code."
      );
      setShowErrorDialog(true);
    }
  };

  // Process book return or renewal with proper flow
  const handleProcessReturn = async () => {
    if (!selectedReturn) {
      toast({
        title: "Error",
        description: "Please select a book first.",
        variant: "destructive",
      });
      return;
    }

    // For return action, check if condition is selected
    if (actionType === "return" && !bookCondition) {
      toast({
        title: "Error",
        description: "Please select a book condition for return.",
        variant: "destructive",
      });
      return;
    }

    // Check if book has overdue fines
    const status = getBorrowStatus(selectedReturn);

    if (status.isOverdue && actionType === "renew") {
      // Overdue books cannot be renewed
      toast({
        title: "Cannot Renew",
        description: `Book is ${
          status.daysOverdue
        } days overdue with ₱${status.fineAmount.toFixed(
          2
        )} fine. Overdue books cannot be renewed.`,
        variant: "destructive",
      });
      return;
    }

    if (status.isOverdue && actionType === "return") {
      // Show fine confirmation dialog for returns
      setFineAmount(status.fineAmount);
      setDaysOverdue(status.daysOverdue);
      setShowFineDialog(true);
      return;
    }

    // If no fines or it's a renewal, proceed directly to transaction confirmation
    await showTransactionConfirmation();
  };

  // Show transaction confirmation dialog
  const showTransactionConfirmation = async () => {
    if (!selectedReturn) return;

    const status = getBorrowStatus(selectedReturn);
    const details: TransactionDetails = {
      borrower: selectedReturn.user,
      book: selectedReturn.book,
      bookCopy: selectedReturn.bookcopy,
      condition: bookCondition,
      dueDate: selectedReturn.dueDate,
      borrowDate: selectedReturn.borrowDate,
      fineAmount: status.fineAmount,
      daysOverdue: status.daysOverdue,
    };

    setTransactionDetails(details);
    setShowTransactionDialog(true);
  };

  // Complete the return or renewal transaction
  const completeReturn = async () => {
    if (!selectedReturn) return;

    // For return action, check if condition is selected
    if (actionType === "return" && !bookCondition) {
      toast({
        title: "Error",
        description: "Please select a book condition for return.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessingReturn(true);

    try {
      // Get current librarian for condition history
      const currentLibrarian = allUsers.find((u) => u.role === "LIBRARIAN");

      // Get the borrow status for fine information
      const status = getBorrowStatus(selectedReturn);

      if (actionType === "return") {
        // Process return transaction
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
          title: "Return Processed Successfully",
          description: "Book has been returned and added to return logs.",
        });
      } else if (actionType === "renew") {
        // Process renewal - extend due date
        const newDueDate = calculateNewDueDate(
          selectedReturn.user.role,
          selectedReturn.dueDate
        );

        // Update the borrow transaction due date
        await fetch(`/api/borrow-transactions/${selectedReturn.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            dueDate: newDueDate,
            notes:
              renewalNotes ||
              `Renewed via return books module. Extended due date.`,
          }),
        });

        toast({
          title: "Renewal Processed Successfully",
          description: `Book due date extended to ${new Date(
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
      setShowTransactionDialog(false);
      setShowFineDialog(false);
      setFineAmount(0);
      setDaysOverdue(0);

      await refreshBorrows();
    } catch (error) {
      console.error("Error processing transaction:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to process transaction",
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

    // Check if book is overdue - if so, disable renewal but allow return
    const status = getBorrowStatus(borrow);
    if (status.isOverdue) {
      setActionType("return");
      setCanRenew(false);
      setRenewalReason(
        `Book is ${
          status.daysOverdue
        } days overdue with ₱${status.fineAmount.toFixed(
          2
        )} fine. Overdue books cannot be renewed.`
      );
    } else {
      // Check renewal eligibility for non-overdue books
      checkRenewalEligibility(borrow).then((result) => {
        setCanRenew(result.canRenew);
        if (!result.canRenew) {
          setRenewalReason(result.reason);
        } else {
          setRenewalReason("");
        }
      });
    }
  };

  // Add book to bulk return list
  const addToBulkReturn = (borrow: ActiveBorrow) => {
    // Check if already in list
    if (bulkReturnItems.some((item) => item.id === borrow.id)) {
      toast({
        title: "Book Already Added",
        description: "This book is already in the bulk return list.",
        variant: "destructive",
      });
      return;
    }

    setBulkReturnItems([...bulkReturnItems, borrow]);
    setBulkReturnConditions((prev) => ({
      ...prev,
      [borrow.id]: borrow.initialCondition,
    }));

    toast({
      title: "Book Added to Bulk Return",
      description: `${borrow.book.title} added to bulk return list`,
    });
  };

  // Remove book from bulk return list
  const removeFromBulkReturn = (borrowId: string) => {
    const removedItem = bulkReturnItems.find((item) => item.id === borrowId);
    setBulkReturnItems(bulkReturnItems.filter((item) => item.id !== borrowId));

    const newConditions = { ...bulkReturnConditions };
    delete newConditions[borrowId];
    setBulkReturnConditions(newConditions);

    if (removedItem) {
      toast({
        title: "Book Removed",
        description: `${removedItem.book.title} removed from bulk return list`,
      });
    }
  };

  // Process bulk return
  const processBulkReturn = async () => {
    if (bulkReturnItems.length === 0) {
      toast({
        title: "No Books to Return",
        description: "Please add books to the bulk return list first.",
        variant: "destructive",
      });
      return;
    }

    // Check if all books have conditions selected
    const missingConditions = bulkReturnItems.filter(
      (item) => !bulkReturnConditions[item.id]
    );

    if (missingConditions.length > 0) {
      toast({
        title: "Missing Conditions",
        description: `Please select conditions for ${missingConditions.length} book(s).`,
        variant: "destructive",
      });
      return;
    }

    setBulkReturnProcessing(true);

    try {
      const results = [];
      const errors = [];
      let totalFines = 0;

      for (const item of bulkReturnItems) {
        try {
          const condition = bulkReturnConditions[item.id];
          const status = getBorrowStatus(item);

          // Process return transaction
          await createReturnTransaction({
            borrowTransactionId: item.id,
            returnCondition: condition as any,
            notes: `Returned via bulk return module. Fine: ₱${status.fineAmount.toFixed(
              2
            )}`,
            librarianId:
              allUsers.find((u) => u.role === "LIBRARIAN")?.id || "system",
          });

          results.push(
            `${item.book.title} - Successfully returned by ${item.user.firstName} ${item.user.lastName}`
          );

          if (status.fineAmount > 0) {
            totalFines += status.fineAmount;
          }
        } catch (error) {
          errors.push(
            `${item.book.title} - ${
              error instanceof Error ? error.message : "Unknown error"
            }`
          );
        }
      }

      // Show results
      if (results.length > 0) {
        toast({
          title: "Bulk Return Results",
          description: `Successfully returned ${results.length} book(s). ${
            errors.length > 0 ? `${errors.length} failed.` : ""
          } ${totalFines > 0 ? `Total fines: ₱${totalFines.toFixed(2)}` : ""}`,
        });
      }

      if (errors.length > 0) {
        toast({
          title: "Some Books Failed to Return",
          description: errors.join("\n"),
          variant: "destructive",
        });
      }

      // Clear bulk return list if all successful
      if (errors.length === 0) {
        setBulkReturnItems([]);
        setBulkReturnConditions({});
        setIsBulkReturnMode(false);

        // Refresh data
        await refreshBorrows();
      }
    } catch (error) {
      toast({
        title: "Bulk Return Error",
        description:
          error instanceof Error
            ? error.message
            : "An error occurred during bulk return",
        variant: "destructive",
      });
    } finally {
      setBulkReturnProcessing(false);
    }
  };

  // Clear bulk return list
  const clearBulkReturn = () => {
    setBulkReturnItems([]);
    setBulkReturnConditions({});
    toast({
      title: "Bulk Return Cleared",
      description: "All books have been removed from the bulk return list",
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
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Return & Renew Books
          </h1>
          <p className="text-gray-600 mt-2">
            Process book returns and renewals with fine calculations and overdue
            tracking
          </p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Bulk Return Toggle */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Bulk Return Mode
              </CardTitle>
              <CardDescription>
                Return multiple books at once with combined fine calculations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Button
                  onClick={() => setIsBulkReturnMode(!isBulkReturnMode)}
                  variant={isBulkReturnMode ? "destructive" : "default"}
                  className="flex items-center gap-2"
                >
                  {isBulkReturnMode ? (
                    <>
                      <XCircle className="h-4 w-4" />
                      Exit Bulk Mode
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-4 w-4" />
                      Enable Bulk Return
                    </>
                  )}
                </Button>

                {isBulkReturnMode && (
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">Current Items:</span>{" "}
                    {bulkReturnItems.length}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* QR Code Scanner */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="h-5 w-5" />
                QR Code Scanner
              </CardTitle>
              <CardDescription>Scan book or borrower QR codes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isCameraActive ? (
                <>
                  <Button
                    onClick={() => setIsCameraActive(true)}
                    className="w-full flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Camera className="h-4 w-4" />
                    Start Camera Scanner
                  </Button>
                  <div className="text-center text-gray-600">
                    <div className="mx-auto w-20 h-20 bg-gray-100 rounded-xl flex items-center justify-center mb-3 border-2 border-dashed border-gray-300">
                      <Camera className="h-10 w-10 text-gray-400" />
                    </div>
                    <p className="text-sm">
                      Click 'Start Camera Scanner' to scan book and user QR
                      codes
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-4">
                    <div className="w-full h-80 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden relative">
                      <QRScanner
                        onScan={handleBookScan}
                        isActive={isCameraActive}
                        onError={(error) => {
                          toast({
                            title: "QR Scan Error",
                            description: error,
                            variant: "destructive",
                          });
                        }}
                        className="w-full h-full"
                      />
                      {/* Scanning overlay */}
                      <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-white rounded-lg">
                          <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-blue-500 rounded-tl-lg"></div>
                          <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-blue-500 rounded-tr-lg"></div>
                          <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-blue-500 rounded-bl-lg"></div>
                          <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-blue-500 rounded-br-lg"></div>
                        </div>
                      </div>
                    </div>
                    <Button
                      onClick={() => setIsCameraActive(false)}
                      variant="destructive"
                      className="w-full flex items-center gap-2"
                    >
                      <CameraOff className="h-4 w-4" />
                      Stop Camera Scanner
                    </Button>
                    <div className="text-center text-gray-600">
                      <p className="text-sm">
                        Point your camera at a book or user QR code to scan
                      </p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Manual Book Search */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Manual Book Search
              </CardTitle>
              <CardDescription>
                Search for borrowed books if QR scanning is not available
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by borrower name, book title, or transaction ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Selected Book Information */}
          {selectedReturn ? (
            <Card className="border-2 border-gray-200 shadow-lg">
              <CardHeader className="bg-gray-50">
                <CardTitle className="flex items-center gap-2 text-gray-900">
                  <BookOpen className="h-5 w-5 text-blue-600" />
                  Selected Book
                </CardTitle>
                <CardDescription className="text-gray-600">
                  Book information for return or renewal
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-6">
                <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                  <div className="font-semibold text-blue-900 mb-2 text-lg">
                    {selectedReturn.book.title}
                  </div>
                  <div className="text-sm text-blue-700 mb-2">
                    <span className="font-medium">Author:</span>{" "}
                    {selectedReturn.book.author}
                  </div>
                  <div className="text-sm text-blue-700">
                    <span className="font-medium">
                      Copy #{selectedReturn.bookcopy.copyNumber}
                    </span>{" "}
                    • <span className="font-medium">Borrower:</span>{" "}
                    {selectedReturn.user.firstName}{" "}
                    {selectedReturn.user.lastName}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium">Action Type</Label>
                    <div className="flex gap-2 mt-2">
                      <Button
                        variant={
                          actionType === "return" ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => setActionType("return")}
                        className="flex items-center gap-2"
                      >
                        <CheckCircle className="h-4 w-4" />
                        Return
                      </Button>
                      <Button
                        variant={actionType === "renew" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setActionType("renew")}
                        disabled={!canRenew}
                        className="flex items-center gap-2"
                      >
                        <RefreshCw className="h-4 w-4" />
                        Renew
                      </Button>
                    </div>
                    {!canRenew && (
                      <p className="text-sm text-red-600 mt-2">
                        Cannot renew: {renewalReason}
                      </p>
                    )}
                  </div>

                  {actionType === "return" && (
                    <>
                      <div>
                        <Label
                          htmlFor="condition"
                          className="text-sm font-medium"
                        >
                          Book Condition
                        </Label>
                        <div className="mt-2">
                          <Select
                            value={bookCondition}
                            onValueChange={setBookCondition}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select condition" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="EXCELLENT">
                                Excellent
                              </SelectItem>
                              <SelectItem value="GOOD">Good</SelectItem>
                              <SelectItem value="FAIR">Fair</SelectItem>
                              <SelectItem value="POOR">Poor</SelectItem>
                              <SelectItem value="DAMAGED">Damaged</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="notes" className="text-sm font-medium">
                          Return Notes (Optional)
                        </Label>
                        <Input
                          id="notes"
                          value={returnNotes}
                          onChange={(e) => setReturnNotes(e.target.value)}
                          placeholder="Add any notes about the return..."
                          className="mt-2"
                        />
                      </div>

                      {/* Fine Information */}
                      {(() => {
                        const status = getBorrowStatus(selectedReturn);
                        if (status.isOverdue) {
                          return (
                            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                              <div className="flex items-center gap-2 text-red-800">
                                <AlertTriangle className="h-4 w-4" />
                                <span className="text-sm font-medium">
                                  Overdue Fine
                                </span>
                              </div>
                              <p className="text-sm text-red-700 mt-1">
                                This book is {status.daysOverdue} days overdue.
                                Fine amount: ₱{status.fineAmount.toFixed(2)}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      })()}

                      <Button
                        onClick={handleProcessReturn}
                        disabled={isProcessingReturn || !bookCondition}
                        className="w-full"
                      >
                        {isProcessingReturn ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Processing...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Process Return
                          </>
                        )}
                      </Button>
                    </>
                  )}

                  {actionType === "renew" && (
                    <>
                      <div>
                        <Label
                          htmlFor="renewalNotes"
                          className="text-sm font-medium"
                        >
                          Renewal Notes (Optional)
                        </Label>
                        <Input
                          id="renewalNotes"
                          value={renewalNotes}
                          onChange={(e) => setRenewalNotes(e.target.value)}
                          placeholder="Add any notes about the renewal..."
                          className="mt-2"
                        />
                      </div>

                      {/* New Due Date Preview */}
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center gap-2 text-blue-800">
                          <Clock className="h-4 w-4" />
                          <span className="text-sm font-medium">
                            New Due Date
                          </span>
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
                      </div>

                      <Button
                        onClick={handleProcessReturn}
                        disabled={isProcessingReturn}
                        className="w-full"
                      >
                        {isProcessingReturn ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Processing...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Process Renewal
                          </>
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-2 border-gray-200 shadow-lg">
              <CardHeader className="bg-gray-50">
                <CardTitle className="flex items-center gap-2 text-gray-900">
                  <BookOpen className="h-5 w-5 text-blue-600" />
                  Selected Book
                </CardTitle>
                <CardDescription className="text-gray-600">
                  Book information from QR scan or search
                </CardDescription>
              </CardHeader>
              <CardContent className="p-8">
                <div className="text-center text-gray-600">
                  <div className="mx-auto w-24 h-24 bg-gray-100 rounded-xl flex items-center justify-center mb-4 border-2 border-dashed border-gray-300">
                    <BookOpen className="h-12 w-12 text-gray-400" />
                  </div>
                  <p className="text-lg font-medium mb-2">
                    No book selected yet
                  </p>
                  <p className="text-sm text-gray-500">
                    Scan a book QR code or search to see details
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Bulk Return List */}
      {isBulkReturnMode && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Bulk Return List
            </CardTitle>
            <CardDescription>
              Books to be returned in this session
            </CardDescription>
          </CardHeader>
          <CardContent>
            {bulkReturnItems.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <BookOpen className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>No books added to bulk return list yet.</p>
                <p className="text-sm">
                  Select books from the table below to add them.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {bulkReturnItems.map((item) => {
                  const status = getBorrowStatus(item);
                  return (
                    <div
                      key={item.id}
                      className="p-4 border rounded-lg bg-gray-50"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-semibold text-gray-900 mb-1">
                            {item.book.title}
                          </div>
                          <div className="text-sm text-gray-600 mb-2">
                            <span className="font-medium">Author:</span>{" "}
                            {item.book.author}
                          </div>
                          <div className="text-sm text-gray-600 mb-2">
                            <span className="font-medium">Borrower:</span>{" "}
                            {item.user.firstName} {item.user.lastName}
                          </div>
                          <div className="text-sm text-gray-600 mb-2">
                            <span className="font-medium">Copy:</span> #
                            {item.bookcopy.copyNumber}
                          </div>
                          {status.isOverdue && (
                            <div className="text-sm text-red-600">
                              <span className="font-medium">Fine:</span> ₱
                              {status.fineAmount.toFixed(2)} (
                              {status.daysOverdue} days overdue)
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2 ml-4">
                          <Select
                            value={bulkReturnConditions[item.id] || ""}
                            onValueChange={(value) =>
                              setBulkReturnConditions((prev) => ({
                                ...prev,
                                [item.id]: value,
                              }))
                            }
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue placeholder="Condition" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="EXCELLENT">
                                Excellent
                              </SelectItem>
                              <SelectItem value="GOOD">Good</SelectItem>
                              <SelectItem value="FAIR">Fair</SelectItem>
                              <SelectItem value="POOR">Poor</SelectItem>
                              <SelectItem value="DAMAGED">Damaged</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            onClick={() => removeFromBulkReturn(item.id)}
                            variant="outline"
                            size="sm"
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="flex gap-3 pt-4 border-t">
                  <Button
                    onClick={processBulkReturn}
                    disabled={bulkReturnProcessing}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    {bulkReturnProcessing ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Process Bulk Return ({bulkReturnItems.length} books)
                      </>
                    )}
                  </Button>

                  <Button
                    onClick={clearBulkReturn}
                    variant="outline"
                    disabled={bulkReturnProcessing}
                  >
                    Clear All
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Borrowed Books Table - Full Width Below */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Borrowed Books
          </CardTitle>
          <CardDescription>
            {filteredBorrows.length} book
            {filteredBorrows.length !== 1 ? "s" : ""} currently borrowed
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">
                    Transaction ID
                  </TableHead>
                  <TableHead className="font-semibold">Borrower</TableHead>
                  <TableHead className="font-semibold">Book</TableHead>
                  <TableHead className="font-semibold">Due Date</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">Fine</TableHead>
                  <TableHead className="font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBorrows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center text-muted-foreground py-8"
                    >
                      No borrowed books found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBorrows.map((borrow) => {
                    const status = getBorrowStatus(borrow);
                    return (
                      <TableRow key={borrow.id} className="hover:bg-muted/50">
                        <TableCell className="font-mono text-sm">
                          {borrow.id}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <div className="font-medium">
                                {borrow.user.firstName} {borrow.user.lastName}
                              </div>
                              <Badge variant="outline" className="text-xs">
                                {borrow.user.role}
                              </Badge>
                            </div>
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
                            <span
                              className={
                                status.isOverdue
                                  ? "text-red-600 font-medium"
                                  : ""
                              }
                            >
                              {new Date(borrow.dueDate).toLocaleDateString()}
                            </span>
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
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSelectBook(borrow)}
                              className="flex items-center gap-2"
                            >
                              <ArrowRight className="h-4 w-4" />
                              Process
                            </Button>
                            {isBulkReturnMode && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => addToBulkReturn(borrow)}
                                disabled={bulkReturnItems.some(
                                  (item) => item.id === borrow.id
                                )}
                                className="flex items-center gap-2"
                              >
                                <BookOpen className="h-4 w-4" />
                                Add to Bulk
                              </Button>
                            )}
                          </div>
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
        <DialogContent className="max-w-[90vw] md:max-w-[800px] max-h-[90vh] overflow-y-auto">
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

      {/* Fine Confirmation Dialog */}
      <AlertDialog open={showFineDialog} onOpenChange={setShowFineDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Overdue Fine Detected</AlertDialogTitle>
            <AlertDialogDescription>
              This book is {daysOverdue} days overdue with a fine of ₱
              {fineAmount.toFixed(2)}. The fine will be automatically created
              and the user will need to pay it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={showTransactionConfirmation}>
              Continue with Return
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Transaction Confirmation Dialog */}
      <Dialog
        open={showTransactionDialog}
        onOpenChange={setShowTransactionDialog}
      >
        <DialogContent className="max-w-[90vw] md:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {actionType === "return"
                ? "Confirm Return Transaction"
                : "Confirm Renewal Transaction"}
            </DialogTitle>
            <DialogDescription>
              {actionType === "return"
                ? "Review the return transaction details before confirming"
                : "Review the renewal details before confirming"}
            </DialogDescription>
          </DialogHeader>

          {transactionDetails && (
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
                      {transactionDetails.borrower.firstName}{" "}
                      {transactionDetails.borrower.middleInitial}{" "}
                      {transactionDetails.borrower.lastName}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">ID:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.id}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">Role:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.role}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">Email:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.email}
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
                      {transactionDetails.book.title}
                    </span>
                  </div>
                  <div>
                    <span className="text-green-700">Author:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.book.author}
                    </span>
                  </div>
                  <div>
                    <span className="text-green-700">Copy Number:</span>
                    <span className="ml-2 font-medium">
                      #{transactionDetails.bookCopy.copyNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-green-700">Return Condition:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.condition}
                    </span>
                  </div>
                </div>
              </div>

              {/* Transaction Details */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">
                  Transaction Details
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-700">Borrow Date:</span>
                    <span className="ml-2 font-medium">
                      {new Date(
                        transactionDetails.borrowDate
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-700">Due Date:</span>
                    <span className="ml-2 font-medium">
                      {new Date(
                        transactionDetails.dueDate
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-700">Days Overdue:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.daysOverdue > 0
                        ? `${transactionDetails.daysOverdue} days`
                        : "None"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-700">Fine Amount:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.fineAmount > 0
                        ? `₱${transactionDetails.fineAmount.toFixed(2)}`
                        : "None"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Fine Notice */}
              {transactionDetails.fineAmount > 0 && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2 text-red-800">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">Fine Notice</span>
                  </div>
                  <p className="text-sm text-red-700 mt-1">
                    A fine of ₱{transactionDetails.fineAmount.toFixed(2)} will
                    be created for this user. They can pay it through the fines
                    management module or overdue tracking module.
                  </p>
                  <p className="text-xs text-red-600 mt-1">
                    {actionType === "return"
                      ? "The return transaction will be logged in the return logs module."
                      : "The renewal transaction will be logged in the borrow logs module."}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowTransactionDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={completeReturn} disabled={isProcessingReturn}>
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
                      Confirm Return
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Confirm Renewal
                    </>
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Error Dialog */}
      <AlertDialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-500" />
              {errorTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-700">
              {errorMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowErrorDialog(false)}>
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
