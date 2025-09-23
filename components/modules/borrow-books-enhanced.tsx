"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  QrCode,
  Search,
  Camera,
  AlertCircle,
  CheckCircle,
  BookOpen,
  User,
  Clock,
  XCircle,
  Info,
  RefreshCw,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { useUsers } from "@/hooks/use-users";
import { useBookCopies } from "@/hooks/use-book-copies";
import { SkeletonTable } from "@/components/ui/skeleton";
import { useBorrowTransactions } from "@/hooks/use-borrow-transactions";
import { useAutoRefresh } from "@/hooks/use-auto-refresh";
import { QRScanner } from "@/components/ui/qr-scanner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface UserType {
  id: string;
  firstName: string;
  middleInitial?: string;
  lastName: string;
  email: string;
  role: "STUDENT" | "TEACHER" | "LIBRARIAN";
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  currentBorrows?: number;
  maxBorrows?: number;
  hasOverdue?: boolean;
  hasFines?: boolean;
  fineAmount?: number;
}

interface BookCopy {
  id: string;
  bookId: string;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
    qrCode: string;
  };
  copyNumber: number;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  status: "AVAILABLE" | "BORROWED" | "RESERVED" | "LOST" | "DAMAGED";
  location: string;
  qr?: string;
  dateAcquired: string;
  lastUpdated: string;
}

export function BorrowBooksEnhanced() {
  const [selectedBorrower, setSelectedBorrower] = useState<UserType | null>(
    null
  );
  const [scannedCopy, setScannedCopy] = useState<BookCopy | null>(null);
  const [conditionAssessment, setConditionAssessment] = useState<
    BookCopy["condition"] | ""
  >("");
  const [conditionNotes, setConditionNotes] = useState("");
  const [borrowerSearch, setBorrowerSearch] = useState("");
  const [bookSearch, setBookSearch] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showTransactionDialog, setShowTransactionDialog] = useState(false);
  const [transactionDetails, setTransactionDetails] = useState<any>(null);
  const [fromReservation, setFromReservation] = useState(false);
  const [reservationData, setReservationData] = useState<any>(null);

  // Multiple book selection state
  const [selectedBooks, setSelectedBooks] = useState<Set<string>>(new Set());
  const [bulkBorrowItems, setBulkBorrowItems] = useState<any[]>([]);
  const [bulkBorrowProcessing, setBulkBorrowProcessing] = useState(false);

  // Borrow requests state
  const [borrowRequests, setBorrowRequests] = useState<any[]>([]);
  const [borrowRequestsLoading, setBorrowRequestsLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [showRequestDialog, setShowRequestDialog] = useState(false);
  const [requestStatusFilter, setRequestStatusFilter] = useState("all");
  const [requestSearch, setRequestSearch] = useState("");

  // Confirmation dialog state
  const [isConfirmApproveOpen, setIsConfirmApproveOpen] = useState(false);
  const [isConfirmRejectOpen, setIsConfirmRejectOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    action: "APPROVE" | "REJECT";
    requestId: string;
    copyId?: string;
    librarianId?: string;
  } | null>(null);

  // Use hooks for data
  const {
    users: allUsers,
    loading: usersLoading,
    error: usersError,
  } = useUsers("all");
  const {
    copies: allCopies,
    loading: copiesLoading,
    error: copiesError,
    getAvailableCopies,
    updateCopyStatus,
  } = useBookCopies();
  const {
    createTransaction,
    loading: transactionLoading,
    transactions,
    refreshTransactions: refreshBorrows,
  } = useBorrowTransactions();

  // Auto-refresh data every 30 seconds
  useAutoRefresh({
    interval: 30000,
    enabled: true,
    onRefresh: async () => {
      await refreshBorrows();
      await fetchBorrowRequests();
    },
  });

  // Ensure transactions is always an array to prevent filter errors
  const safeTransactions = Array.isArray(transactions) ? transactions : [];

  // Handle pre-filled reservation data
  useEffect(() => {
    const storedData = sessionStorage.getItem("reservationData");
    console.log(
      "🔍 Checking for reservation data in sessionStorage:",
      storedData
    );

    if (storedData) {
      try {
        const data = JSON.parse(storedData);
        console.log("📋 Parsed reservation data:", data);
        setReservationData(data);
        setFromReservation(true);

        // Pre-fill book search with the reserved book immediately
        if (data.bookId) {
          console.log(
            "📚 Pre-filling book search with:",
            data.bookTitle || data.bookId
          );
          setBookSearch(data.bookTitle || data.bookId);
        }

        // Don't clear sessionStorage yet - wait for users to load
      } catch (error) {
        console.error("Error parsing reservation data:", error);
        sessionStorage.removeItem("reservationData");
      }
    }
  }, []); // Run only once on mount

  // Handle user selection once users are loaded
  useEffect(() => {
    console.log("👥 User selection effect triggered:", {
      fromReservation,
      hasReservationData: !!reservationData,
      usersCount: allUsers.length,
      usersLoading,
      reservationData,
    });

    if (
      fromReservation &&
      reservationData &&
      allUsers.length > 0 &&
      !usersLoading
    ) {
      console.log("✅ Conditions met, attempting to select borrower");

      // Automatically select the borrower
      if (reservationData.borrowerId) {
        console.log(
          "🔍 Looking for borrower with ID:",
          reservationData.borrowerId
        );
        const borrower = allUsers.find(
          (user) => user.id === reservationData.borrowerId
        );
        console.log("👤 Found borrower:", borrower);

        if (borrower) {
          console.log("✅ Setting selected borrower:", borrower);
          setSelectedBorrower(borrower);
          setBorrowerSearch(`${borrower.firstName} ${borrower.lastName}`);

          // Now clear the sessionStorage since we've processed everything
          sessionStorage.removeItem("reservationData");
          console.log("🗑️ Cleared sessionStorage");
        }
      }
    }
  }, [allUsers, usersLoading, fromReservation, reservationData]);

  // Debug: Log when copies data changes
  useEffect(() => {
    console.log("🔄 Copies data updated:", {
      count: allCopies.length,
      loading: copiesLoading,
      error: copiesError,
      firstCopy: allCopies[0],
    });
  }, [allCopies, copiesLoading, copiesError]);

  // Fetch borrow requests on component mount and when filters change
  useEffect(() => {
    fetchBorrowRequests();
  }, [requestStatusFilter, requestSearch]);

  // Calculate due date based on user role
  const calculateDueDate = (userRole: string): Date => {
    const now = new Date();
    let dueDays = 14; // Default

    switch (userRole) {
      case "STUDENT":
        dueDays = 3; // 3 days for students
        break;
      case "TEACHER":
        dueDays = 14; // 2 weeks for teachers
        break;
      case "LIBRARIAN":
        dueDays = 90; // End of semester for librarians
        break;
      default:
        dueDays = 14;
    }

    const dueDate = new Date(now);
    dueDate.setDate(now.getDate() + dueDays);
    return dueDate;
  };

  // Fetch borrow requests
  const fetchBorrowRequests = async () => {
    setBorrowRequestsLoading(true);
    try {
      const params = new URLSearchParams();
      if (requestStatusFilter !== "all") {
        params.append("status", requestStatusFilter);
      }
      if (requestSearch) {
        params.append("search", requestSearch);
      }

      const response = await fetch(`/api/borrow-requests?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        // Ensure we have a valid array and filter out any null/undefined requests
        const requests = Array.isArray(data.data?.requests)
          ? data.data.requests.filter((request: unknown) => request != null)
          : [];
        setBorrowRequests(requests);
      } else {
        console.error("Failed to fetch borrow requests:", data.error);
        setBorrowRequests([]); // Set empty array on error
      }
    } catch (error) {
      console.error("Error fetching borrow requests:", error);
      setBorrowRequests([]); // Set empty array on error
    } finally {
      setBorrowRequestsLoading(false);
    }
  };

  // Process borrow request (approve/reject)
  const processBorrowRequest = async (
    requestId: string,
    action: string,
    copyId?: string,
    librarianId?: string
  ) => {
    try {
      const response = await fetch(`/api/borrow-requests/${requestId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          copyId,
          librarianId: librarianId || "system",
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: action === "APPROVE" ? "Request Approved" : "Request Rejected",
          description: data.message,
        });

        // Refresh the requests list
        await fetchBorrowRequests();
        setShowRequestDialog(false);
        setSelectedRequest(null);
      } else {
        toast({
          title: "Error",
          description: data.error?.message || "Failed to process request",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error processing borrow request:", error);
      toast({
        title: "Error",
        description: "Failed to process request",
        variant: "destructive",
      });
    }
  };

  // Handle confirmation actions
  const handleConfirmAction = async () => {
    if (!pendingAction) return;

    await processBorrowRequest(
      pendingAction.requestId,
      pendingAction.action,
      pendingAction.copyId,
      pendingAction.librarianId
    );

    // Close dialogs and reset state
    setIsConfirmApproveOpen(false);
    setIsConfirmRejectOpen(false);
    setPendingAction(null);
  };

  const handleApproveClick = () => {
    if (!selectedRequest) return;
    setPendingAction({
      action: "APPROVE",
      requestId: selectedRequest.id,
      copyId: undefined,
      librarianId: "system",
    });
    setIsConfirmApproveOpen(true);
  };

  const handleRejectClick = () => {
    if (!selectedRequest) return;
    setPendingAction({
      action: "REJECT",
      requestId: selectedRequest.id,
      copyId: undefined,
      librarianId: "system",
    });
    setIsConfirmRejectOpen(true);
  };

  // Handle QR scan results
  const handleQRScan = (scanData: any) => {
    console.log("QR Scan Data:", scanData); // Debug log

    // Handle user QR codes
    if (scanData.type === "LIBRARY_USER") {
      console.log("User QR code scanned:", scanData);

      // Find the user in the system
      const scannedId = scanData.userId || scanData.studentId;
      const foundUser = allUsers.find((user) => user.id === scannedId);

      if (foundUser) {
        console.log("✅ User found, setting selected borrower:", foundUser);
        setSelectedBorrower(foundUser);
        setBorrowerSearch(`${foundUser.firstName} ${foundUser.lastName}`);
        toast({
          title: "User Scanned Successfully",
          description: `Found: ${foundUser.firstName} ${foundUser.lastName} (${foundUser.role})`,
        });
      } else {
        toast({
          title: "User Not Found",
          description: "This user could not be found in the system.",
          variant: "destructive",
        });
      }
      return;
    }

    // Handle book QR codes
    if (
      scanData.type === "LIBRARY_BOOK_COPY" ||
      scanData.type === "LIBRARY_BOOK"
    ) {
      console.log("Book QR code scanned:", scanData);
      console.log("All copies available:", allCopies.length);
      console.log("All copies:", allCopies);

      let foundCopy = null;

      if (scanData.type === "LIBRARY_BOOK_COPY" && scanData.bookCopyId) {
        // Direct copy scan - find the specific copy
        console.log("Looking for book copy with ID:", scanData.bookCopyId);
        foundCopy = allCopies.find(
          (copy) =>
            copy.id === scanData.bookCopyId && copy.status === "AVAILABLE"
        );
        console.log("Found copy (available):", foundCopy);

        if (!foundCopy) {
          // Check if copy exists but not available
          const existingCopy = allCopies.find(
            (copy) => copy.id === scanData.bookCopyId
          );
          console.log("Found copy (any status):", existingCopy);
          if (existingCopy) {
            toast({
              title: "Book Copy Not Available",
              description: `Copy #${existingCopy.copyNumber} of "${
                existingCopy.book.title
              }" is currently ${existingCopy.status.toLowerCase()}.`,
              variant: "destructive",
            });
          } else {
            toast({
              title: "Book Copy Not Found",
              description: "This book copy could not be found in the system.",
              variant: "destructive",
            });
          }
          return;
        }
      } else if (scanData.type === "LIBRARY_BOOK" && scanData.bookId) {
        // Legacy book scan - find any available copy of this book
        foundCopy = allCopies.find(
          (copy) =>
            copy.bookId === scanData.bookId && copy.status === "AVAILABLE"
        );

        if (!foundCopy) {
          toast({
            title: "Book Copy Not Available",
            description: "No available copy found for this book.",
            variant: "destructive",
          });
          return;
        }
      }

      if (foundCopy) {
        console.log("✅ Copy found, setting scanned copy:", foundCopy);
        setScannedCopy(foundCopy);
        setConditionAssessment(foundCopy.condition); // Set current condition
        toast({
          title: "Book Copy Scanned Successfully",
          description: `Found: ${foundCopy.book.title} (Copy #${foundCopy.copyNumber})`,
        });
      }
    }
  };

  // Handle QR scan errors
  const handleQRScanError = (error: string) => {
    toast({
      title: "QR Scan Error",
      description: error,
      variant: "destructive",
    });
  };

  // Toggle book selection for multiple borrowing
  const toggleBookSelection = (bookCopyId: string) => {
    console.log("Toggling selection for book copy:", bookCopyId);
    const newSelected = new Set(selectedBooks);
    if (newSelected.has(bookCopyId)) {
      newSelected.delete(bookCopyId);
      console.log("Removed from selection");
    } else {
      newSelected.add(bookCopyId);
      console.log("Added to selection");
    }
    console.log("Current selection:", Array.from(newSelected));
    setSelectedBooks(newSelected);
  };

  // Add selected books to borrow list
  const addSelectedBooksToBorrowList = () => {
    console.log("Adding selected books to borrow list");
    console.log("Selected books:", Array.from(selectedBooks));
    console.log("Selected borrower:", selectedBorrower);

    if (selectedBooks.size === 0) {
      toast({
        title: "No Books Selected",
        description: "Please select books first.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedBorrower) {
      toast({
        title: "No Borrower Selected",
        description: "Please select a borrower first.",
        variant: "destructive",
      });
      return;
    }

    // Check current borrowing status
    const currentBorrows = safeTransactions.filter(
      (transaction) =>
        transaction.userId === selectedBorrower.id && !transaction.returnDate
    ).length;

    console.log("Current borrows:", currentBorrows);

    if (currentBorrows >= 3) {
      toast({
        title: "Borrowing Limit Reached",
        description: `${selectedBorrower.firstName} ${selectedBorrower.lastName} has already borrowed 3 books and cannot borrow more.`,
        variant: "destructive",
      });
      return;
    }

    const remainingSlots = 3 - currentBorrows;
    if (selectedBooks.size > remainingSlots) {
      toast({
        title: "Borrowing Limit Exceeded",
        description: `${selectedBorrower.firstName} ${selectedBorrower.lastName} can only borrow ${remainingSlots} more book(s).`,
        variant: "destructive",
      });
      return;
    }

    // Add selected books to borrow list
    const newItems: any[] = [];
    selectedBooks.forEach((bookCopyId) => {
      console.log("Processing book copy ID:", bookCopyId);
      const copy = allCopies.find((c) => c.id === bookCopyId);
      console.log("Found copy:", copy);

      if (copy && copy.status === "AVAILABLE") {
        const newItem = {
          book: copy.book,
          bookCopy: copy,
          borrower: selectedBorrower,
          expectedReturnDate: new Date(
            Date.now() + 14 * 24 * 60 * 60 * 1000
          ).toISOString(),
        };

        newItems.push(newItem);
        console.log("Added new item:", newItem);
      }
    });

    console.log("Total new items:", newItems.length);
    console.log("Current bulk borrow items:", bulkBorrowItems.length);

    if (newItems.length === 0) {
      toast({
        title: "No Valid Books",
        description: "None of the selected books are available for borrowing.",
        variant: "destructive",
      });
      return;
    }

    setBulkBorrowItems([...bulkBorrowItems, ...newItems]);
    setSelectedBooks(new Set());

    toast({
      title: "Books Added to Borrow List",
      description: `Added ${newItems.length} book(s) to borrow list for ${selectedBorrower.firstName} ${selectedBorrower.lastName}`,
    });
  };

  // Process bulk borrow
  const processBulkBorrow = async () => {
    if (bulkBorrowItems.length === 0) {
      toast({
        title: "No Books to Borrow",
        description: "Please add books to the borrow list first.",
        variant: "destructive",
      });
      return;
    }

    setBulkBorrowProcessing(true);

    try {
      const results = [];
      const errors = [];

      for (const item of bulkBorrowItems) {
        try {
          // Check borrowing limit again before processing
          const currentBorrows = safeTransactions.filter(
            (transaction) =>
              transaction.userId === item.borrower.id && !transaction.returnDate
          ).length;

          if (currentBorrows >= 3) {
            errors.push(
              `${item.book.title} - ${item.borrower.firstName} ${item.borrower.lastName} has reached borrowing limit (${currentBorrows}/3)`
            );
            continue;
          }

          // Check if this specific book copy is still available
          const isStillAvailable = allCopies.find(
            (copy) =>
              copy.id === item.bookCopy.id && copy.status === "AVAILABLE"
          );

          if (!isStillAvailable) {
            errors.push(
              `${item.book.title} - Copy #${item.bookCopy.copyNumber} is no longer available`
            );
            continue;
          }

          const result = await createTransaction({
            userId: item.borrower.id,
            bookCopyId: item.bookCopy.id,
            initialCondition: item.bookCopy.condition || "GOOD",
          });

          if (result) {
            // Update copy status to borrowed
            await updateCopyStatus(item.bookCopy.id, "BORROWED");

            results.push(
              `${item.book.title} - Successfully borrowed by ${item.borrower.firstName} ${item.borrower.lastName}`
            );
          } else {
            errors.push(`${item.book.title} - Failed to create transaction`);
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
          title: "Bulk Borrow Results",
          description: `Successfully borrowed ${results.length} book(s). ${
            errors.length > 0 ? `${errors.length} failed.` : ""
          }`,
        });
      }

      if (errors.length > 0) {
        toast({
          title: "Some Books Failed to Borrow",
          description: errors.join("\n"),
          variant: "destructive",
        });
      }

      // Clear bulk borrow list if all successful
      if (errors.length === 0) {
        setBulkBorrowItems([]);

        // Refresh transactions to show updated borrowing status
        await refreshBorrows();
      }
    } catch (error) {
      toast({
        title: "Bulk Borrow Error",
        description:
          error instanceof Error
            ? error.message
            : "An error occurred during bulk borrowing",
        variant: "destructive",
      });
    } finally {
      setBulkBorrowProcessing(false);
    }
  };

  // Clear bulk borrow list
  const clearBulkBorrow = () => {
    setBulkBorrowItems([]);
    toast({
      title: "Borrow List Cleared",
      description: "All books have been removed from the borrow list",
    });
  };

  // Remove book from bulk borrow list
  const removeFromBulkBorrow = (index: number) => {
    const removedItem = bulkBorrowItems[index];
    setBulkBorrowItems(bulkBorrowItems.filter((_, i) => i !== index));
    toast({
      title: "Book Removed",
      description: `${removedItem.book.title} removed from borrow list`,
    });
  };

  const canBorrow = (
    user: UserType
  ): { canBorrow: boolean; reason?: string; details?: string[] } => {
    const issues: string[] = [];

    if (user.status !== "ACTIVE") {
      issues.push("Account is not active");
    }

    // Check borrowing limits based on role
    const maxBorrows =
      user.role === "STUDENT" ? 3 : user.role === "TEACHER" ? 10 : 20;
    const currentBorrows = user.currentBorrows || 0;

    if (currentBorrows >= maxBorrows) {
      issues.push(
        `Borrowing limit reached (${currentBorrows}/${maxBorrows} books)`
      );
    }

    if (user.hasOverdue) {
      issues.push("Has overdue books that must be returned first");
    }

    if (user.hasFines && (user.fineAmount || 0) > 0) {
      issues.push(`Has unpaid fines: ₱${(user.fineAmount || 0).toFixed(2)}`);
    }

    if (issues.length > 0) {
      return {
        canBorrow: false,
        reason: issues[0], // Primary reason
        details: issues, // All issues for detailed display
      };
    }

    return { canBorrow: true };
  };

  const handleProcessBorrow = async () => {
    if (!selectedBorrower || !scannedCopy || !conditionAssessment) {
      toast({
        title: "Error",
        description:
          "Please scan both borrower and book, and assess condition.",
        variant: "destructive",
      });
      return;
    }

    const borrowCheck = canBorrow(selectedBorrower);
    if (!borrowCheck.canBorrow) {
      toast({
        title: "Cannot Process Borrowing",
        description: borrowCheck.reason,
        variant: "destructive",
      });
      return;
    }

    // Show transaction details first
    const dueDate = calculateDueDate(selectedBorrower.role);
    setTransactionDetails({
      borrower: selectedBorrower,
      book: scannedCopy.book,
      bookCopy: scannedCopy,
      condition: conditionAssessment,
      dueDate: dueDate,
      borrowDate: new Date(),
    });
    setShowTransactionDialog(true);
  };

  const completeBorrowing = async () => {
    if (!selectedBorrower || !scannedCopy || !conditionAssessment) return;

    setIsProcessing(true);

    try {
      await createTransaction({
        userId: selectedBorrower.id,
        bookCopyId: scannedCopy.id,
        initialCondition: conditionAssessment,
        // notes: conditionNotes, // Temporarily commented until Prisma connection is fixed
      });

      // Update copy status
      await updateCopyStatus(scannedCopy.id, "BORROWED");

      setIsProcessing(false);
      setSelectedBorrower(null);
      setScannedCopy(null);
      setConditionAssessment("");
      setConditionNotes("");
      setBorrowerSearch("");
      setBookSearch("");
      setShowTransactionDialog(false);

      const dueDate = calculateDueDate(selectedBorrower.role);
      toast({
        title: "Success",
        description: `Book borrowed successfully! Due date: ${dueDate.toLocaleDateString()}`,
      });
    } catch (error) {
      setIsProcessing(false);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to process borrowing",
        variant: "destructive",
      });
    }
  };

  const filteredUsers = allUsers.filter(
    (user) =>
      borrowerSearch === "" ||
      `${user.firstName} ${user.lastName}`
        .toLowerCase()
        .includes(borrowerSearch.toLowerCase()) ||
      user.id.toLowerCase().includes(borrowerSearch.toLowerCase())
  );

  const filteredBooks = getAvailableCopies().filter(
    (copy) =>
      bookSearch === "" ||
      copy.book.title.toLowerCase().includes(bookSearch.toLowerCase()) ||
      copy.book.author.toLowerCase().includes(bookSearch.toLowerCase()) ||
      copy.id.toLowerCase().includes(bookSearch.toLowerCase())
  );

  if (usersLoading || copiesLoading) {
    return (
      <div className="p-6">
        <SkeletonTable />
      </div>
    );
  }

  if (usersError || copiesError) {
    return (
      <div className="p-6">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">
            Error Loading Data
          </h3>
          <p className="text-slate-600">
            {usersError ||
              copiesError ||
              "An error occurred while loading data"}
          </p>
          <div className="mt-4">
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <Tabs defaultValue="borrow" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="borrow">Borrow Books</TabsTrigger>
          <TabsTrigger value="requests">Borrow Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="borrow" className="mt-6">
          {fromReservation && (
            <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center justify-center text-slate-800">
                <CheckCircle className="w-5 h-5 mr-2" />
                <span className="font-medium">
                  Reservation Successfully Loaded! Book and borrower information
                  has been pre-filled.
                </span>
              </div>
            </div>
          )}

          <div className="mb-6">
            <h1 className="text-3xl font-bold text-slate-900 mb-2">
              Borrow Books
            </h1>
            <p className="text-slate-600 text-lg">
              Process book borrowing transactions with QR scanning or manual
              search
            </p>
          </div>

          {/* Manual Book Search - Moved to Top */}
          <Card className="mb-6 border border-slate-200 bg-white shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center text-slate-900">
                <Search className="w-5 h-5 mr-2" />
                Manual Book Search
                {fromReservation && (
                  <Badge
                    variant="secondary"
                    className="ml-2 bg-slate-100 text-slate-800"
                  >
                    From Reservation
                  </Badge>
                )}
              </CardTitle>
              <CardDescription className="text-slate-600">
                {fromReservation
                  ? "Pre-filled from reservation - book information is ready"
                  : "Search for books if QR scanning is not available"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 w-4 h-4" />
                  <Input
                    placeholder="Search books by title, author, or copy ID..."
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    className="pl-10 border-slate-200 focus:border-slate-400 focus:ring-slate-400 bg-white"
                  />
                </div>

                {bookSearch && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-60 overflow-y-auto">
                    {filteredBooks.map((copy) => (
                      <div
                        key={copy.id}
                        className={`p-4 border rounded-lg cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-all duration-200 bg-white shadow-sm ${
                          selectedBooks.has(copy.id)
                            ? "border-blue-500 bg-blue-50"
                            : "border-slate-200"
                        }`}
                        onClick={() => toggleBookSelection(copy.id)}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                              selectedBooks.has(copy.id)
                                ? "border-blue-500 bg-blue-500 text-white"
                                : "border-slate-300"
                            }`}
                          >
                            {selectedBooks.has(copy.id) && (
                              <div className="w-2 h-2 bg-white rounded-full"></div>
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-slate-900">
                              {copy.book.title}
                            </div>
                            <div className="text-sm text-slate-600 mb-2">
                              {copy.book.author}
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                                Copy #{copy.copyNumber}
                              </span>
                              <div className="flex space-x-2">
                                <Badge variant="outline" className="text-xs">
                                  {copy.condition}
                                </Badge>
                                <Badge
                                  variant="default"
                                  className="text-xs bg-slate-100 text-slate-800"
                                >
                                  Available
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedBooks.size > 0 && selectedBorrower && (
                  <div className="pt-4 border-t">
                    <Button
                      onClick={addSelectedBooksToBorrowList}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                      disabled={bulkBorrowProcessing}
                    >
                      <BookOpen className="h-4 w-4 mr-2" />
                      Add {selectedBooks.size} Selected Book
                      {selectedBooks.size > 1 ? "s" : ""} to Borrow List
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Side - Camera and Condition Assessment */}
            <div className="space-y-6">
              {/* QR Scanner */}
              <Card className="border border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center text-slate-900">
                    <Camera className="w-5 h-5 mr-2" />
                    QR Code Scanner
                  </CardTitle>
                  <CardDescription className="text-slate-600">
                    Scan book or borrower QR codes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <QRScanner
                    onScan={handleQRScan}
                    onError={handleQRScanError}
                    isActive={true}
                    className="w-full"
                  />

                  {/* Clear Selection */}
                  <div className="border-t pt-4 mt-4">
                    <p className="text-sm text-slate-600 mb-2">
                      Quick Actions:
                    </p>
                    <div className="space-y-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          setScannedCopy(null);
                          setConditionAssessment("");
                          setSelectedBorrower(null);
                          setBorrowerSearch("");
                          setBookSearch("");
                        }}
                      >
                        Clear All Selections
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Condition Assessment */}
              <Card className="border border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-slate-900">
                    Condition Assessment
                    {scannedCopy && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setScannedCopy(null);
                          setConditionAssessment("");
                        }}
                      >
                        Clear Book
                      </Button>
                    )}
                  </CardTitle>
                  <CardDescription className="text-slate-600">
                    Assess the current condition of the book
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {scannedCopy ? (
                    <div className="space-y-4">
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <div className="font-medium">
                          {scannedCopy.book.title}
                        </div>
                        <div className="text-sm text-slate-600">
                          Copy #{scannedCopy.copyNumber}
                        </div>
                        <div className="text-sm text-slate-600">
                          Previous condition: {scannedCopy.condition}
                        </div>
                      </div>

                      <div>
                        <Label
                          htmlFor="condition"
                          className="text-slate-800 font-medium"
                        >
                          Current Condition
                        </Label>
                        <Select
                          value={conditionAssessment}
                          onValueChange={(value) =>
                            setConditionAssessment(
                              value as BookCopy["condition"] | ""
                            )
                          }
                        >
                          <SelectTrigger className="border-slate-200 focus:border-slate-400 focus:ring-slate-400 bg-white">
                            <SelectValue placeholder="Assess current condition" />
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

                      <div>
                        <Label
                          htmlFor="condition-notes"
                          className="text-slate-800 font-medium"
                        >
                          Condition Notes (Optional)
                        </Label>
                        <Input
                          id="condition-notes"
                          placeholder="Add specific details about the book's condition..."
                          value={conditionNotes}
                          onChange={(e) => setConditionNotes(e.target.value)}
                          className="border-slate-200 focus:border-slate-400 focus:ring-slate-400 bg-white"
                        />
                        <p className="text-xs text-slate-500 mt-1">
                          Describe any specific damage, wear, or condition
                          details
                        </p>
                      </div>

                      {conditionAssessment &&
                        conditionAssessment !== scannedCopy.condition && (
                          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                            <div className="flex items-center text-amber-800">
                              <AlertCircle className="w-4 h-4 mr-2" />
                              <span className="text-sm font-medium">
                                Condition Changed
                              </span>
                            </div>
                            <div className="text-sm text-amber-700 mt-1">
                              Condition changed from {scannedCopy.condition} to{" "}
                              {conditionAssessment}
                            </div>
                          </div>
                        )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <BookOpen className="w-12 h-12 mx-auto text-slate-400 mb-2" />
                      <p className="text-slate-600">
                        Scan a book to assess its condition
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Side - Scanned Items and Borrower Info */}
            <div className="space-y-6">
              {/* Scanned Book Display */}
              <Card className="border border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="text-slate-900">Scanned Book</CardTitle>
                  <CardDescription className="text-slate-600">
                    Book information from QR scan
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {scannedCopy ? (
                    <div className="space-y-3">
                      <div className="p-4 border border-slate-200 rounded-lg bg-white shadow-sm">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="font-medium text-lg">
                              {scannedCopy.book.title}
                            </div>
                            <div className="text-slate-600">
                              {scannedCopy.book.author}
                            </div>
                            <div className="text-sm text-slate-500 mt-1">
                              Copy #{scannedCopy.copyNumber} • {scannedCopy.id}
                            </div>
                            <div className="text-sm text-slate-500">
                              Location: {scannedCopy.location}
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge
                              variant="default"
                              className="bg-slate-100 text-slate-800"
                            >
                              Available
                            </Badge>
                            <div className="text-sm text-slate-500 mt-1">
                              Condition: {scannedCopy.condition}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <QrCode className="w-12 h-12 mx-auto text-slate-400 mb-2" />
                      <p className="text-slate-600">No book scanned yet</p>
                      <p className="text-sm text-slate-500">
                        Scan a book QR code to see details
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Borrower Selection/Info */}
              <Card className="border border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-slate-900">
                    <div className="flex items-center">
                      <User className="w-5 h-5 mr-2" />
                      Borrower Information
                      {fromReservation && (
                        <Badge
                          variant="secondary"
                          className="ml-2 bg-slate-100 text-slate-800"
                        >
                          From Reservation
                        </Badge>
                      )}
                    </div>
                    {selectedBorrower && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedBorrower(null);
                          setBorrowerSearch("");
                        }}
                      >
                        Clear User
                      </Button>
                    )}
                  </CardTitle>
                  <CardDescription className="text-slate-600">
                    {fromReservation
                      ? "Pre-filled from reservation - borrower information is ready"
                      : "Scan or search for the borrower"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 w-4 h-4" />
                      <Input
                        placeholder="Search by name or ID..."
                        value={borrowerSearch}
                        onChange={(e) => setBorrowerSearch(e.target.value)}
                        className="pl-10 border-slate-200 focus:border-slate-400 focus:ring-slate-400 bg-white"
                      />
                    </div>

                    {borrowerSearch && !selectedBorrower && (
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {filteredUsers.map((user) => (
                          <div
                            key={user.id}
                            className="p-4 border border-slate-200 rounded-lg cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-all duration-200 bg-white shadow-sm"
                            onClick={() => {
                              setSelectedBorrower(user);
                              setBorrowerSearch(
                                `${user.firstName} ${user.lastName}`
                              );
                            }}
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="font-medium">
                                  {user.firstName} {user.middleInitial}{" "}
                                  {user.lastName}
                                </div>
                                <div className="text-sm text-slate-600">
                                  {user.id} - {user.role}
                                </div>
                              </div>
                              <Badge
                                variant={
                                  user.status === "ACTIVE"
                                    ? "default"
                                    : "secondary"
                                }
                                className={
                                  user.status === "ACTIVE"
                                    ? "bg-slate-100 text-slate-800"
                                    : ""
                                }
                              >
                                {user.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {selectedBorrower && (
                      <div className="space-y-3">
                        <div className="p-4 border border-slate-200 rounded-lg bg-white shadow-sm">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <div className="font-medium text-lg">
                                {selectedBorrower.firstName}{" "}
                                {selectedBorrower.middleInitial}{" "}
                                {selectedBorrower.lastName}
                              </div>
                              <div className="text-slate-600">
                                {selectedBorrower.id}
                              </div>
                              <div className="text-sm text-slate-500">
                                {selectedBorrower.email}
                              </div>
                            </div>
                            <Badge
                              variant={
                                selectedBorrower.status === "ACTIVE"
                                  ? "default"
                                  : "secondary"
                              }
                              className={
                                selectedBorrower.status === "ACTIVE"
                                  ? "bg-slate-100 text-slate-800"
                                  : ""
                              }
                            >
                              {selectedBorrower.status}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-slate-500">
                                Current Books:
                              </span>
                              <span className="ml-2 font-medium">
                                {selectedBorrower.currentBorrows || 0}/
                                {selectedBorrower.role === "STUDENT"
                                  ? 3
                                  : selectedBorrower.role === "TEACHER"
                                  ? 10
                                  : 20}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500">Role:</span>
                              <span className="ml-2 font-medium capitalize">
                                {selectedBorrower.role.toLowerCase()}
                              </span>
                            </div>
                          </div>

                          {/* Borrowing Status */}
                          <div className="mt-3 pt-3 border-t">
                            {(() => {
                              const borrowCheck = canBorrow(selectedBorrower);
                              return borrowCheck.canBorrow ? (
                                <div className="flex items-center text-green-700">
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  <span className="text-sm font-medium">
                                    Can borrow books
                                  </span>
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  <div className="flex items-center text-red-700">
                                    <XCircle className="w-4 h-4 mr-2" />
                                    <span className="text-sm font-medium">
                                      Cannot borrow books
                                    </span>
                                  </div>
                                  {borrowCheck.details &&
                                    borrowCheck.details.length > 0 && (
                                      <div className="pl-6 space-y-1">
                                        {borrowCheck.details.map(
                                          (issue, index) => (
                                            <div
                                              key={index}
                                              className="flex items-start text-sm text-red-600"
                                            >
                                              <Info className="w-3 h-3 mr-1 mt-0.5 flex-shrink-0" />
                                              <span>{issue}</span>
                                            </div>
                                          )
                                        )}
                                      </div>
                                    )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedBorrower(null);
                            setBorrowerSearch("");
                          }}
                        >
                          Clear Selection
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Process Borrowing */}
              {selectedBorrower && scannedCopy && conditionAssessment && (
                <Card className="border border-slate-200 bg-white shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-slate-900">
                      Process Borrowing
                    </CardTitle>
                    <CardDescription className="text-slate-600">
                      Review and confirm the borrowing transaction
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                        <div className="text-sm space-y-2">
                          <div>
                            <strong>Borrower:</strong>{" "}
                            {selectedBorrower.firstName}{" "}
                            {selectedBorrower.lastName}
                          </div>
                          <div>
                            <strong>Book:</strong> {scannedCopy.book.title}
                          </div>
                          <div>
                            <strong>Copy:</strong> #{scannedCopy.copyNumber}
                          </div>
                          <div>
                            <strong>Condition:</strong> {conditionAssessment}
                          </div>
                          <div>
                            <strong>Due Date:</strong>{" "}
                            {calculateDueDate(
                              selectedBorrower.role
                            ).toLocaleDateString()}
                          </div>
                          <div className="flex items-center text-slate-600">
                            <Clock className="w-4 h-4 mr-1" />
                            <span className="text-xs">
                              {selectedBorrower.role === "STUDENT"
                                ? "3 days"
                                : selectedBorrower.role === "TEACHER"
                                ? "2 weeks"
                                : "End of semester"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <Button
                        onClick={handleProcessBorrow}
                        disabled={
                          isProcessing || !canBorrow(selectedBorrower).canBorrow
                        }
                        className="w-full"
                      >
                        {isProcessing ? "Processing..." : "Process Borrowing"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Multiple Book Borrowing */}
              <Card className="border border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Multiple Book Borrowing
                  </CardTitle>
                  <CardDescription className="text-slate-600">
                    Borrow multiple books at once while respecting borrowing
                    limits
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="text-sm text-slate-600">
                      <span className="font-medium">Selected Books:</span>{" "}
                      {selectedBooks.size}
                    </div>
                    <div className="text-sm text-slate-600">
                      <span className="font-medium">In Borrow List:</span>{" "}
                      {bulkBorrowItems.length}
                    </div>
                    {selectedBorrower && (
                      <div className="text-sm text-slate-600">
                        <span className="font-medium">Current Borrows:</span>{" "}
                        {
                          safeTransactions.filter(
                            (transaction) =>
                              transaction.userId === selectedBorrower.id &&
                              !transaction.returnDate
                          ).length
                        }
                        /3
                      </div>
                    )}

                    {selectedBooks.size > 0 && selectedBorrower && (
                      <div className="pt-3 border-t">
                        <Button
                          onClick={addSelectedBooksToBorrowList}
                          className="w-full bg-blue-600 hover:bg-blue-700"
                          disabled={bulkBorrowProcessing}
                        >
                          <BookOpen className="h-4 w-4 mr-2" />
                          Add {selectedBooks.size} Selected Book
                          {selectedBooks.size > 1 ? "s" : ""} to Borrow List
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Bulk Borrow List */}
              {bulkBorrowItems.length > 0 && (
                <Card className="border border-slate-200 bg-white shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5" />
                      Borrow List ({bulkBorrowItems.length} books)
                    </CardTitle>
                    <CardDescription className="text-slate-600">
                      Books to be borrowed in this session
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {bulkBorrowItems.map((item, index) => (
                        <div
                          key={`${item.book.id}-${item.borrower.id}`}
                          className="p-4 border rounded-lg bg-slate-50"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="font-semibold text-slate-900 mb-1">
                                {item.book.title}
                              </div>
                              <div className="text-sm text-slate-600 mb-2">
                                <span className="font-medium">Author:</span>{" "}
                                {item.book.author}
                              </div>
                              <div className="text-sm text-slate-600 mb-2">
                                <span className="font-medium">Borrower:</span>{" "}
                                {item.borrower.firstName}{" "}
                                {item.borrower.lastName}
                              </div>
                              <div className="text-sm text-slate-600">
                                <span className="font-medium">Due Date:</span>{" "}
                                {new Date(
                                  item.expectedReturnDate || ""
                                ).toLocaleDateString()}
                              </div>
                            </div>
                            <Button
                              onClick={() => removeFromBulkBorrow(index)}
                              variant="outline"
                              size="sm"
                              className="ml-4"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}

                      <div className="flex gap-3 pt-4 border-t">
                        <Button
                          onClick={processBulkBorrow}
                          disabled={bulkBorrowProcessing}
                          className="flex-1 bg-green-600 hover:bg-green-700"
                        >
                          {bulkBorrowProcessing ? (
                            <>
                              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <BookOpen className="h-4 w-4 mr-2" />
                              Process Bulk Borrow ({bulkBorrowItems.length}{" "}
                              books)
                            </>
                          )}
                        </Button>

                        <Button
                          onClick={clearBulkBorrow}
                          variant="outline"
                          disabled={bulkBorrowProcessing}
                        >
                          Clear All
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="requests" className="mt-6">
          <div className="space-y-6">
            {/* Filters and Search */}
            <Card>
              <CardHeader>
                <CardTitle>Borrow Requests Management</CardTitle>
                <CardDescription>
                  Review and process borrowing requests from mobile users
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <Label htmlFor="request-search">Search Requests</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        id="request-search"
                        placeholder="Search by user name, book title, or email..."
                        value={requestSearch}
                        onChange={(e) => setRequestSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div className="sm:w-48">
                    <Label htmlFor="status-filter">Status Filter</Label>
                    <Select
                      value={requestStatusFilter}
                      onValueChange={setRequestStatusFilter}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Filter by status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Requests</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Requests List */}
            <Card>
              <CardHeader>
                <CardTitle>Borrow Requests</CardTitle>
                <CardDescription>
                  {borrowRequestsLoading
                    ? "Loading requests..."
                    : `${borrowRequests.length} request${
                        borrowRequests.length !== 1 ? "s" : ""
                      } found`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {borrowRequestsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
                    <span className="ml-2 text-gray-600">
                      Loading requests...
                    </span>
                  </div>
                ) : borrowRequests.length === 0 ? (
                  <div className="text-center py-8">
                    <BookOpen className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No Borrow Requests
                    </h3>
                    <p className="text-gray-600">
                      No borrow requests found matching your criteria.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Array.isArray(borrowRequests) &&
                      borrowRequests.map((request) => {
                        // Add null checks to prevent undefined access errors
                        if (!request) {
                          console.warn(
                            "Found null/undefined request in borrowRequests array"
                          );
                          return null;
                        }

                        const userFirstName =
                          request.userFirstName || "Unknown";
                        const userLastName = request.userLastName || "User";
                        const bookTitle = request.book?.title || "Unknown Book";
                        const bookAuthor =
                          request.book?.author || "Unknown Author";
                        const requestDate = request.requestDate
                          ? new Date(request.requestDate).toLocaleDateString()
                          : "Unknown Date";

                        return (
                          <div
                            key={request.id || Math.random().toString()}
                            className="p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-4 mb-2">
                                  <h3 className="font-medium text-gray-900">
                                    {userFirstName} {userLastName}
                                  </h3>
                                  <Badge
                                    variant={
                                      request.status === "PENDING"
                                        ? "secondary"
                                        : request.status === "APPROVED"
                                        ? "default"
                                        : request.status === "REJECTED"
                                        ? "destructive"
                                        : "outline"
                                    }
                                  >
                                    {request.status || "UNKNOWN"}
                                  </Badge>
                                </div>
                                <p className="text-sm text-gray-600 mb-1">
                                  <strong>Book:</strong> {bookTitle} by{" "}
                                  {bookAuthor}
                                </p>
                                <p className="text-sm text-gray-600 mb-1">
                                  <strong>Requested:</strong> {requestDate}
                                </p>
                                {request.requestNotes && (
                                  <p className="text-sm text-gray-600">
                                    <strong>Notes:</strong>{" "}
                                    {request.requestNotes}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedRequest(request);
                                    setShowRequestDialog(true);
                                  }}
                                >
                                  <Info className="h-4 w-4 mr-1" />
                                  View Details
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Transaction Details Dialog */}
      <Dialog
        open={showTransactionDialog}
        onOpenChange={setShowTransactionDialog}
      >
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Review the borrowing transaction details before confirming
            </DialogDescription>
          </DialogHeader>

          {transactionDetails ? (
            <div className="space-y-6">
              {/* Borrower Information */}
              <div className="p-4 bg-slate-50 rounded-lg">
                <h4 className="font-medium text-slate-900 mb-2">
                  Borrower Information
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-700">Name:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.firstName}{" "}
                      {transactionDetails.borrower.middleInitial}{" "}
                      {transactionDetails.borrower.lastName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-700">ID:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.id}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-700">Role:</span>
                    <span className="ml-2 font-medium capitalize">
                      {transactionDetails.borrower.role.toLowerCase()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-700">Email:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.email}
                    </span>
                  </div>
                </div>
              </div>

              {/* Book Information */}
              <div className="p-4 bg-slate-50 rounded-lg">
                <h4 className="font-medium text-slate-900 mb-2">
                  Book Information
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-700">Title:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.book.title}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-700">Author:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.book.author}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-700">Copy Number:</span>
                    <span className="ml-2 font-medium">
                      #{transactionDetails.bookCopy.copyNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-700">Condition:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.condition}
                    </span>
                  </div>
                </div>
              </div>

              {/* Transaction Details */}
              <div className="p-4 bg-slate-50 rounded-lg">
                <h4 className="font-medium text-slate-900 mb-2">
                  Transaction Details
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-700">Borrow Date:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrowDate.toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-700">Due Date:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.dueDate.toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-700">Duration:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.role === "STUDENT"
                        ? "3 days"
                        : transactionDetails.borrower.role === "TEACHER"
                        ? "2 weeks"
                        : "End of semester"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-700">Current Books:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.currentBorrows || 0}/
                      {transactionDetails.borrower.role === "STUDENT"
                        ? 3
                        : transactionDetails.borrower.role === "TEACHER"
                        ? 10
                        : 5}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 text-center text-slate-500">
              No transaction details available
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowTransactionDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setShowTransactionDialog(false);
                completeBorrowing();
              }}
            >
              Confirm Borrowing
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Borrow Request Details Dialog */}
      <Dialog open={showRequestDialog} onOpenChange={setShowRequestDialog}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader className="border-b pb-4">
            <DialogTitle className="text-xl font-semibold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              Borrow Request Review
            </DialogTitle>
            <DialogDescription className="text-slate-600">
              Review borrower details and book information before processing
              this request
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6 py-4">
              {/* Status Banner */}
              <div
                className={`p-4 rounded-lg border-l-4 ${
                  selectedRequest.status === "PENDING"
                    ? "bg-amber-50 border-amber-400"
                    : selectedRequest.status === "APPROVED"
                    ? "bg-green-50 border-green-400"
                    : "bg-red-50 border-red-400"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {selectedRequest.status === "PENDING" ? (
                      <Clock className="h-5 w-5 text-amber-600" />
                    ) : selectedRequest.status === "APPROVED" ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        Request Status: {selectedRequest.status}
                      </h3>
                      <p className="text-sm text-slate-600">
                        Request ID: {selectedRequest.id}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      selectedRequest.status === "PENDING"
                        ? "secondary"
                        : selectedRequest.status === "APPROVED"
                        ? "default"
                        : "destructive"
                    }
                    className="text-sm px-3 py-1"
                  >
                    {selectedRequest.status}
                  </Badge>
                </div>
              </div>

              {/* Borrower Information Card */}
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                    <User className="h-5 w-5 text-blue-600" />
                    Borrower Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm font-medium text-slate-700">
                          Full Name
                        </Label>
                        <p className="text-slate-900 font-medium">
                          {selectedRequest.userFirstName || "Unknown"}{" "}
                          {selectedRequest.userLastName || "User"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-700">
                          Email Address
                        </Label>
                        <p className="text-slate-900">
                          {selectedRequest.userEmail || "Not provided"}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm font-medium text-slate-700">
                          User Role
                        </Label>
                        <Badge variant="outline" className="ml-2">
                          {selectedRequest.userRole || "Unknown"}
                        </Badge>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-700">
                          Request Date
                        </Label>
                        <p className="text-slate-900">
                          {new Date(
                            selectedRequest.requestDate
                          ).toLocaleDateString("en-US", {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Book Information Card */}
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-green-600" />
                    Book Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <h4 className="font-semibold text-slate-900 mb-2">
                        {selectedRequest.book?.title || "Unknown Book"}
                      </h4>
                      <p className="text-slate-600 mb-3">
                        by {selectedRequest.book?.author || "Unknown Author"}
                      </p>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <Label className="text-slate-700">ISBN</Label>
                          <p className="font-medium text-slate-900">
                            {selectedRequest.book?.isbn || "Not available"}
                          </p>
                        </div>
                        <div>
                          <Label className="text-slate-700">
                            Available Copies
                          </Label>
                          <p className="font-medium text-slate-900">
                            {selectedRequest.book?.availableCopies || "Unknown"}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-700">
                        Expected Return Date
                      </Label>
                      <p className="text-slate-900 font-medium">
                        {new Date(
                          selectedRequest.expectedReturnDate
                        ).toLocaleDateString("en-US", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Request Notes */}
              {selectedRequest.requestNotes && (
                <Card className="border-slate-200 shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                      <Info className="h-5 w-5 text-blue-600" />
                      Additional Notes
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-slate-700 leading-relaxed">
                        {selectedRequest.requestNotes}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Action Buttons */}
              {selectedRequest.status === "PENDING" && (
                <Card className="border-slate-200 shadow-sm">
                  <CardContent className="pt-6">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white h-11"
                        onClick={handleApproveClick}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve Request
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 border-red-200 text-red-600 hover:bg-red-50 h-11"
                        onClick={handleRejectClick}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject Request
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          <DialogFooter className="border-t pt-4">
            <Button
              variant="outline"
              onClick={() => setShowRequestDialog(false)}
              className="px-6"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Confirmation Dialog */}
      <Dialog
        open={isConfirmApproveOpen}
        onOpenChange={setIsConfirmApproveOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Approval</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve this borrow request? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsConfirmApproveOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="bg-green-600 hover:bg-green-700"
              onClick={handleConfirmAction}
            >
              Approve Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Confirmation Dialog */}
      <Dialog open={isConfirmRejectOpen} onOpenChange={setIsConfirmRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Rejection</DialogTitle>
            <DialogDescription>
              Are you sure you want to reject this borrow request? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsConfirmRejectOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmAction}>
              Reject Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
