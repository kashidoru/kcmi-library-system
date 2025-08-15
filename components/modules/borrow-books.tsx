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

export function BorrowBooks() {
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
  const { createTransaction, loading: transactionLoading } =
    useBorrowTransactions();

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
  }, []);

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
    // Placeholder implementation: no mock randomness.
    // Real implementation should query `/api/borrow-transactions?userId=...` and `/api/fines?userId=...`.
    return {
      currentBorrows: 0,
      maxBorrows: 3,
      hasOverdue: false,
      hasFines: false,
      fineAmount: 0,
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

  // Handle QR scan for user
  const handleUserScan = (scanData: any) => {
    if (scanData.type === "LIBRARY_USER" && scanData.userId) {
      const foundUser = allUsers.find(
        (u) => u.id === scanData.userId && u.status === "ACTIVE"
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
              <CardDescription>Scan book or borrower QR codes</CardDescription>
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
                  <p className="text-sm text-gray-600 mb-2">Quick Actions:</p>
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
                        className="p-3 border rounded-lg cursor-pointer hover:border-gray-300 transition-colors"
                        onClick={() => {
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
                          setScannedBook(bookData);
                          setSelectedBookCopy(copy);
                          setConditionAssessment(copy.condition);
                          setBookSearch("");
                        }}
                      >
                        <div className="font-medium">{copy.book.title}</div>
                        <div className="text-sm text-gray-600">
                          {copy.book.author}
                        </div>
                        <div className="flex justify-between items-center mt-2">
                          <span className="text-xs text-gray-500">
                            Copy #{copy.copyNumber} • {copy.book.id}
                          </span>
                          <Badge variant="outline">{copy.condition}</Badge>
                        </div>
                      </div>
                    ))}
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
                      const borrowingStatus = getUserBorrowingStatus(user.id);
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
                          <span className="text-gray-500">Current Books:</span>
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
                          const validation = validateBorrower(selectedBorrower);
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
                      Copy #{selectedBookCopy?.copyNumber} • Previous condition:{" "}
                      {scannedBook.condition}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="condition">
                      Current Condition Assessment
                    </Label>
                    <Select
                      value={conditionAssessment}
                      onValueChange={(value) =>
                        setConditionAssessment(value as BookType["condition"])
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
                        <strong>Borrower:</strong> {selectedBorrower.firstName}{" "}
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
      </div>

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
