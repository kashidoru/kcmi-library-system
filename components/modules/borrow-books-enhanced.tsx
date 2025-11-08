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
  Plus,
  Eye,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { useUsers } from "@/hooks/use-users";
import { useBookCopies } from "@/hooks/use-book-copies";
import { useBorrowTransactions } from "@/hooks/use-borrow-transactions";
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

interface BorrowItem {
  bookCopy: BookCopy;
  condition: BookCopy["condition"];
  notes?: string;
}

export function BorrowBooksEnhanced() {
  const [selectedBorrower, setSelectedBorrower] = useState<UserType | null>(
    null
  );
  const [borrowerSearch, setBorrowerSearch] = useState("");
  const [bookSearch, setBookSearch] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showTransactionDialog, setShowTransactionDialog] = useState(false);
  const [transactionDetails, setTransactionDetails] = useState<any>(null);
  const [fromReservation, setFromReservation] = useState(false);
  const [reservationData, setReservationData] = useState<any>(null);

  // Borrow list state
  const [borrowItems, setBorrowItems] = useState<BorrowItem[]>([]);
  const [selectedBooks, setSelectedBooks] = useState<Set<string>>(new Set());
  const [showConditionDialog, setShowConditionDialog] = useState(false);
  const [currentBookForCondition, setCurrentBookForCondition] =
    useState<BookCopy | null>(null);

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

  // Ensure transactions is always an array
  const safeTransactions = Array.isArray(transactions) ? transactions : [];

  // Filter available book copies for search
  const filteredBooks = allCopies.filter(
    (copy) =>
      copy.status === "AVAILABLE" &&
      (bookSearch === "" ||
        copy.book.title.toLowerCase().includes(bookSearch.toLowerCase()) ||
        copy.book.author.toLowerCase().includes(bookSearch.toLowerCase()) ||
        copy.book.id.toLowerCase().includes(bookSearch.toLowerCase()))
  );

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

  // Calculate due date based on user role
  const calculateDueDate = (userRole: string): Date => {
    const now = new Date();
    let dueDays = 14; // Default

    switch (userRole) {
      case "STUDENT":
        dueDays = 3;
        break;
      case "TEACHER":
        dueDays = 14;
        break;
      case "LIBRARIAN":
        dueDays = 90;
        break;
      default:
        dueDays = 14;
    }

    const dueDate = new Date(now);
    dueDate.setDate(now.getDate() + dueDays);
    return dueDate;
  };

  // Get user's current borrowing status
  const getUserBorrowingStatus = (userId: string) => {
    const currentBorrows = safeTransactions.filter(
      (transaction) => transaction.userId === userId && !transaction.returnDate
    ).length;

    const overdueBooks = safeTransactions.filter(
      (transaction) =>
        transaction.userId === userId &&
        !transaction.returnDate &&
        new Date(transaction.dueDate) < new Date()
    );

    const hasOverdue = overdueBooks.length > 0;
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
          fine = 2;
        } else if (daysOverdue <= 25) {
          fine = 2 + (daysOverdue - 1);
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

  // Load reservation data from sessionStorage on mount
  useEffect(() => {
    // Wrap async operations in an async function since useEffect cannot be async
    const loadReservationData = async () => {
      if (typeof window !== 'undefined') {
        const storedReservationData = sessionStorage.getItem('reservationData');
        if (storedReservationData) {
          try {
            const parsed = JSON.parse(storedReservationData);
            setReservationData(parsed);
            setFromReservation(true);
            
            // Pre-fill borrower if reservation data has userId
            if (parsed.userId) {
              const foundUser = allUsers.find(u => u.id === parsed.userId);
              if (foundUser) {
                const borrowingStatus = getUserBorrowingStatus(foundUser.id);
                const userData: UserType = { ...foundUser, ...borrowingStatus };
                setSelectedBorrower(userData);
                setBorrowerSearch(`${foundUser.firstName} ${foundUser.lastName}`);
              }
            }
            
            // Pre-fill book if reservation data has bookId
            if (parsed.bookId && parsed.reservationId) {
              // Fetch reservation details to get the reserved copy ID
              try {
                const reservationResponse = await fetch(`/api/book-reservations/${parsed.reservationId}`);
                if (reservationResponse.ok) {
                  const reservationData = await reservationResponse.json();
                  const reservation = Array.isArray(reservationData) ? reservationData[0] : (reservationData.reservation || reservationData);
                  
                  if (reservation && reservation.status === 'READY') {
                    // Get the reserved copy from the API response if available
                    let reservedCopyId: string | null = null;
                    if (reservation.book?.bookcopy && reservation.book.bookcopy.length > 0) {
                      reservedCopyId = reservation.book.bookcopy[0].id;
                    }
                    
                    // Find the copy - prioritize the one from API, then search by status
                    let foundCopy = null;
                    if (reservedCopyId) {
                      foundCopy = allCopies.find(c => c.id === reservedCopyId);
                    }
                    
                    // If not found by ID, search by bookId and status (RESERVED or AVAILABLE)
                    if (!foundCopy) {
                      foundCopy = allCopies.find(
                        c => c.bookId === parsed.bookId && (c.status === 'RESERVED' || c.status === 'AVAILABLE')
                      );
                    }
                    
                    if (foundCopy) {
                      const newItem: BorrowItem = {
                        bookCopy: foundCopy,
                        condition: foundCopy.condition,
                      };
                      setBorrowItems([newItem]);
                      toast({
                        title: "Reservation Loaded",
                        description: `Ready to process borrowing for "${parsed.bookTitle || reservation.book?.title || 'the reserved book'}"`,
                      });
                    } else {
                      toast({
                        title: "Copy Not Found",
                        description: "The reserved book copy is not available. Please check the reservation status or refresh the page.",
                        variant: "destructive",
                      });
                    }
                  } else {
                    toast({
                      title: "Reservation Not Ready",
                      description: `Reservation status is "${reservation?.status || 'unknown'}". Only READY reservations can be processed.`,
                      variant: "destructive",
                    });
                  }
                } else {
                  throw new Error('Failed to fetch reservation');
                }
              } catch (fetchError) {
                console.error('Failed to fetch reservation details:', fetchError);
                // Fallback: search for available or reserved copies
                const foundCopy = allCopies.find(
                  c => c.bookId === parsed.bookId && (c.status === 'AVAILABLE' || c.status === 'RESERVED')
                );
                if (foundCopy) {
                  const newItem: BorrowItem = {
                    bookCopy: foundCopy,
                    condition: foundCopy.condition,
                  };
                  setBorrowItems([newItem]);
                  toast({
                    title: "Book Found",
                    description: "Found a copy for this book. Please verify it's the correct reserved copy.",
                  });
                } else {
                  toast({
                    title: "Copy Not Found",
                    description: "Could not find an available or reserved copy for this book. Please check the reservation status.",
                    variant: "destructive",
                  });
                }
              }
            } else if (parsed.bookId) {
              // Fallback: just search for available or reserved copies
              const foundCopy = allCopies.find(
                c => c.bookId === parsed.bookId && (c.status === 'AVAILABLE' || c.status === 'RESERVED')
              );
              if (foundCopy) {
                const newItem: BorrowItem = {
                  bookCopy: foundCopy,
                  condition: foundCopy.condition,
                };
                setBorrowItems([newItem]);
              }
            }
          } catch (error) {
            console.error('Failed to parse reservation data from sessionStorage:', error);
          }
        }
      }
    };

    // Call the async function
    loadReservationData();
  }, [allUsers, allCopies]);

  // Handle QR scan
  const handleQRScan = (scanData: any) => {
    console.log("QR Scan Data:", scanData);

    // Handle user QR codes
    if (
      scanData.type === "LIBRARY_USER" &&
      (scanData.userId || scanData.studentId)
    ) {
      const scannedId = scanData.userId || scanData.studentId;
      const foundUser = allUsers.find((user) => user.id === scannedId);

      if (foundUser) {
        const borrowingStatus = getUserBorrowingStatus(foundUser.id);
        const userData: UserType = { ...foundUser, ...borrowingStatus };
        setSelectedBorrower(userData);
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
    if (scanData.type === "LIBRARY_BOOK_COPY" && scanData.bookCopyId) {
      const foundCopy = allCopies.find(
        (copy) => copy.id === scanData.bookCopyId && copy.status === "AVAILABLE"
      );

      if (foundCopy) {
        // Add to borrow list directly
        const newItem: BorrowItem = {
          bookCopy: foundCopy,
          condition: foundCopy.condition,
        };
        setBorrowItems([...borrowItems, newItem]);
        toast({
          title: "Book Added to Borrow List",
          description: `Added: ${foundCopy.book.title} (Copy #${foundCopy.copyNumber})`,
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

  // Toggle book selection
  const toggleBookSelection = (bookCopyId: string) => {
    const newSelected = new Set(selectedBooks);
    if (newSelected.has(bookCopyId)) {
      newSelected.delete(bookCopyId);
    } else {
      newSelected.add(bookCopyId);
    }
    setSelectedBooks(newSelected);
  };

  // Add selected books to borrow list
  const addSelectedBooksToBorrowList = () => {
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

    const newItems: BorrowItem[] = [];
    selectedBooks.forEach((bookCopyId) => {
      const copy = allCopies.find((c) => c.id === bookCopyId);
      if (copy && copy.status === "AVAILABLE") {
        const newItem: BorrowItem = {
          bookCopy: copy,
          condition: copy.condition,
        };
        newItems.push(newItem);
      }
    });

    if (newItems.length === 0) {
      toast({
        title: "No Valid Books",
        description: "None of the selected books are available for borrowing.",
        variant: "destructive",
      });
      return;
    }

    setBorrowItems([...borrowItems, ...newItems]);
    setSelectedBooks(new Set());

    toast({
      title: "Books Added to Borrow List",
      description: `Added ${newItems.length} book(s) to borrow list`,
    });
  };

  // Remove book from borrow list
  const removeFromBorrowList = (index: number) => {
    const removedItem = borrowItems[index];
    setBorrowItems(borrowItems.filter((_, i) => i !== index));
    toast({
      title: "Book Removed",
      description: `${removedItem.bookCopy.book.title} removed from borrow list`,
    });
  };

  // Update book condition
  const updateBookCondition = (
    index: number,
    condition: BookCopy["condition"],
    notes?: string
  ) => {
    const updatedItems = [...borrowItems];
    updatedItems[index] = {
      ...updatedItems[index],
      condition,
      notes,
    };
    setBorrowItems(updatedItems);
    setShowConditionDialog(false);
    setCurrentBookForCondition(null);
  };

  // Process borrowing
  const processBorrowing = async () => {
    if (!selectedBorrower) {
      toast({
        title: "No Borrower Selected",
        description: "Please select a borrower first.",
        variant: "destructive",
      });
      return;
    }

    if (borrowItems.length === 0) {
      toast({
        title: "No Books to Borrow",
        description: "Please add books to the borrow list first.",
        variant: "destructive",
      });
      return;
    }

    // Check borrowing limit
    const currentBorrows = safeTransactions.filter(
      (transaction) =>
        transaction.userId === selectedBorrower.id && !transaction.returnDate
    ).length;

    if (currentBorrows + borrowItems.length > 3) {
      toast({
        title: "Borrowing Limit Exceeded",
        description: `${selectedBorrower.firstName} ${
          selectedBorrower.lastName
        } can only borrow ${3 - currentBorrows} more book(s).`,
        variant: "destructive",
      });
      return;
    }

    // Show transaction details
    const dueDate = calculateDueDate(selectedBorrower.role);
    setTransactionDetails({
      borrower: selectedBorrower,
      books: borrowItems,
      dueDate: dueDate,
      borrowDate: new Date(),
    });
    setShowTransactionDialog(true);
  };

  // Complete borrowing
  const completeBorrowing = async () => {
    if (!selectedBorrower || borrowItems.length === 0) return;

    setIsProcessing(true);

    try {
      const results = [];
      const errors = [];

      for (const item of borrowItems) {
        try {
          // Check if this borrow is from a reservation
          const reservationId = reservationData?.reservationId || null;
          
          await createTransaction({
            userId: selectedBorrower.id,
            bookCopyId: item.bookCopy.id,
            initialCondition: item.condition,
            reservationId: reservationId, // Pass reservationId to mark it as completed
          });

          await updateCopyStatus(item.bookCopy.id, "BORROWED");
          results.push(item.bookCopy.book.title);
        } catch (error) {
          errors.push(
            `${item.bookCopy.book.title} - ${
              error instanceof Error ? error.message : "Unknown error"
            }`
          );
        }
      }
      
      // Clear reservation data after successful borrow
      if (errors.length === 0 && reservationData) {
        setReservationData(null);
        setFromReservation(false);
        // Clear sessionStorage if it exists
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem('reservationData');
        }
      }

      if (results.length > 0) {
        toast({
          title: "Borrowing Successful",
          description: `Successfully borrowed ${results.length} book(s).`,
        });
      }

      if (errors.length > 0) {
        toast({
          title: "Some Books Failed to Borrow",
          description: errors.join("\n"),
          variant: "destructive",
        });
      }

      // Clear everything if all successful
      if (errors.length === 0) {
        setBorrowItems([]);
        setSelectedBorrower(null);
        setBorrowerSearch("");
        setBookSearch("");
        setSelectedBooks(new Set());
        await refreshBorrows();
      }

      setShowTransactionDialog(false);
    } catch (error) {
      toast({
        title: "Borrowing Error",
        description:
          error instanceof Error
            ? error.message
            : "An error occurred during borrowing",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Clear all selections
  const clearAllSelections = () => {
    setSelectedBorrower(null);
    setBorrowerSearch("");
    setBookSearch("");
    setSelectedBooks(new Set());
    setBorrowItems([]);
    toast({
      title: "All Selections Cleared",
      description: "All borrower and book selections have been cleared.",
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
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Borrow Books</h1>
        <p className="text-slate-600 text-lg">
          Process book borrowing transactions with QR scanning or manual search
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column - Borrower Selection */}
        <div className="space-y-6">
          {/* Step 1: Borrower Selection */}
          <Card className="border border-slate-200 bg-white shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center text-slate-900">
                <span className="mr-3 inline-flex items-center justify-center w-6 h-6 text-sm rounded-full bg-blue-600 text-white">
                  1
                </span>
                <User className="w-5 h-5 mr-2" />
                Select Borrower
              </CardTitle>
              <CardDescription className="text-slate-600">
                Scan user QR code or search by name/ID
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
                    {filteredUsers.map((user) => {
                      const borrowingStatus = getUserBorrowingStatus(user.id);
                      return (
                        <div
                          key={user.id}
                          className="p-3 border rounded-lg cursor-pointer hover:border-slate-300 transition-colors bg-white"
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
                              <div className="text-sm text-slate-600">
                                {user.id} - {user.role}
                              </div>
                              <div className="text-xs text-slate-500">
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
                  <div className="p-4 border rounded-lg bg-slate-50">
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedBorrower(null);
                          setBorrowerSearch("");
                        }}
                      >
                        Clear
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-slate-500">Current Books:</span>
                        <span className="ml-2 font-medium">
                          {selectedBorrower.currentBorrows}/
                          {selectedBorrower.maxBorrows}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Role:</span>
                        <span className="ml-2 font-medium capitalize">
                          {selectedBorrower.role}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* QR Scanner */}
          <Card className="border border-slate-200 bg-white shadow-sm">
            <CardHeader className="pb-4">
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
            </CardContent>
          </Card>
        </div>

        {/* Middle Column - Book Search */}
        <div className="space-y-6">
          {/* Step 2: Book Search */}
          <Card className="border border-slate-200 bg-white shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center text-slate-900">
                <span className="mr-3 inline-flex items-center justify-center w-6 h-6 text-sm rounded-full bg-green-600 text-white">
                  2
                </span>
                <Search className="w-5 h-5 mr-2" />
                Search Books
              </CardTitle>
              <CardDescription className="text-slate-600">
                Search for books to add to borrow list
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
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {filteredBooks.map((copy) => (
                      <div
                        key={copy.id}
                        className={`p-3 border rounded-lg cursor-pointer hover:border-slate-300 transition-colors bg-white ${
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
                            <div className="font-medium">{copy.book.title}</div>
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
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add {selectedBooks.size} Selected Book
                      {selectedBooks.size > 1 ? "s" : ""} to Borrow List
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Borrow List & Actions */}
        <div className="space-y-6">
          {/* Step 3: Borrow List */}
          <Card className="border border-slate-200 bg-white shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center text-slate-900">
                <span className="mr-3 inline-flex items-center justify-center w-6 h-6 text-sm rounded-full bg-purple-600 text-white">
                  3
                </span>
                <BookOpen className="w-5 h-5 mr-2" />
                Borrow List ({borrowItems.length})
              </CardTitle>
              <CardDescription className="text-slate-600">
                Books to be borrowed in this session
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {borrowItems.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <BookOpen className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <p>No books in borrow list</p>
                    <p className="text-sm">
                      Add books by searching or scanning QR codes
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {borrowItems.map((item, index) => (
                      <div
                        key={`${item.bookCopy.id}-${index}`}
                        className="p-4 border rounded-lg bg-slate-50"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="font-semibold text-slate-900 mb-1">
                              {item.bookCopy.book.title}
                            </div>
                            <div className="text-sm text-slate-600 mb-2">
                              {item.bookCopy.book.author}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                                Copy #{item.bookCopy.copyNumber}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {item.condition}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setCurrentBookForCondition(item.bookCopy);
                                setShowConditionDialog(true);
                              }}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Assess
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => removeFromBorrowList(index)}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {borrowItems.length > 0 && (
                  <div className="flex gap-3 pt-4 border-t">
                    <Button
                      onClick={processBorrowing}
                      disabled={!selectedBorrower || isProcessing}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      {isProcessing ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <BookOpen className="h-4 w-4 mr-2" />
                          Process Borrowing ({borrowItems.length} books)
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={clearAllSelections}
                      variant="outline"
                      disabled={isProcessing}
                    >
                      Clear All
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Condition Assessment Dialog */}
      <Dialog open={showConditionDialog} onOpenChange={setShowConditionDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assess Book Condition</DialogTitle>
            <DialogDescription>
              Record the current condition of the book before borrowing
            </DialogDescription>
          </DialogHeader>

          {currentBookForCondition && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="font-medium">
                  {currentBookForCondition.book.title}
                </div>
                <div className="text-sm text-slate-600">
                  {currentBookForCondition.book.author}
                </div>
                <div className="text-sm text-slate-600">
                  Copy #{currentBookForCondition.copyNumber} • Previous
                  condition: {currentBookForCondition.condition}
                </div>
              </div>

              <div>
                <Label htmlFor="condition">Current Condition Assessment</Label>
                <Select
                  value={
                    borrowItems.find(
                      (item) => item.bookCopy.id === currentBookForCondition.id
                    )?.condition || currentBookForCondition.condition
                  }
                  onValueChange={(value) => {
                    const index = borrowItems.findIndex(
                      (item) => item.bookCopy.id === currentBookForCondition.id
                    );
                    if (index !== -1) {
                      updateBookCondition(
                        index,
                        value as BookCopy["condition"]
                      );
                    }
                  }}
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
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConditionDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={() => setShowConditionDialog(false)}>
              Save Assessment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transaction Details Dialog */}
      <Dialog
        open={showTransactionDialog}
        onOpenChange={setShowTransactionDialog}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Review the borrowing transaction details before confirming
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
                    <span className="text-blue-700">Role:</span>
                    <span className="ml-2 font-medium capitalize">
                      {transactionDetails.borrower.role}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">Current Books:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.borrower.currentBorrows}/
                      {transactionDetails.borrower.maxBorrows}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">Due Date:</span>
                    <span className="ml-2 font-medium">
                      {transactionDetails.dueDate.toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Books Information */}
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-medium text-green-900 mb-2">
                  Books to Borrow ({transactionDetails.books.length})
                </h4>
                <div className="space-y-2">
                  {transactionDetails.books.map(
                    (item: BorrowItem, index: number) => (
                      <div
                        key={index}
                        className="flex justify-between items-center text-sm"
                      >
                        <div>
                          <span className="font-medium">
                            {item.bookCopy.book.title}
                          </span>
                          <span className="text-slate-600 ml-2">
                            (Copy #{item.bookCopy.copyNumber})
                          </span>
                        </div>
                        <Badge variant="outline">{item.condition}</Badge>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowTransactionDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={completeBorrowing} disabled={isProcessing}>
              {isProcessing ? "Processing..." : "Confirm Borrowing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
