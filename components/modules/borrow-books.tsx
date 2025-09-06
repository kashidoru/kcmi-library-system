"use client";

import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "next/navigation";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  QrCode,
  Search,
  Camera,
  AlertCircle,
  CheckCircle,
  BookOpen,
  CameraOff,
  User,
  XCircle,
  Clock,
  RefreshCw,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { QRScanner } from "@/components/ui/qr-scanner";
import { useUsers } from "@/hooks/use-users";
import { useBookCopies } from "@/hooks/use-book-copies";
import { useBorrowTransactions } from "@/hooks/use-borrow-transactions";

interface UserType {
  id: string;
  firstName: string;
  middleInitial?: string;
  lastName: string;
  email: string;
  role: "STUDENT" | "TEACHER" | "LIBRARIAN";
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  currentBorrows: number;
  maxBorrows: number;
  hasOverdue: boolean;
  hasFines: boolean;
  fineAmount: number;
}

interface BookType {
  id: string;
  title: string;
  author: string;
  isbn: string;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  availabilityStatus:
    | "AVAILABLE"
    | "BORROWED"
    | "RESERVED"
    | "LOST"
    | "DAMAGED";
  qrCode: string;
  shelfLocation: string;
}

interface BookCopyType {
  id: string;
  copyNumber: number;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  status: "AVAILABLE" | "BORROWED" | "RESERVED" | "LOST" | "DAMAGED";
  location: string;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
    qrCode: string;
  };
}

interface BulkBorrowItem {
  book: BookType;
  bookCopy: any;
  borrower: any;
  expectedReturnDate?: string;
}

export function BorrowBooks() {
  const searchParams = useSearchParams();
  const [selectedBorrower, setSelectedBorrower] = useState<UserType | null>(
    null
  );
  const [scannedBook, setScannedBook] = useState<BookType | null>(null);
  const [selectedBookCopy, setSelectedBookCopy] = useState<BookCopyType | null>(
    null
  );
  const [conditionAssessment, setConditionAssessment] = useState<
    BookType["condition"] | ""
  >("");
  const [borrowerSearch, setBorrowerSearch] = useState("");
  const [bookSearch, setBookSearch] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showWarningDialog, setShowWarningDialog] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [canProceed, setCanProceed] = useState(false);
  const [showTransactionDialog, setShowTransactionDialog] = useState(false);
  const [transactionDetails, setTransactionDetails] = useState<any>(null);
  const [fromReservation, setFromReservation] = useState(false);
  const [reservationData, setReservationData] = useState<any>(null);

  // Bulk borrowing state
  const [bulkBorrowItems, setBulkBorrowItems] = useState<BulkBorrowItem[]>([]);
  const [bulkBorrowProcessing, setBulkBorrowProcessing] = useState(false);
  const [selectedBooks, setSelectedBooks] = useState<Set<string>>(new Set());

  // Borrow requests state
  const [borrowRequests, setBorrowRequests] = useState<any[]>([]);
  const [borrowRequestsLoading, setBorrowRequestsLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [showRequestDialog, setShowRequestDialog] = useState(false);
  const [requestStatusFilter, setRequestStatusFilter] = useState("all");
  const [requestSearch, setRequestSearch] = useState("");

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
        setBorrowRequests(data.data.requests);
      } else {
        console.error("Failed to fetch borrow requests:", data.error);
      }
    } catch (error) {
      console.error("Error fetching borrow requests:", error);
    } finally {
      setBorrowRequestsLoading(false);
    }
  };

  // Process borrow request (approve/reject)
  const processBorrowRequest = async (
    requestId: string,
    action: "APPROVE" | "REJECT",
    copyId?: string,
    rejectionReason?: string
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
          librarianId: "current_librarian", // In production, use actual librarian ID
          rejectionReason,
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

  // Use hooks for real data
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

  // Ensure transactions is always an array to prevent filter errors
  const safeTransactions = Array.isArray(transactions) ? transactions : [];

  // Handle pre-filled reservation data
  useEffect(() => {
    const storedReservationData = sessionStorage.getItem("reservationData");
    if (storedReservationData) {
      try {
        const data = JSON.parse(storedReservationData);
        setReservationData(data);
        setFromReservation(true);

        // Pre-fill borrower search
        setBorrowerSearch(data.borrowerName || "");

        // Pre-fill book search
        setBookSearch(data.bookTitle || "");

        // Clear the stored data
        sessionStorage.removeItem("reservationData");

        console.log("Pre-filled data from reservation:", data);
      } catch (error) {
        console.error("Error parsing reservation data:", error);
        sessionStorage.removeItem("reservationData");
      }
    }

    // Handle URL parameters for pre-filling from reservation
    const reservationId = searchParams.get("reservationId");
    const userId = searchParams.get("userId");
    const bookId = searchParams.get("bookId");

    if (reservationId && userId && bookId) {
      // Find and select the user once users are loaded
      const user = allUsers.find((u) => u.id === userId);
      if (user) {
        const borrowingStatus = getUserBorrowingStatus(user.id);
        const userData: UserType = { ...user, ...borrowingStatus };
        setSelectedBorrower(userData);
        setBorrowerSearch(`${user.firstName} ${user.lastName}`);
      }

      // Find the book and available copy
      const availableCopies = getAvailableCopies();
      const bookCopy = availableCopies.find((copy) => copy.book.id === bookId);
      if (bookCopy) {
        // Create a proper BookType object
        const bookData: BookType = {
          id: bookCopy.book.id,
          title: bookCopy.book.title,
          author: bookCopy.book.author,
          isbn: bookCopy.book.isbn,
          condition: bookCopy.condition || "GOOD",
          availabilityStatus: "AVAILABLE",
          qrCode: bookCopy.book.qrCode || "",
          shelfLocation: bookCopy.location || "UNKNOWN",
        };
        setScannedBook(bookData);
        setSelectedBookCopy(bookCopy);
        setBookSearch(bookCopy.book.title);
        setConditionAssessment("GOOD"); // Default condition
      }

      setFromReservation(true);

      // Show a toast notification
      toast({
        title: "Reservation Data Loaded",
        description:
          "Book and user information has been pre-filled from the reservation.",
      });
    }
  }, [searchParams, allUsers, getAvailableCopies]);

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

  // Get user's current borrowing status
  const getUserBorrowingStatus = (
    userId: string
  ): {
    currentBorrows: number;
    maxBorrows: number;
    hasOverdue: boolean;
    hasFines: boolean;
    fineAmount: number;
  } => {
    // Get current borrows from transactions
    const currentBorrows = safeTransactions.filter(
      (transaction) => transaction.userId === userId && !transaction.returnDate
    ).length;

    // Check for overdue books
    const overdueBooks = safeTransactions.filter(
      (transaction) =>
        transaction.userId === userId &&
        !transaction.returnDate &&
        new Date(transaction.dueDate) < new Date()
    );

    const hasOverdue = overdueBooks.length > 0;

    // Calculate total fines (simplified - in real app this would come from fines API)
    const fineAmount = overdueBooks.reduce((total, book) => {
      const dueDate = new Date(book.dueDate);
      const today = new Date();
      const daysOverdue = Math.max(
        0,
        Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))
      );

      let fine = 0;
      if (daysOverdue > 0) {
        if (daysOverdue === 1) {
          fine = 2; // Day 1: ₱2
        } else if (daysOverdue <= 25) {
          fine = 2 + (daysOverdue - 1); // ₱2 for first day + ₱1 for each additional day
        } else {
          const baseAmount = 25;
          const doubledAmount = baseAmount * 2;
          const additionalDays = daysOverdue - 25;
          const additionalAmount = additionalDays * 25;
          fine = doubledAmount + additionalAmount;
        }
      }
      return total + fine;
    }, 0);

    return {
      currentBorrows,
      maxBorrows: 3,
      hasOverdue,
      hasFines: fineAmount > 0,
      fineAmount,
    };
  };

  // Validate borrower for borrowing
  const validateBorrower = (
    user: UserType
  ): { canBorrow: boolean; warnings: string[]; errors: string[] } => {
    const warnings: string[] = [];
    const errors: string[] = [];

    // Check for overdue books
    if (user.hasOverdue) {
      errors.push("User has overdue books that must be returned first");
    }

    // Check for unpaid fines
    if (user.hasFines && user.fineAmount > 0) {
      errors.push(`User has unpaid fines: ₱${user.fineAmount.toFixed(2)}`);
    }

    // Check borrowing limit
    if (user.currentBorrows >= user.maxBorrows) {
      errors.push(
        `User has reached maximum borrowing limit (${user.currentBorrows}/${user.maxBorrows})`
      );
    }

    // Account status check
    if (user.status !== "ACTIVE") {
      errors.push("User account is not active");
    }

    // Warnings for near-limit users
    if (user.currentBorrows === user.maxBorrows - 1) {
      warnings.push("User will reach borrowing limit after this transaction");
    }

    return {
      canBorrow: errors.length === 0,
      warnings,
      errors,
    };
  };

  // Process borrowing transaction
  const processBorrowing = async () => {
    if (!selectedBorrower || !selectedBookCopy || !conditionAssessment) {
      toast({
        title: "Error",
        description: "Missing required information for borrowing transaction.",
        variant: "destructive",
      });
      return;
    }

    const validation = validateBorrower(selectedBorrower);

    if (!validation.canBorrow) {
      setWarningMessage(validation.errors.join("\n"));
      setCanProceed(false);
      setShowWarningDialog(true);
      return;
    }

    if (validation.warnings.length > 0) {
      setWarningMessage(validation.warnings.join("\n"));
      setCanProceed(true);
      setShowWarningDialog(true);
      return;
    }

    // Show transaction details first
    const dueDate = calculateDueDate(selectedBorrower.role);
    const details = {
      borrower: selectedBorrower,
      book: scannedBook,
      bookCopy: selectedBookCopy,
      condition: conditionAssessment,
      dueDate: dueDate,
      borrowDate: new Date(),
    };
    setTransactionDetails(details);
    setShowTransactionDialog(true);
  };

  // Handle single book borrowing
  const handleBorrow = async () => {
    if (!selectedBorrower || !selectedBookCopy || !conditionAssessment) {
      toast({
        title: "Error",
        description: "Missing required information for borrowing transaction.",
        variant: "destructive",
      });
      return;
    }

    // Check borrowing limit
    const currentBorrows = safeTransactions.filter(
      (transaction) =>
        transaction.userId === selectedBorrower.id && !transaction.returnDate
    ).length;

    if (currentBorrows >= 3) {
      toast({
        title: "Borrowing Limit Reached",
        description: `${selectedBorrower.firstName} ${selectedBorrower.lastName} has already borrowed 3 books and cannot borrow more.`,
        variant: "destructive",
      });
      return;
    }

    // Show borrowing limit info
    const remainingSlots = 3 - currentBorrows;
    if (remainingSlots === 1) {
      toast({
        title: "Last Book Slot",
        description: `${selectedBorrower.firstName} ${selectedBorrower.lastName} currently has ${currentBorrows} borrowed book(s). This will be their last available slot.`,
      });
    } else if (remainingSlots === 2) {
      toast({
        title: "Book Slots Available",
        description: `${selectedBorrower.firstName} ${selectedBorrower.lastName} currently has ${currentBorrows} borrowed book(s). They can borrow ${remainingSlots} more book(s).`,
      });
    }

    // Process the borrowing
    await processBorrowing();
  };

  const completeBorrowing = async () => {
    if (!selectedBorrower || !selectedBookCopy || !conditionAssessment) return;

    setIsProcessing(true);

    try {
      // Create transaction using the real API
      await createTransaction({
        userId: selectedBorrower.id,
        bookCopyId: selectedBookCopy.id,
        initialCondition: conditionAssessment,
      });

      // Update copy status
      await updateCopyStatus(selectedBookCopy.id, "BORROWED");

      // If this flow came from a reservation, mark it fulfilled
      if (reservationData?.reservationId) {
        try {
          await fetch(
            `/api/book-reservations/${reservationData.reservationId}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                status: "FULFILLED",
                notes: "Processed via borrow module",
                librarianId: "current_librarian",
              }),
            }
          );
        } catch {}
      }

      setIsProcessing(false);
      setSelectedBorrower(null);
      setScannedBook(null);
      setSelectedBookCopy(null);
      setConditionAssessment("");
      setBorrowerSearch("");
      setBookSearch("");

      const dueDate = calculateDueDate(selectedBorrower.role);
      toast({
        title: "Borrowing Successful",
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

  // Handle QR scan for book
  const handleBookScan = (scanData: any) => {
    if (scanData.type === "LIBRARY_BOOK_COPY" && scanData.bookCopyId) {
      const foundCopy = allCopies.find(
        (copy) => copy.id === scanData.bookCopyId && copy.status === "AVAILABLE"
      );

      if (foundCopy) {
        const bookData: BookType = {
          id: foundCopy.book.id,
          title: foundCopy.book.title,
          author: foundCopy.book.author,
          isbn: foundCopy.book.isbn,
          condition: foundCopy.condition,
          availabilityStatus: "AVAILABLE",
          qrCode: foundCopy.book.qrCode,
          shelfLocation: foundCopy.location,
        };

        setScannedBook(bookData);
        setSelectedBookCopy(foundCopy);
        setConditionAssessment(foundCopy.condition);

        toast({
          title: "Book Scanned Successfully",
          description: `Found: ${foundCopy.book.title} (Copy #${foundCopy.copyNumber})`,
        });
      } else {
        toast({
          title: "Book Copy Not Available",
          description: "This book copy is not available for borrowing.",
          variant: "destructive",
        });
      }
    }
  };

  // Add book to bulk borrow list
  const addToBulkBorrow = () => {
    if (!scannedBook || !selectedBookCopy || !selectedBorrower) {
      toast({
        title: "Missing Information",
        description:
          "Please select both a book and a borrower before adding to bulk borrow.",
        variant: "destructive",
      });
      return;
    }

    // Check current borrowing status
    const currentBorrows = safeTransactions.filter(
      (transaction) =>
        transaction.userId === selectedBorrower.id && !transaction.returnDate
    ).length;

    if (currentBorrows >= 3) {
      toast({
        title: "Borrowing Limit Reached",
        description: `${selectedBorrower.firstName} ${selectedBorrower.lastName} has already borrowed 3 books and cannot borrow more.`,
        variant: "destructive",
      });
      return;
    }

    const remainingSlots = 3 - currentBorrows;
    if (bulkBorrowItems.length >= remainingSlots) {
      toast({
        title: "Borrowing Limit Exceeded",
        description: `${selectedBorrower.firstName} ${selectedBorrower.lastName} can only borrow ${remainingSlots} more book(s). Current bulk list: ${bulkBorrowItems.length} book(s).`,
        variant: "destructive",
      });
      return;
    }

    // Check if book is already in the list
    const isAlreadyAdded = bulkBorrowItems.some(
      (item) =>
        item.book.id === scannedBook.id &&
        item.borrower.id === selectedBorrower.id
    );

    if (isAlreadyAdded) {
      toast({
        title: "Book Already Added",
        description:
          "This book is already in the bulk borrow list for this borrower.",
        variant: "destructive",
      });
      return;
    }

    const newItem: BulkBorrowItem = {
      book: scannedBook,
      bookCopy: selectedBookCopy,
      borrower: selectedBorrower,
      expectedReturnDate: new Date(
        Date.now() + 14 * 24 * 60 * 60 * 1000
      ).toISOString(),
    };

    setBulkBorrowItems([...bulkBorrowItems, newItem]);

    // Show success message with borrowing status
    const newTotal = bulkBorrowItems.length + 1;
    const newRemaining = remainingSlots - newTotal;

    let statusMessage = `${scannedBook.title} added to bulk borrow list for ${selectedBorrower.firstName} ${selectedBorrower.lastName}`;

    if (newRemaining === 0) {
      statusMessage += `. This completes their borrowing limit (3/3 books).`;
    } else if (newRemaining === 1) {
      statusMessage += `. They can borrow ${newRemaining} more book.`;
    } else {
      statusMessage += `. They can borrow ${newRemaining} more books.`;
    }

    toast({
      title: "Book Added to Bulk Borrow",
      description: statusMessage,
    });

    // Clear the current selection
    setScannedBook(null);
    setSelectedBookCopy(null);
    setConditionAssessment("");
  };

  // Toggle book selection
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
    const newItems: BulkBorrowItem[] = [];
    selectedBooks.forEach((bookCopyId) => {
      console.log("Processing book copy ID:", bookCopyId);
      const copy = allCopies.find((c) => c.id === bookCopyId);
      console.log("Found copy:", copy);

      if (copy && copy.status === "AVAILABLE") {
        const bookData: BookType = {
          id: copy.book.id,
          title: copy.book.title,
          author: copy.book.author,
          isbn: copy.book.isbn,
          condition: copy.condition,
          availabilityStatus: "AVAILABLE",
          qrCode: copy.book.qrCode,
          shelfLocation: copy.location,
        };

        const newItem: BulkBorrowItem = {
          book: bookData,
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

  // Handle QR scan for user
  const handleUserScan = (scanData: any) => {
    if (
      scanData.type === "LIBRARY_USER" &&
      (scanData.userId || scanData.studentId)
    ) {
      const scannedId = scanData.userId || scanData.studentId;
      const foundUser = allUsers.find(
        (u) => u.id === scannedId && u.status === "ACTIVE"
      );

      if (foundUser) {
        const borrowingStatus = getUserBorrowingStatus(foundUser.id);
        const userData: UserType = {
          ...foundUser,
          ...borrowingStatus,
        };

        setSelectedBorrower(userData);
        setBorrowerSearch(`${foundUser.firstName} ${foundUser.lastName}`);

        toast({
          title: "User Scanned",
          description: `Scanned: ${foundUser.firstName} ${foundUser.lastName}`,
        });
      } else {
        toast({
          title: "User Not Found",
          description: "User not found or account not active.",
          variant: "destructive",
        });
      }
    }
  };

  // Filter users for search
  const filteredUsers = allUsers.filter(
    (user) =>
      user.status === "ACTIVE" &&
      (borrowerSearch === "" ||
        `${user.firstName} ${user.lastName}`
          .toLowerCase()
          .includes(borrowerSearch.toLowerCase()) ||
        user.id.toLowerCase().includes(borrowerSearch.toLowerCase()))
  );

  // Filter available book copies for search
  const filteredBookCopies = allCopies.filter(
    (copy) =>
      copy.status === "AVAILABLE" &&
      (bookSearch === "" ||
        copy.book.title.toLowerCase().includes(bookSearch.toLowerCase()) ||
        copy.book.author.toLowerCase().includes(bookSearch.toLowerCase()) ||
        copy.book.id.toLowerCase().includes(bookSearch.toLowerCase()))
  );

  // Remove book from bulk borrow list
  const removeFromBulkBorrow = (index: number) => {
    const removedItem = bulkBorrowItems[index];
    setBulkBorrowItems(bulkBorrowItems.filter((_, i) => i !== index));
    toast({
      title: "Book Removed",
      description: `${removedItem.book.title} removed from bulk borrow list`,
    });
  };

  // Process bulk borrow
  const processBulkBorrow = async () => {
    if (bulkBorrowItems.length === 0) {
      toast({
        title: "No Books to Borrow",
        description: "Please add books to the bulk borrow list first.",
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
      title: "Bulk Borrow Cleared",
      description: "All books have been removed from the bulk borrow list",
    });
  };

  if (usersLoading || copiesLoading) {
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

  if (usersError || copiesError) {
    return (
      <div className="p-6">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Error Loading Data
          </h3>
          <p className="text-gray-600">
            {usersError ||
              copiesError ||
              "An error occurred while loading data"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Book Borrowing Management
        </h1>
        <p className="text-gray-600">
          Process book borrowing transactions via QR scanning or manual search
        </p>
      </div>

      {/* Reservation Success Banner */}
      {fromReservation && reservationData && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <div>
              <h3 className="font-medium text-green-900">
                Reservation Fulfillment
              </h3>
              <p className="text-sm text-green-700">
                Form pre-filled from reservation:{" "}
                <strong>{reservationData.borrowerName}</strong> →{" "}
                <strong>{reservationData.bookTitle}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Debug: Tabs should be visible here */}
      <div className="mb-4 p-2 bg-yellow-100 border border-yellow-300 rounded">
        <p className="text-sm text-yellow-800">Debug: Tabs should appear below this message</p>
      </div>
      
      <Tabs defaultValue="borrow" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4 bg-blue-100">
          <TabsTrigger value="borrow" className="bg-white">Borrow Books</TabsTrigger>
          <TabsTrigger value="requests" className="bg-white">Borrow Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="borrow" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Side - QR Scanner and Book Selection */}
            <div className="space-y-6">
              {/* QR Scanner */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Camera className="w-5 h-5 mr-2" />
                    QR Code Scanner
                  </CardTitle>
                  <CardDescription>
                    Scan book or borrower QR codes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <QRScanner
                      onScan={(scanData: any) => {
                        console.log("QR Scan Data:", scanData);
                        if (scanData.type === "LIBRARY_BOOK_COPY") {
                          handleBookScan(scanData);
                        } else if (scanData.type === "LIBRARY_USER") {
                          handleUserScan(scanData);
                        }
                      }}
                      onError={(error) => {
                        toast({
                          title: "QR Scan Error",
                          description: error,
                          variant: "destructive",
                        });
                      }}
                      isActive={true}
                      className="w-full"
                    />

                    <div className="border-t pt-4">
                      <p className="text-sm text-gray-600 mb-2">
                        Quick Actions:
                      </p>
                      <div className="space-y-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full"
                          onClick={() => {
                            setScannedBook(null);
                            setSelectedBookCopy(null);
                            setConditionAssessment("");
                            setBookSearch("");
                            setSelectedBorrower(null);
                            setBorrowerSearch("");
                          }}
                        >
                          Clear All Selections
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Manual Book Search */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    Manual Book Search
                    {fromReservation && (
                      <Badge
                        variant="secondary"
                        className="ml-2 bg-green-100 text-green-800"
                      >
                        Pre-filled
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    {fromReservation
                      ? `Pre-filled from reservation: ${reservationData?.borrowerName}`
                      : "Search for books if QR scanning is not available"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Search books by title, author, or book ID..."
                        value={bookSearch}
                        onChange={(e) => setBookSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>

                    {bookSearch && (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {filteredBookCopies.map((copy) => (
                          <div
                            key={copy.id}
                            className={`p-3 border rounded-lg cursor-pointer hover:border-gray-300 transition-colors ${
                              selectedBooks.has(copy.id)
                                ? "border-blue-500 bg-blue-50"
                                : ""
                            }`}
                            onClick={() => toggleBookSelection(copy.id)}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                  selectedBooks.has(copy.id)
                                    ? "border-blue-500 bg-blue-500 text-white"
                                    : "border-gray-300"
                                }`}
                              >
                                {selectedBooks.has(copy.id) && (
                                  <div className="w-2 h-2 bg-white rounded-full"></div>
                                )}
                              </div>
                              <div className="flex-1">
                                <div className="font-medium">
                                  {copy.book.title}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {copy.book.author}
                                </div>
                                <div className="flex justify-between items-center mt-2">
                                  <span className="text-xs text-gray-500">
                                    Copy #{copy.copyNumber} • {copy.book.id}
                                  </span>
                                  <Badge variant="outline">
                                    {copy.condition}
                                  </Badge>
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
            </div>

            {/* Right Side - Borrower Selection and Transaction Details */}
            <div className="space-y-6">
              {/* Borrower Selection */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center">
                      <User className="w-5 h-5 mr-2" />
                      Borrower Information
                      {fromReservation && (
                        <Badge
                          variant="secondary"
                          className="ml-2 bg-green-100 text-green-800"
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
                  <CardDescription>
                    {fromReservation
                      ? `Pre-filled from reservation: ${reservationData?.bookTitle}`
                      : "Scan or search for the borrower"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Search by name or ID..."
                        value={borrowerSearch}
                        onChange={(e) => setBorrowerSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>

                    {borrowerSearch && !selectedBorrower && (
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {filteredUsers.map((user) => {
                          const borrowingStatus = getUserBorrowingStatus(
                            user.id
                          );
                          return (
                            <div
                              key={user.id}
                              className="p-3 border rounded-lg cursor-pointer hover:border-gray-300 transition-colors"
                              onClick={() => {
                                const userData: UserType = {
                                  ...user,
                                  ...borrowingStatus,
                                };
                                setSelectedBorrower(userData);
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
                                  <div className="text-sm text-gray-600">
                                    {user.id} - {user.role}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    Books: {borrowingStatus.currentBorrows}/
                                    {borrowingStatus.maxBorrows}
                                  </div>
                                </div>
                                <Badge
                                  variant={
                                    user.status === "ACTIVE"
                                      ? "default"
                                      : "secondary"
                                  }
                                >
                                  {user.status}
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {selectedBorrower && (
                      <div className="space-y-3">
                        <div className="p-4 border rounded-lg">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <div className="font-medium text-lg">
                                {selectedBorrower.firstName}{" "}
                                {selectedBorrower.middleInitial}{" "}
                                {selectedBorrower.lastName}
                              </div>
                              <div className="text-gray-600">
                                {selectedBorrower.id}
                              </div>
                              <div className="text-sm text-gray-500">
                                {selectedBorrower.email}
                              </div>
                            </div>
                            <Badge
                              variant={
                                selectedBorrower.status === "ACTIVE"
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {selectedBorrower.status}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-500">
                                Current Books:
                              </span>
                              <span className="ml-2 font-medium">
                                {selectedBorrower.currentBorrows}/
                                {selectedBorrower.maxBorrows}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500">Role:</span>
                              <span className="ml-2 font-medium capitalize">
                                {selectedBorrower.role}
                              </span>
                            </div>
                          </div>

                          {/* Borrowing Status Validation */}
                          <div className="mt-3 pt-3 border-t">
                            {(() => {
                              const validation =
                                validateBorrower(selectedBorrower);
                              return validation.canBorrow ? (
                                <div className="flex items-center text-green-700">
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  <span className="text-sm font-medium">
                                    Can borrow books
                                  </span>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  {validation.errors.map((error, index) => (
                                    <div
                                      key={index}
                                      className="flex items-center text-red-700"
                                    >
                                      <AlertCircle className="w-4 h-4 mr-2" />
                                      <span className="text-sm font-medium">
                                        {error}
                                      </span>
                                    </div>
                                  ))}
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

              {/* Book Condition Assessment */}
              {scannedBook && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      Book Condition Assessment
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setScannedBook(null);
                          setSelectedBookCopy(null);
                          setConditionAssessment("");
                        }}
                      >
                        Clear Book
                      </Button>
                    </CardTitle>
                    <CardDescription>
                      Record the current condition of the book before borrowing
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="font-medium">{scannedBook.title}</div>
                        <div className="text-sm text-gray-600">
                          {scannedBook.author}
                        </div>
                        <div className="text-sm text-gray-600">
                          Copy #{selectedBookCopy?.copyNumber} • Previous
                          condition: {scannedBook.condition}
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="condition">
                          Current Condition Assessment
                        </Label>
                        <Select
                          value={conditionAssessment}
                          onValueChange={(value) =>
                            setConditionAssessment(
                              value as BookType["condition"]
                            )
                          }
                        >
                          <SelectTrigger>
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

                      {conditionAssessment &&
                        conditionAssessment !== scannedBook.condition && (
                          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <div className="flex items-center text-yellow-800">
                              <AlertCircle className="w-4 h-4 mr-2" />
                              <span className="text-sm font-medium">
                                Condition Changed
                              </span>
                            </div>
                            <div className="text-sm text-yellow-700 mt-1">
                              Condition changed from {scannedBook.condition} to{" "}
                              {conditionAssessment}
                            </div>
                          </div>
                        )}

                      {/* Action Buttons */}
                      <div className="flex gap-3 pt-4 border-t">
                        <Button
                          onClick={handleBorrow}
                          disabled={isProcessing || !conditionAssessment}
                          className="flex-1 bg-blue-600 hover:bg-blue-700"
                        >
                          {isProcessing ? (
                            <>
                              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <BookOpen className="h-4 w-4 mr-2" />
                              Borrow Book
                            </>
                          )}
                        </Button>

                        <Button
                          onClick={addToBulkBorrow}
                          disabled={!conditionAssessment || !selectedBorrower}
                          variant="outline"
                          className="flex-1"
                        >
                          <BookOpen className="h-4 w-4 mr-2" />
                          Add to Borrow List
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Process Borrowing */}
              {selectedBorrower && scannedBook && conditionAssessment && (
                <Card>
                  <CardHeader>
                    <CardTitle>Process Borrowing Transaction</CardTitle>
                    <CardDescription>
                      Review and confirm the borrowing transaction
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <div className="text-sm space-y-2">
                          <div>
                            <strong>Borrower:</strong>{" "}
                            {selectedBorrower.firstName}{" "}
                            {selectedBorrower.lastName}
                          </div>
                          <div>
                            <strong>Book:</strong> {scannedBook.title} (Copy #
                            {selectedBookCopy?.copyNumber})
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
                          <div className="flex items-center text-gray-600">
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
                        onClick={processBorrowing}
                        disabled={isProcessing}
                        className="w-full"
                      >
                        {isProcessing ? "Processing..." : "Process Borrowing"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Multiple Book Borrowing */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Multiple Book Borrowing
                  </CardTitle>
                  <CardDescription>
                    Borrow multiple books at once while respecting borrowing
                    limits
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Selected Books:</span>{" "}
                      {selectedBooks.size}
                    </div>
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">In Borrow List:</span>{" "}
                      {bulkBorrowItems.length}
                    </div>
                    {selectedBorrower && (
                      <div className="text-sm text-gray-600">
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
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5" />
                      Borrow List ({bulkBorrowItems.length} books)
                    </CardTitle>
                    <CardDescription>
                      Books to be borrowed in this session
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {bulkBorrowItems.map((item, index) => (
                        <div
                          key={`${item.book.id}-${item.borrower.id}`}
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
                                {item.borrower.firstName}{" "}
                                {item.borrower.lastName}
                              </div>
                              <div className="text-sm text-gray-600">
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

              {/* Selected Book Information */}
              {selectedBookCopy && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      Selected Book Information
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setScannedBook(null);
                          setSelectedBookCopy(null);
                          setConditionAssessment("");
                        }}
                      >
                        Clear Book
                      </Button>
                    </CardTitle>
                    <CardDescription>
                      Details of the book copy selected for borrowing
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="font-medium">{scannedBook?.title}</div>
                        <div className="text-sm text-gray-600">
                          {scannedBook?.author}
                        </div>
                        <div className="text-sm text-gray-600">
                          Copy #{selectedBookCopy?.copyNumber} • Condition:{" "}
                          {conditionAssessment}
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="condition">
                          Current Condition Assessment
                        </Label>
                        <Select
                          value={conditionAssessment}
                          onValueChange={(value) =>
                            setConditionAssessment(
                              value as BookType["condition"]
                            )
                          }
                        >
                          <SelectTrigger>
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

                      {conditionAssessment &&
                        conditionAssessment !== scannedBook?.condition && (
                          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <div className="flex items-center text-yellow-800">
                              <AlertCircle className="w-4 h-4 mr-2" />
                              <span className="text-sm font-medium">
                                Condition Changed
                              </span>
                            </div>
                            <div className="text-sm text-yellow-700 mt-1">
                              Condition changed from {scannedBook?.condition} to{" "}
                              {conditionAssessment}
                            </div>
                          </div>
                        )}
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
                  {borrowRequests.length} request(s) found
                </CardDescription>
              </CardHeader>
              <CardContent>
                {borrowRequestsLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                  </div>
                ) : borrowRequests.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>No borrow requests found</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {borrowRequests.map((request) => (
                      <div
                        key={request.id}
                        className="p-4 border rounded-lg hover:border-gray-300 transition-colors cursor-pointer"
                        onClick={() => {
                          setSelectedRequest(request);
                          setShowRequestDialog(true);
                        }}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-medium text-lg">
                                {request.bookTitle}
                              </h3>
                              <Badge
                                variant={
                                  request.status === "PENDING"
                                    ? "default"
                                    : request.status === "APPROVED"
                                    ? "default"
                                    : request.status === "REJECTED"
                                    ? "destructive"
                                    : "secondary"
                                }
                              >
                                {request.status}
                              </Badge>
                            </div>
                            <div className="text-sm text-gray-600 space-y-1">
                              <div>
                                <strong>User:</strong> {request.userFirstName}{" "}
                                {request.userLastName} ({request.userEmail})
                              </div>
                              <div>
                                <strong>Requested:</strong>{" "}
                                {new Date(
                                  request.requestDate
                                ).toLocaleDateString()}
                              </div>
                              <div>
                                <strong>Expected Return:</strong>{" "}
                                {new Date(
                                  request.expectedReturnDate
                                ).toLocaleDateString()}
                              </div>
                              {request.requestNotes && (
                                <div>
                                  <strong>Notes:</strong> {request.requestNotes}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-right text-sm text-gray-500">
                            <div>{request.daysSinceRequest} days ago</div>
                            {request.processedByName && (
                              <div>Processed by {request.processedByName}</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Borrow Request Details Dialog */}
      <Dialog open={showRequestDialog} onOpenChange={setShowRequestDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Borrow Request Details</DialogTitle>
            <DialogDescription>
              Review and process this borrowing request
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6">
              {/* Book Information */}
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">
                  Book Information
                </h4>
                <div className="space-y-1 text-sm">
                  <div>
                    <strong>Title:</strong> {selectedRequest.bookTitle}
                  </div>
                  <div>
                    <strong>Author:</strong> {selectedRequest.bookAuthor}
                  </div>
                  <div>
                    <strong>ISBN:</strong> {selectedRequest.bookIsbn}
                  </div>
                </div>
              </div>

              {/* User Information */}
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-medium text-green-900 mb-2">
                  User Information
                </h4>
                <div className="space-y-1 text-sm">
                  <div>
                    <strong>Name:</strong> {selectedRequest.userFirstName}{" "}
                    {selectedRequest.userLastName}
                  </div>
                  <div>
                    <strong>Email:</strong> {selectedRequest.userEmail}
                  </div>
                  <div>
                    <strong>Role:</strong> {selectedRequest.userRole}
                  </div>
                </div>
              </div>

              {/* Request Details */}
              <div className="p-4 bg-purple-50 rounded-lg">
                <h4 className="font-medium text-purple-900 mb-2">
                  Request Details
                </h4>
                <div className="space-y-1 text-sm">
                  <div>
                    <strong>Request Date:</strong>{" "}
                    {new Date(selectedRequest.requestDate).toLocaleString()}
                  </div>
                  <div>
                    <strong>Expected Return:</strong>{" "}
                    {new Date(
                      selectedRequest.expectedReturnDate
                    ).toLocaleDateString()}
                  </div>
                  <div>
                    <strong>Status:</strong> {selectedRequest.status}
                  </div>
                  {selectedRequest.initialCondition && (
                    <div>
                      <strong>Initial Condition:</strong>{" "}
                      {selectedRequest.initialCondition}
                    </div>
                  )}
                  {selectedRequest.requestNotes && (
                    <div>
                      <strong>Notes:</strong> {selectedRequest.requestNotes}
                    </div>
                  )}
                </div>
              </div>

              {/* Available Copies */}
              {selectedRequest.status === "PENDING" &&
                selectedRequest.availableCopies &&
                selectedRequest.availableCopies.length > 0 && (
                  <div className="p-4 bg-yellow-50 rounded-lg">
                    <h4 className="font-medium text-yellow-900 mb-2">
                      Available Copies
                    </h4>
                    <div className="space-y-2">
                      {selectedRequest.availableCopies.map((copy: any) => (
                        <div
                          key={copy.id}
                          className="flex items-center justify-between p-2 bg-white rounded border"
                        >
                          <div>
                            <div className="font-medium">
                              Copy #{copy.copyNumber}
                            </div>
                            <div className="text-sm text-gray-600">
                              Condition: {copy.condition}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            onClick={() =>
                              processBorrowRequest(
                                selectedRequest.id,
                                "APPROVE",
                                copy.id
                              )
                            }
                          >
                            Approve with this copy
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowRequestDialog(false)}
            >
              Close
            </Button>
            {selectedRequest && selectedRequest.status === "PENDING" && (
              <Button
                variant="destructive"
                onClick={() => {
                  const reason = prompt("Rejection reason (optional):");
                  processBorrowRequest(
                    selectedRequest.id,
                    "REJECT",
                    undefined,
                    reason || "Request rejected by librarian"
                  );
                }}
              >
                Reject Request
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Warning/Error Dialog */}
      <AlertDialog open={showWarningDialog} onOpenChange={setShowWarningDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {canProceed ? "Warning" : "Cannot Process Borrowing"}
            </AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-line">
              {warningMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {canProceed && (
              <AlertDialogAction
                onClick={() => {
                  setShowWarningDialog(false);
                  completeBorrowing();
                }}
              >
                Proceed Anyway
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Transaction Details Dialog */}
      <Dialog
        open={showTransactionDialog}
        onOpenChange={setShowTransactionDialog}
      >
        <DialogContent className="sm:max-w-[600px] z-[9999]">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Review the borrowing transaction details before confirming
            </DialogDescription>
          </DialogHeader>

          {transactionDetails ? (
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
                    <span className="ml-2 font-medium capitalize">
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
                    <span className="text-green-700">Condition:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.condition}
                    </span>
                  </div>
                </div>
              </div>

              {/* Transaction Details */}
              <div className="p-4 bg-purple-50 rounded-lg">
                <h4 className="font-medium text-purple-900 mb-2">
                  Transaction Details
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-purple-700">Borrow Date:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrowDate.toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-purple-700">Due Date:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.dueDate.toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-purple-700">Duration:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.role === "STUDENT"
                        ? "3 days"
                        : transactionDetails.borrower.role === "TEACHER"
                        ? "2 weeks"
                        : "End of semester"}
                    </span>
                  </div>
                  <div>
                    <span className="text-purple-700">Current Books:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.currentBorrows}/
                      {transactionDetails.borrower.maxBorrows}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 text-center text-gray-500">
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
    </div>
  );
}
