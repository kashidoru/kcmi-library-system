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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  BookOpen,
  Copy,
  Download,
  MapPin,
  QrCode,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { QRCode } from "@/components/ui/qr-code";
import { BatchQRPrinter } from "@/components/ui/batch-qr-printer";
import { toTitleCase, formatAuthorName, toSentenceCase } from "@/lib/qr-utils";

interface Book {
  id: string;
  isbn: string;
  title: string;
  subtitle?: string;
  author: string;
  publisher: string;
  year: string;
  edition: string;
  category: string;
  ddcClassification: string;
  callNumber: string;
  shelfLocation: string;
  pages: number;
  totalCopies: number;
  availableCopies: number;
  dateAdded: string;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  availabilityStatus:
    | "AVAILABLE"
    | "BORROWED"
    | "RESERVED"
    | "LOST"
    | "DAMAGED";
  qrCode: string;
  isArchived?: boolean;
  deletionDate?: string;
  deletionReason?: string;
  copies: BookCopy[];
  conditionHistory?: Array<{
    id: string;
    bookCopyId: string;
    date: string;
    previousCondition: string;
    newCondition: string;
    reason: string;
    librarianId: string;
    copyNumber?: number;
  }>;
}

interface BookCopy {
  id: string;
  bookId: string;
  copyNumber: number;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  status: "AVAILABLE" | "BORROWED" | "RESERVED" | "LOST" | "DAMAGED";
  location: string;
  qr?: string;
  dateAcquired: string;
  lastUpdated: string;
  borrowerId?: string;
  borrowerName?: string;
  dueDate?: string;
}

export function BookInventoryEnhanced() {
  const [deletionReason, setDeletionReason] = useState("");
  const [removedBooks, setRemovedBooks] = useState<
    (Book & { removalReason: string; removalDate: string })[]
  >([]);
  const [showRemovedBooks, setShowRemovedBooks] = useState(false);
  const [books, setBooks] = useState<Book[]>([]);
  const [archivedBooks, setArchivedBooks] = useState<Book[]>([]);
  const [showArchivedBooks, setShowArchivedBooks] = useState(false);
  const [archiveDateFilter, setArchiveDateFilter] = useState("");
  const [bookCopies, setBookCopies] = useState<BookCopy[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [selectedCopy, setSelectedCopy] = useState<BookCopy | null>(null);
  const [isAddBookDialogOpen, setIsAddBookDialogOpen] = useState(false);
  const [isEditBookDialogOpen, setIsEditBookDialogOpen] = useState(false);
  const [isViewBookDialogOpen, setIsViewBookDialogOpen] = useState(false);
  const [isAddCopyDialogOpen, setIsAddCopyDialogOpen] = useState(false);
  const [isEditCopyDialogOpen, setIsEditCopyDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("books");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [bookFormData, setBookFormData] = useState({
    isbn: "",
    title: "",
    subtitle: "",
    authors: [{ firstName: "", middleInitial: "", lastName: "" }],
    publisher: "",
    year: "",
    edition: "",
    category: "",
    ddc: "",
    callNumber: "",
    location: "",
    pages: "",
    copies: "1",
  });

  const [copyFormData, setCopyFormData] = useState({
    condition: "GOOD" as BookCopy["condition"],
    status: "AVAILABLE" as BookCopy["status"],
    location: "",
    userId: "", // For borrowed/reserved status
    dueDate: "", // For borrowed status
  });

  // ISBN validation function
  const validateISBN = (isbn: string) => {
    // Remove hyphens and spaces
    const cleanISBN = isbn.replace(/[-\s]/g, "");

    // Check if it's ISBN-10 (10 digits, last can be X)
    if (cleanISBN.length === 10) {
      const pattern = /^[0-9]{9}[0-9X]$/;
      return pattern.test(cleanISBN);
    }

    // Check if it's ISBN-13 (13 digits, starts with 978 or 979)
    if (cleanISBN.length === 13) {
      const pattern = /^[97][89][0-9]{11}$/;
      return pattern.test(cleanISBN);
    }

    return false;
  };

  // Format ISBN with hyphens
  const formatISBN = (isbn: string) => {
    const cleanISBN = isbn.replace(/[-\s]/g, "");

    if (cleanISBN.length === 10) {
      return `${cleanISBN.slice(0, 1)}-${cleanISBN.slice(
        1,
        4
      )}-${cleanISBN.slice(4, 9)}-${cleanISBN.slice(9)}`;
    }

    if (cleanISBN.length === 13) {
      return `${cleanISBN.slice(0, 3)}-${cleanISBN.slice(
        3,
        4
      )}-${cleanISBN.slice(4, 7)}-${cleanISBN.slice(7, 12)}-${cleanISBN.slice(
        12
      )}`;
    }

    return isbn;
  };

  // DDC validation function
  const validateDDC = (ddc: string) => {
    const pattern = /^[0-9]{1,3}(\.[0-9]{1,3})?$/;
    return pattern.test(ddc);
  };

  // Format edition
  const formatEdition = (edition: string) => {
    if (!edition) return "";

    const num = parseInt(edition);
    if (isNaN(num)) return edition;

    if (num === 1) return "1st Edition";
    if (num === 2) return "2nd Edition";
    if (num === 3) return "3rd Edition";
    if (num >= 4 && num <= 20) return `${num}th Edition`;

    return `${num}th Edition`;
  };

  // Add author function
  const addAuthor = () => {
    setBookFormData((prev) => ({
      ...prev,
      authors: [
        ...prev.authors,
        { firstName: "", middleInitial: "", lastName: "" },
      ],
    }));
  };

  // Remove author function
  const removeAuthor = (index: number) => {
    if (bookFormData.authors.length > 1) {
      setBookFormData((prev) => ({
        ...prev,
        authors: prev.authors.filter((_, i) => i !== index),
      }));
    }
  };

  // Update author function
  const updateAuthor = (index: number, field: string, value: string) => {
    let formattedValue = value;

    // Apply sentence case formatting for first and last names
    if (field === "firstName" || field === "lastName") {
      formattedValue = formatName(value);
    }

    setBookFormData((prev) => ({
      ...prev,
      authors: prev.authors.map((author, i) =>
        i === index ? { ...author, [field]: formattedValue } : author
      ),
    }));
  };

  // Format name to sentence case
  const formatName = (name: string) => {
    if (!name) return "";
    return name.toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase());
  };

  // Validate middle initial (single letter only)
  const validateMiddleInitial = (mi: string) => {
    if (!mi) return true; // Optional field
    return mi.length === 1 && /^[A-Za-z]$/.test(mi);
  };

  // Get formatted authors string
  const getAuthorsString = () => {
    return bookFormData.authors
      .map((author) => {
        const parts = [];
        if (author.firstName) parts.push(formatName(author.firstName));
        if (author.middleInitial)
          parts.push(author.middleInitial.toUpperCase());
        if (author.lastName) parts.push(formatName(author.lastName));
        return parts.join(" ");
      })
      .filter((author) => author.trim())
      .join(", ");
  };

  // Fetch archived books from API
  const fetchArchivedBooks = async () => {
    try {
      const response = await fetch("/api/books/archived");
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch archived books");
      }
      const data = await response.json();
      setArchivedBooks(data);
    } catch (err) {
      console.error("Error fetching archived books:", err);
    }
  };

  // Fetch users from API
  const fetchUsers = async () => {
    try {
      const response = await fetch("/api/users");
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch users");
      }
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      console.error("Error fetching users:", err);
    }
  };

  // Fetch books from API
  const fetchBooks = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch books and copies separately
      const [booksResponse, copiesResponse] = await Promise.all([
        fetch("/api/books"),
        fetch("/api/book-copies"),
      ]);

      if (!booksResponse.ok) {
        const errorData = await booksResponse.json();
        throw new Error(errorData.error || "Failed to fetch books");
      }

      if (!copiesResponse.ok) {
        const errorData = await copiesResponse.json();
        throw new Error(errorData.error || "Failed to fetch book copies");
      }

      const booksData = await booksResponse.json();
      const copiesData = await copiesResponse.json();

      // Group copies by book ID
      const copiesByBookId = copiesData.reduce((acc: any, copy: any) => {
        if (!acc[copy.bookId]) {
          acc[copy.bookId] = [];
        }
        acc[copy.bookId].push(copy);
        return acc;
      }, {});

      // Add copies to books
      const booksWithCopies = booksData.map((book: any) => ({
        ...book,
        copies: copiesByBookId[book.id] || [],
      }));

      setBooks(booksWithCopies);
      setBookCopies(copiesData);

      console.log(
        `Fetched ${booksData.length} books and ${copiesData.length} copies`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch data");
      console.error("Error in fetchBooks:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
    fetchArchivedBooks();
    fetchUsers();
  }, []);

  // Update book counts when copies data changes
  useEffect(() => {
    if (books.length > 0 && bookCopies.length > 0) {
      updateAllBookCounts();
    }
  }, [bookCopies]);

  const generateBookId = () => {
    if (!books || books.length === 0) return "BK001";
    const existingIds = books.map((b) => Number.parseInt(b.id.slice(2)));
    const nextId = Math.max(...existingIds, 0) + 1;
    return `BK${nextId.toString().padStart(3, "0")}`;
  };

  const generateCopyId = () => {
    if (!bookCopies || bookCopies.length === 0) return "CP001";
    const existingIds = bookCopies.map((c) => Number.parseInt(c.id.slice(2)));
    const nextId = Math.max(...existingIds, 0) + 1;
    return `CP${nextId.toString().padStart(3, "0")}`;
  };

  const resetBookForm = () => {
    setBookFormData({
      isbn: "",
      title: "",
      subtitle: "",
      authors: [{ firstName: "", middleInitial: "", lastName: "" }],
      publisher: "",
      year: "",
      edition: "",
      category: "",
      ddc: "",
      callNumber: "",
      location: "",
      pages: "",
      copies: "1",
    });
  };

  const resetCopyForm = () => {
    setCopyFormData({
      condition: "GOOD",
      status: "AVAILABLE",
      location: "",
      userId: "",
      dueDate: "",
    });
  };

  const handleBookInputChange = (field: string, value: string) => {
    let formattedValue = value;

    // Apply proper formatting based on field type
    switch (field) {
      case "title":
        formattedValue = toTitleCase(value);
        break;
      case "author":
        formattedValue = formatAuthorName(value);
        break;
      case "publisher":
        formattedValue = toSentenceCase(value);
        break;
      case "category":
        formattedValue = toSentenceCase(value);
        break;
      case "edition":
        formattedValue = formatEdition(value);
        break;
      default:
        formattedValue = value;
    }

    setBookFormData((prev) => ({ ...prev, [field]: formattedValue }));
  };

  const handleCopyInputChange = (field: string, value: string) => {
    setCopyFormData((prev) => ({ ...prev, [field]: value }));
  };

  const updateBookCounts = (bookId: string) => {
    const copies = bookCopies.filter((c) => c.bookId === bookId);
    const availableCopies = copies.filter(
      (c) => c.status === "AVAILABLE"
    ).length;

    const bookIndex = books.findIndex((b) => b.id === bookId);
    if (bookIndex !== -1) {
      books[bookIndex].totalCopies = copies.length;
      books[bookIndex].availableCopies = availableCopies;
    }

    setBooks([...books]);
  };

  // Update all book counts when copies data changes
  const updateAllBookCounts = () => {
    const updatedBooks = books.map((book) => {
      const copies = bookCopies.filter((c) => c.bookId === book.id);
      const availableCopies = copies.filter(
        (c) => c.status === "AVAILABLE"
      ).length;

      return {
        ...book,
        totalCopies: copies.length,
        availableCopies: availableCopies,
      };
    });

    setBooks(updatedBooks);
  };

  const handleAddBook = async () => {
    try {
      // Validate ISBN
      if (!validateISBN(bookFormData.isbn)) {
        toast({
          title: "Error",
          description: "Please enter a valid ISBN (10 or 13 digits).",
          variant: "destructive",
        });
        return;
      }

      // Validate DDC
      if (!validateDDC(bookFormData.ddc)) {
        toast({
          title: "Error",
          description:
            "Please enter a valid DDC classification (000-999 with optional decimal).",
          variant: "destructive",
        });
        return;
      }

      // Format the data for the API
      const apiData = {
        ...bookFormData,
        author: getAuthorsString(),
        isbn: formatISBN(bookFormData.isbn),
        ddc: bookFormData.ddc,
        edition: formatEdition(bookFormData.edition),
      };

      const response = await fetch("/api/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(apiData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = errorData.error || "Failed to add book";

        // Handle specific error cases
        if (
          response.status === 409 &&
          errorMessage.includes("ISBN already exists")
        ) {
          throw new Error(
            "A book with this ISBN already exists. Please use a different ISBN."
          );
        }

        throw new Error(errorMessage);
      }

      const newBook = await response.json();

      // Refresh the entire data to ensure consistency
      await fetchBooks();

      setIsAddBookDialogOpen(false);
      resetBookForm();
      toast({
        title: "Success",
        description: `Book "${newBook.title}" added with ${bookFormData.copies} copies.`,
      });
    } catch (error) {
      console.error("Error adding book:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to add book",
        variant: "destructive",
      });
    }
  };

  const handleEditBook = async () => {
    if (!selectedBook) return;

    try {
      const response = await fetch(`/api/books/${selectedBook.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookFormData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update book");
      }

      const updatedBook = await response.json();
      setBooks((prev) =>
        (prev || []).map((book) =>
          book.id === selectedBook.id ? updatedBook : book
        )
      );
      setIsEditBookDialogOpen(false);
      setSelectedBook(null);
      resetBookForm();
      toast({
        title: "Success",
        description: "Book information updated successfully.",
      });
    } catch (error) {
      console.error("Error updating book:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update book",
        variant: "destructive",
      });
    }
  };

  const handleAddCopy = async () => {
    if (!selectedBook) return;

    // Validate required fields for borrowed/reserved status
    if (
      (copyFormData.status === "BORROWED" ||
        copyFormData.status === "RESERVED") &&
      !copyFormData.userId
    ) {
      toast({
        title: "Error",
        description: "Please select a user for borrowed/reserved status.",
        variant: "destructive",
      });
      return;
    }

    if (copyFormData.status === "BORROWED" && !copyFormData.dueDate) {
      toast({
        title: "Error",
        description: "Please select a due date for borrowed status.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/book-copies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookId: selectedBook.id,
          condition: copyFormData.condition,
          status: copyFormData.status,
          location: copyFormData.location,
          userId: copyFormData.userId || null,
          dueDate: copyFormData.dueDate || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to add copy");
      }

      const newCopy = await response.json();

      // Refresh the entire data to ensure consistency
      await fetchBooks();

      setIsAddCopyDialogOpen(false);
      resetCopyForm();
      toast({
        title: "Success",
        description: `New copy added to "${selectedBook.title}".`,
      });
    } catch (error) {
      console.error("Error adding copy:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to add copy",
        variant: "destructive",
      });
    }
  };

  const handleEditCopy = async () => {
    if (!selectedCopy) return;

    // Validate required fields for borrowed/reserved status
    if (
      (copyFormData.status === "BORROWED" ||
        copyFormData.status === "RESERVED") &&
      !copyFormData.userId
    ) {
      toast({
        title: "Error",
        description: "Please select a user for borrowed/reserved status.",
        variant: "destructive",
      });
      return;
    }

    if (copyFormData.status === "BORROWED" && !copyFormData.dueDate) {
      toast({
        title: "Error",
        description: "Please select a due date for borrowed status.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/books/copies/${selectedCopy.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(copyFormData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update copy");
      }

      const updatedCopy = await response.json();

      // Refresh the entire data to ensure consistency
      await fetchBooks();

      setIsEditCopyDialogOpen(false);
      setSelectedCopy(null);
      resetCopyForm();
      toast({
        title: "Success",
        description: "Copy information updated successfully.",
      });
    } catch (error) {
      console.error("Error updating copy:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update copy",
        variant: "destructive",
      });
    }
  };

  const handleDeleteCopy = async (copy: BookCopy) => {
    try {
      const response = await fetch(`/api/book-copies/${copy.id}/archive`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason: "Archived by librarian",
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to archive copy");
      }

      // Refresh the data to get updated copy status and book counts
      await fetchBooks();
      toast({
        title: "Success",
        description: "Book copy archived successfully.",
      });
    } catch (error) {
      console.error("Error archiving copy:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to archive copy",
        variant: "destructive",
      });
    }
  };

  const openEditBookDialog = (book: Book) => {
    setSelectedBook(book);
    setBookFormData({
      isbn: book.isbn,
      title: book.title,
      subtitle: book.subtitle || "",
      authors: book.author.split(",").map((name) => {
        const [firstName, middleInitial, lastName] = name.trim().split(" ");
        return { firstName, middleInitial, lastName };
      }),
      publisher: book.publisher,
      year: book.year,
      edition: book.edition,
      category: book.category,
      ddc: book.ddcClassification,
      callNumber: book.callNumber,
      location: book.shelfLocation,
      pages: book.pages.toString(),
      copies: book.totalCopies.toString(),
    });
    setIsEditBookDialogOpen(true);
  };

  const openEditCopyDialog = (copy: BookCopy) => {
    setSelectedCopy(copy);
    setCopyFormData({
      condition: copy.condition,
      status: copy.status,
      location: copy.location,
      userId: copy.borrowerId || "",
      dueDate: copy.dueDate || "",
    });
    setIsEditCopyDialogOpen(true);
  };

  const filteredBooks = (books || []).filter((book) => {
    const matchesSearch =
      searchTerm === "" ||
      book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      book.isbn.includes(searchTerm) ||
      book.callNumber.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  const filteredCopies = (bookCopies || []).filter((copy) => {
    const book = (books || []).find((b) => b.id === copy.bookId);
    if (!book) return false;

    const matchesSearch =
      searchTerm === "" ||
      book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      copy.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      copy.status.toLowerCase() === statusFilter.toLowerCase();
    const matchesCondition =
      conditionFilter === "all" ||
      copy.condition.toLowerCase() === conditionFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesCondition;
  });

  const getStatusBadge = (status: BookCopy["status"]) => {
    switch (status) {
      case "AVAILABLE":
        return <Badge>Available</Badge>;
      case "BORROWED":
        return (
          <Badge className="bg-secondary text-secondary-foreground">
            Borrowed
          </Badge>
        );
      case "RESERVED":
        return <Badge className="bg-blue-500">Reserved</Badge>;
      case "LOST":
        return <Badge className="bg-red-500 hover:bg-red-600">Lost</Badge>;
      case "DAMAGED":
        return <Badge className="bg-orange-500">Damaged</Badge>;
      default:
        return (
          <Badge className="border bg-background hover:bg-background">
            {status}
          </Badge>
        );
    }
  };

  const getConditionBadge = (condition: BookCopy["condition"]) => {
    switch (condition) {
      case "EXCELLENT":
        return <Badge>Excellent</Badge>;
      case "GOOD":
        return (
          <Badge className="bg-secondary text-secondary-foreground">Good</Badge>
        );
      case "FAIR":
        return (
          <Badge className="border bg-background hover:bg-background">
            Fair
          </Badge>
        );
      case "POOR":
        return <Badge className="bg-orange-500">Poor</Badge>;
      case "DAMAGED":
        return <Badge className="bg-red-500 hover:bg-red-600">Damaged</Badge>;
      default:
        return (
          <Badge className="border bg-background hover:bg-background">
            {condition}
          </Badge>
        );
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading books...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-red-600 mb-4">Error: {error}</p>
            <Button onClick={fetchBooks}>Retry</Button>
          </div>
        </div>
      </div>
    );
  }

  // Add this component before the main return statement
  // Fixed Delete Book Component with proper state management
  const DeleteBookButton = ({ book }: { book: Book }) => {
    const [localDeletionReason, setLocalDeletionReason] = useState("");
    const [isOpen, setIsOpen] = useState(false);

    const handleDeleteClick = () => {
      if (!localDeletionReason.trim()) {
        toast({
          title: "Error",
          description: "Please select a reason for removing this book.",
          variant: "destructive",
        });
        return;
      }

      // Add to removed books list
      const removedBook = {
        ...book,
        removalReason: localDeletionReason,
        removalDate: new Date().toISOString().split("T")[0],
      };
      setRemovedBooks((prev) => [...prev, removedBook]);

      // Remove book from active books
      const updatedBooks = books.filter((b) => b.id !== book.id);
      setBooks(updatedBooks);

      // Remove all copies of this book
      const updatedCopies = bookCopies.filter((c) => c.bookId !== book.id);
      setBookCopies(updatedCopies);

      // Update global data stores
      const globalBookIndex = books.findIndex((b) => b.id === book.id);
      if (globalBookIndex !== -1) {
        books.splice(globalBookIndex, 1);
      }

      // Remove copies from global store
      for (let i = bookCopies.length - 1; i >= 0; i--) {
        if (bookCopies[i].bookId === book.id) {
          bookCopies.splice(i, 1);
        }
      }

      // Close dialog and reset
      setIsOpen(false);
      setLocalDeletionReason("");

      // Show success message
      toast({
        title: "Book Removed",
        description: `"${book.title}" has been successfully removed from the inventory.`,
      });
    };

    return (
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <AlertDialogTrigger asChild>
          <Button {...({ variant: "ghost", size: "sm" } as any)}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Book</AlertDialogTitle>
            <AlertDialogDescription>
              Please provide a reason for archiving "{book.title}" from the
              inventory.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="deletionReason">Reason for Archiving</Label>
            <Select
              value={localDeletionReason}
              onValueChange={setLocalDeletionReason}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select reason" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Damaged Beyond Repair">
                  Damaged Beyond Repair
                </SelectItem>
                <SelectItem value="Lost">Lost</SelectItem>
                <SelectItem value="Outdated Content">
                  Outdated Content
                </SelectItem>
                <SelectItem value="Duplicate Copy">Duplicate Copy</SelectItem>
                <SelectItem value="Low Circulation">Low Circulation</SelectItem>
                <SelectItem value="Space Constraints">
                  Space Constraints
                </SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setLocalDeletionReason("");
                setIsOpen(false);
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteClick}>
              Archive Book
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  };

  const handleDeleteBookWithReason = async () => {
    if (!deletionReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for archiving the book.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/books/${selectedBook?.id}/archive`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason: deletionReason,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to archive book");
      }

      // Refresh both active and archived books
      await Promise.all([fetchBooks(), fetchArchivedBooks()]);

      setDeletionReason("");
      setSelectedBook(null);
      toast({
        title: "Success",
        description:
          "Book archived successfully. You can view it in the Archived Books tab.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to archive book",
        variant: "destructive",
      });
    }
  };

  const handleRecoverBook = async (archivedBook: Book) => {
    try {
      const response = await fetch(`/api/books/${archivedBook.id}/restore`, {
        method: "PATCH",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to restore book");
      }

      // Refresh both active and archived books
      await Promise.all([fetchBooks(), fetchArchivedBooks()]);

      toast({
        title: "Success",
        description: "Book restored successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to restore book",
        variant: "destructive",
      });
    }
  };

  const handlePermanentlyDeleteBook = async (archivedBook: Book) => {
    try {
      const response = await fetch(
        `/api/books/${archivedBook.id}/permanent-delete`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to permanently delete book");
      }

      // Refresh archived books
      await fetchArchivedBooks();

      toast({
        title: "Success",
        description: "Book permanently deleted",
      });
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to permanently delete book",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Book Inventory Management
          </h1>
          <p className="text-gray-600">
            Manage library book collection and individual copies
          </p>
        </div>

        <div className="flex space-x-2">
          <BatchQRPrinter
            bookCopies={(books || []).flatMap((book) =>
              (book.copies || []).map((copy) => ({
                ...copy,
                book: {
                  id: book.id,
                  title: book.title,
                  author: book.author,
                  isbn: book.isbn,
                },
              }))
            )}
          />
          <Button
            {...({ variant: "outline" } as any)}
            onClick={() => setShowRemovedBooks(true)}
          >
            View Removed Books ({removedBooks.length})
          </Button>
          <Button
            {...({ variant: "outline" } as any)}
            onClick={() => setShowArchivedBooks(true)}
          >
            View Archived Books ({archivedBooks.length})
          </Button>
          <Dialog
            open={isAddBookDialogOpen}
            onOpenChange={setIsAddBookDialogOpen}
          >
            <DialogTrigger asChild>
              <Button onClick={resetBookForm}>
                <Plus className="w-4 h-4 mr-2" />
                Add Book
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[980px] max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Book</DialogTitle>
                <DialogDescription>
                  Enter book details to add to the library inventory.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-6 py-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-3">
                    <Label
                      htmlFor="isbn"
                      className="text-sm font-semibold text-gray-700"
                    >
                      ISBN
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Input
                        id="isbn"
                        placeholder="978-0-123456-78-9"
                        value={bookFormData.isbn}
                        onChange={(e) => {
                          const value = e.target.value;
                          handleBookInputChange("isbn", value);
                          // Auto-format ISBN as user type
                          if (value.length >= 10) {
                            const formatted = formatISBN(value);
                            if (formatted !== value) {
                              // Update with formatted version
                              setTimeout(() => {
                                setBookFormData((prev) => ({
                                  ...prev,
                                  isbn: formatted,
                                }));
                              }, 100);
                            }
                          }
                        }}
                        className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                    {!validateISBN(bookFormData.isbn) && bookFormData.isbn && (
                      <p className="text-xs text-red-500 mt-1">
                        Invalid ISBN format. Please use 10 or 13 digits.
                      </p>
                    )}
                    {validateISBN(bookFormData.isbn) && bookFormData.isbn && (
                      <p className="text-xs text-green-500 mt-1">
                        ✓ Valid ISBN format
                      </p>
                    )}
                  </div>
                  <div className="grid gap-3">
                    <Label
                      htmlFor="callNumber"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Call Number
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Input
                        id="callNumber"
                        placeholder="004.0 SMI"
                        value={bookFormData.callNumber}
                        onChange={(e) =>
                          handleBookInputChange("callNumber", e.target.value)
                        }
                        className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-3">
                  <Label
                    htmlFor="title"
                    className="text-sm font-semibold text-gray-700"
                  >
                    Title
                  </Label>
                  <div className="border border-gray-200 rounded-lg p-3 bg-white">
                    <Input
                      id="title"
                      placeholder="e.g., The Art of Computer Programming"
                      value={bookFormData.title}
                      onChange={(e) =>
                        handleBookInputChange("title", e.target.value)
                      }
                      className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                  </div>
                </div>

                <div className="grid gap-3">
                  <Label
                    htmlFor="subtitle"
                    className="text-sm font-semibold text-gray-700"
                  >
                    Subtitle
                  </Label>
                  <div className="border border-gray-200 rounded-lg p-3 bg-white">
                    <Input
                      id="subtitle"
                      placeholder="e.g., A Comprehensive Guide to Programming"
                      value={bookFormData.subtitle}
                      onChange={(e) =>
                        handleBookInputChange("subtitle", e.target.value)
                      }
                      className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                  </div>
                </div>

                <div className="flex gap-6 items-start">
                  <div className="flex-1 grid gap-3">
                    <Label
                      htmlFor="author"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Author(s)
                    </Label>

                    {/* Author Input Container */}
                    <div className="space-y-3">
                      {bookFormData.authors.map((author, index) => (
                        <div
                          key={index}
                          className="border border-gray-200 rounded-lg p-4 bg-gray-50/50"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-medium text-gray-600">
                              Author {index + 1}
                            </span>
                            {bookFormData.authors.length > 1 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeAuthor(index)}
                                className="text-red-500 hover:text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>

                          <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-2">
                              <Label
                                htmlFor={`add-firstName-${index}`}
                                className="text-xs font-medium text-gray-600"
                              >
                                First Name *
                              </Label>
                              <Input
                                id={`add-firstName-${index}`}
                                placeholder="e.g., John"
                                value={author.firstName}
                                onChange={(e) =>
                                  updateAuthor(
                                    index,
                                    "firstName",
                                    e.target.value
                                  )
                                }
                                className="h-9 text-sm"
                              />
                            </div>

                            <div className="space-y-2">
                              <Label
                                htmlFor={`add-middleInitial-${index}`}
                                className="text-xs font-medium text-gray-600"
                              >
                                Middle Initial
                              </Label>
                              <Input
                                id={`add-middleInitial-${index}`}
                                placeholder="e.g., A"
                                value={author.middleInitial}
                                onChange={(e) => {
                                  const value = e.target.value.toUpperCase();
                                  if (value.length <= 1) {
                                    updateAuthor(index, "middleInitial", value);
                                  }
                                }}
                                className="h-9 text-sm text-center"
                                maxLength={1}
                              />
                              {!validateMiddleInitial(author.middleInitial) &&
                                author.middleInitial && (
                                  <p className="text-xs text-red-500">
                                    Single letter only
                                  </p>
                                )}
                            </div>

                            <div className="space-y-2">
                              <Label
                                htmlFor={`add-lastName-${index}`}
                                className="text-xs font-medium text-gray-600"
                              >
                                Last Name *
                              </Label>
                              <Input
                                id={`add-lastName-${index}`}
                                placeholder="e.g., Smith"
                                value={author.lastName}
                                onChange={(e) =>
                                  updateAuthor(
                                    index,
                                    "lastName",
                                    e.target.value
                                  )
                                }
                                className="h-9 text-sm"
                              />
                            </div>
                          </div>

                          {/* Preview */}
                          {author.firstName ||
                          author.middleInitial ||
                          author.lastName ? (
                            <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded-md">
                              <p className="text-xs text-blue-700">
                                <span className="font-medium">Preview:</span>{" "}
                                {[
                                  author.firstName,
                                  author.middleInitial,
                                  author.lastName,
                                ]
                                  .filter(Boolean)
                                  .join(" ")}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      ))}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={addAuthor}
                        className="w-full h-10 border-dashed border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Another Author
                      </Button>
                    </div>
                  </div>
                  <div className="w-80 grid gap-3 self-start">
                    <Label
                      htmlFor="publisher"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Publisher
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Input
                        id="publisher"
                        placeholder="e.g., Addison-Wesley Professional"
                        value={bookFormData.publisher}
                        onChange={(e) =>
                          handleBookInputChange("publisher", e.target.value)
                        }
                        className="border-0 p-0 h-9 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="grid gap-3">
                    <Label
                      htmlFor="year"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Publication Year
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Select
                        value={bookFormData.year}
                        onValueChange={(value: string) =>
                          handleBookInputChange("year", value)
                        }
                      >
                        <SelectTrigger className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0">
                          <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 2024 - 1900 + 1 }, (_, i) => (
                            <SelectItem key={1900 + i} value={`${1900 + i}`}>
                              {1900 + i}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid gap-3">
                    <Label
                      htmlFor="edition"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Edition
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Input
                        id="edition"
                        placeholder="e.g., 1st Edition, Second Edition, Revised"
                        value={bookFormData.edition}
                        onChange={(e) =>
                          handleBookInputChange("edition", e.target.value)
                        }
                        className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3">
                    <Label
                      htmlFor="pages"
                      className="text-sm font-semibold text-gray-700"
                    >
                      No. of Pages
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Input
                        id="pages"
                        placeholder="300"
                        type="number"
                        value={bookFormData.pages}
                        onChange={(e) =>
                          handleBookInputChange("pages", e.target.value)
                        }
                        className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="grid gap-3">
                    <Label
                      htmlFor="category"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Category/Genre
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Select
                        value={bookFormData.category}
                        onValueChange={(value: string) =>
                          handleBookInputChange("category", value)
                        }
                      >
                        <SelectTrigger className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Computer Science">
                            Computer Science
                          </SelectItem>
                          <SelectItem value="Mathematics">
                            Mathematics
                          </SelectItem>
                          <SelectItem value="Literature">Literature</SelectItem>
                          <SelectItem value="Science">Science</SelectItem>
                          <SelectItem value="History">History</SelectItem>
                          <SelectItem value="Arts">Arts</SelectItem>
                          <SelectItem value="Business">Business</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid gap-3">
                    <Label
                      htmlFor="ddc"
                      className="text-sm font-semibold text-gray-700"
                    >
                      DDC Classification
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Input
                        id="ddc"
                        placeholder="004.0"
                        value={bookFormData.ddc}
                        onChange={(e) =>
                          handleBookInputChange("ddc", e.target.value)
                        }
                        className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                    {!validateDDC(bookFormData.ddc) && bookFormData.ddc && (
                      <p className="text-xs text-red-500 mt-1">
                        Invalid DDC format. Please use 1-3 digits.
                      </p>
                    )}
                    {validateDDC(bookFormData.ddc) && bookFormData.ddc && (
                      <p className="text-xs text-green-500 mt-1">
                        ✓ Valid DDC format
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="grid gap-3">
                    <Label
                      htmlFor="location"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Shelf Location
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Input
                        id="location"
                        placeholder="e.g., CS-001-A, MATH-205-B, LIT-101-C"
                        value={bookFormData.location}
                        onChange={(e) =>
                          handleBookInputChange("location", e.target.value)
                        }
                        className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3">
                    <Label
                      htmlFor="copies"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Number of Copies
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Input
                        id="copies"
                        placeholder="1"
                        type="number"
                        min="1"
                        value={bookFormData.copies}
                        onChange={(e) =>
                          handleBookInputChange("copies", e.target.value)
                        }
                        className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleAddBook}>Add Book</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search books by title, author, ISBN, or call number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            {activeTab === "copies" && (
              <>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="borrowed">Borrowed</SelectItem>
                    <SelectItem value="reserved">Reserved</SelectItem>
                    <SelectItem value="lost">Lost</SelectItem>
                    <SelectItem value="damaged">Damaged</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={conditionFilter}
                  onValueChange={setConditionFilter}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by condition" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Conditions</SelectItem>
                    <SelectItem value="excellent">Excellent</SelectItem>
                    <SelectItem value="good">Good</SelectItem>
                    <SelectItem value="fair">Fair</SelectItem>
                    <SelectItem value="poor">Poor</SelectItem>
                    <SelectItem value="damaged">Damaged</SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tabs for Books and Copies */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="books" className="flex items-center">
            <BookOpen className="w-4 h-4 mr-2" />
            Books ({books.length})
          </TabsTrigger>
          <TabsTrigger value="copies" className="flex items-center">
            <Copy className="w-4 h-4 mr-2" />
            Copies ({bookCopies.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="books">
          <div className="bg-white rounded-lg shadow">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Book ID</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Author</TableHead>
                  <TableHead>ISBN</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Total Copies</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>QR Code</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBooks.map((book) => (
                  <TableRow key={book.id}>
                    <TableCell className="font-medium">{book.id}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{book.title}</div>
                        {book.subtitle && (
                          <div className="text-sm text-gray-600">
                            {book.subtitle}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{book.author}</TableCell>
                    <TableCell>{book.isbn}</TableCell>
                    <TableCell>{book.category}</TableCell>
                    <TableCell>{book.totalCopies}</TableCell>
                    <TableCell>
                      <span
                        className={
                          book.availableCopies > 0
                            ? "text-green-600 font-medium"
                            : "text-red-600 font-medium"
                        }
                      >
                        {book.availableCopies}
                      </span>
                    </TableCell>
                    <TableCell>{book.shelfLocation}</TableCell>
                    <TableCell>
                      <div className="text-xs text-gray-500">
                        QR codes for individual copies
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          {...({ variant: "ghost", size: "sm" } as any)}
                          onClick={() => {
                            setSelectedBook(book);
                            setIsViewBookDialogOpen(true);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          {...({ variant: "ghost", size: "sm" } as any)}
                          onClick={() => openEditBookDialog(book)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          {...({ variant: "ghost", size: "sm" } as any)}
                          onClick={() => {
                            setSelectedBook(book);
                            setCopyFormData({
                              condition: "GOOD",
                              status: "AVAILABLE",
                              location: book.shelfLocation,
                              userId: "",
                              dueDate: "",
                            });
                            setIsAddCopyDialogOpen(true);
                          }}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                        <DeleteBookButton book={book} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="copies">
          <div className="bg-white rounded-lg shadow">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Copy ID</TableHead>
                  <TableHead>Book Title</TableHead>
                  <TableHead>Copy #</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Current Borrower</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCopies.map((copy) => {
                  const book = books.find((b) => b.id === copy.bookId);
                  return (
                    <TableRow key={copy.id}>
                      <TableCell className="font-medium">{copy.id}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{book?.title}</div>
                          <div className="text-sm text-gray-600">
                            {book?.author}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>#{copy.copyNumber}</TableCell>
                      <TableCell>{getConditionBadge(copy.condition)}</TableCell>
                      <TableCell>{getStatusBadge(copy.status)}</TableCell>
                      <TableCell>
                        {copy.borrowerName ? (
                          <div>
                            <div className="font-medium">
                              {copy.borrowerName}
                            </div>
                            <div className="text-sm text-gray-600">
                              {copy.borrowerId}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {copy.dueDate ? (
                          <span
                            className={
                              new Date(copy.dueDate) < new Date()
                                ? "text-red-600 font-medium"
                                : ""
                            }
                          >
                            {copy.dueDate}
                          </span>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </TableCell>
                      <TableCell>{copy.location}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <QRCode
                            bookId={copy.bookId}
                            isbn={book?.isbn || ""}
                            bookCopyId={copy.id}
                            title={book?.title}
                            copyNumber={copy.copyNumber}
                            size={30}
                            showActions={false}
                            className="inline-block"
                          />
                          <Button
                            {...({ variant: "ghost", size: "sm" } as any)}
                            onClick={() => openEditCopyDialog(copy)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                {...({ variant: "ghost", size: "sm" } as any)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Archive Copy
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to archive this book
                                  copy? The copy will be marked as lost and
                                  removed from circulation.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteCopy(copy)}
                                >
                                  Archive Copy
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Book Dialog */}
      <Dialog
        open={isEditBookDialogOpen}
        onOpenChange={setIsEditBookDialogOpen}
      >
        <DialogContent className="sm:max-w-[980px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Book</DialogTitle>
            <DialogDescription>Update book information.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-3">
                <Label
                  htmlFor="isbn"
                  className="text-sm font-semibold text-gray-700"
                >
                  ISBN
                </Label>
                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                  <Input
                    id="isbn"
                    placeholder="978-0-123456-78-9"
                    value={bookFormData.isbn}
                    onChange={(e) => {
                      const value = e.target.value;
                      handleBookInputChange("isbn", value);
                      // Auto-format ISBN as user types
                      if (value.length >= 10) {
                        const formatted = formatISBN(value);
                        if (formatted !== value) {
                          // Update with formatted version
                          setTimeout(() => {
                            setBookFormData((prev) => ({
                              ...prev,
                              isbn: formatted,
                            }));
                          }, 100);
                        }
                      }
                    }}
                    className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>
                {!validateISBN(bookFormData.isbn) && bookFormData.isbn && (
                  <p className="text-xs text-red-500 mt-1">
                    Invalid ISBN format. Please use 10 or 13 digits.
                  </p>
                )}
                {validateISBN(bookFormData.isbn) && bookFormData.isbn && (
                  <p className="text-xs text-green-500 mt-1">
                    ✓ Valid ISBN format
                  </p>
                )}
              </div>
              <div className="grid gap-3">
                <Label
                  htmlFor="callNumber"
                  className="text-sm font-semibold text-gray-700"
                >
                  Call Number
                </Label>
                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                  <Input
                    id="callNumber"
                    placeholder="004.0 SMI"
                    value={bookFormData.callNumber}
                    onChange={(e) =>
                      handleBookInputChange("callNumber", e.target.value)
                    }
                    className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              <Label
                htmlFor="title"
                className="text-sm font-semibold text-gray-700"
              >
                Title
              </Label>
              <div className="border border-gray-200 rounded-lg p-3 bg-white">
                <Input
                  id="title"
                  placeholder="Enter book title"
                  value={bookFormData.title}
                  onChange={(e) =>
                    handleBookInputChange("title", e.target.value)
                  }
                  className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </div>
            </div>

            <div className="grid gap-3">
              <Label
                htmlFor="subtitle"
                className="text-sm font-semibold text-gray-700"
              >
                Subtitle
              </Label>
              <div className="border border-gray-200 rounded-lg p-3 bg-white">
                <Input
                  id="subtitle"
                  placeholder="Enter subtitle (optional)"
                  value={bookFormData.subtitle}
                  onChange={(e) =>
                    handleBookInputChange("subtitle", e.target.value)
                  }
                  className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </div>
            </div>

            <div className="flex gap-6 items-start">
              <div className="flex-1 grid gap-3">
                <Label
                  htmlFor="author"
                  className="text-sm font-semibold text-gray-700"
                >
                  Author(s)
                </Label>

                {/* Author Input Container */}
                <div className="space-y-3">
                  {bookFormData.authors.map((author, index) => (
                    <div
                      key={index}
                      className="border border-gray-200 rounded-lg p-4 bg-gray-50/50"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-gray-600">
                          Author {index + 1}
                        </span>
                        {bookFormData.authors.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeAuthor(index)}
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-2">
                          <Label
                            htmlFor={`firstName-${index}`}
                            className="text-xs font-medium text-gray-600"
                          >
                            First Name *
                          </Label>
                          <Input
                            id={`firstName-${index}`}
                            placeholder="e.g., John"
                            value={author.firstName}
                            onChange={(e) =>
                              updateAuthor(index, "firstName", e.target.value)
                            }
                            className="h-9 text-sm"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label
                            htmlFor={`middleInitial-${index}`}
                            className="text-xs font-medium text-gray-600"
                          >
                            Middle Initial
                          </Label>
                          <Input
                            id={`middleInitial-${index}`}
                            placeholder="e.g., A"
                            value={author.middleInitial}
                            onChange={(e) => {
                              const value = e.target.value.toUpperCase();
                              if (value.length <= 1) {
                                updateAuthor(index, "middleInitial", value);
                              }
                            }}
                            className="h-9 text-sm text-center"
                            maxLength={1}
                          />
                          {!validateMiddleInitial(author.middleInitial) &&
                            author.middleInitial && (
                              <p className="text-xs text-red-500">
                                Single letter only
                              </p>
                            )}
                        </div>

                        <div className="space-y-2">
                          <Label
                            htmlFor={`lastName-${index}`}
                            className="text-xs font-medium text-gray-600"
                          >
                            Last Name *
                          </Label>
                          <Input
                            id={`lastName-${index}`}
                            placeholder="e.g., Smith"
                            value={author.lastName}
                            onChange={(e) =>
                              updateAuthor(index, "lastName", e.target.value)
                            }
                            className="h-9 text-sm"
                          />
                        </div>
                      </div>

                      {/* Preview */}
                      {author.firstName ||
                      author.middleInitial ||
                      author.lastName ? (
                        <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded-md">
                          <p className="text-xs text-blue-700">
                            <span className="font-medium">Preview:</span>{" "}
                            {[
                              author.firstName,
                              author.middleInitial,
                              author.lastName,
                            ]
                              .filter(Boolean)
                              .join(" ")}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ))}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addAuthor}
                    className="w-full h-10 border-dashed border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Another Author
                  </Button>
                </div>
              </div>
              <div className="w-80 grid gap-3 self-start">
                <Label
                  htmlFor="publisher"
                  className="text-sm font-semibold text-gray-700"
                >
                  Publisher
                </Label>
                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                  <Input
                    id="publisher"
                    placeholder="Enter publisher"
                    value={bookFormData.publisher}
                    onChange={(e) =>
                      handleBookInputChange("publisher", e.target.value)
                    }
                    className="border-0 p-0 h-9 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
              <div className="grid gap-3">
                <Label
                  htmlFor="year"
                  className="text-sm font-semibold text-gray-700"
                >
                  Publication Year
                </Label>
                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                  <Select
                    value={bookFormData.year}
                    onValueChange={(value: string) =>
                      handleBookInputChange("year", value)
                    }
                  >
                    <SelectTrigger className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0">
                      <SelectValue placeholder="Select year" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 2024 - 1900 + 1 }, (_, i) => (
                        <SelectItem key={1900 + i} value={`${1900 + i}`}>
                          {1900 + i}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-3">
                <Label
                  htmlFor="edition"
                  className="text-sm font-semibold text-gray-700"
                >
                  Edition
                </Label>
                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                  <Input
                    id="edition"
                    placeholder="1st Edition"
                    value={bookFormData.edition}
                    onChange={(e) =>
                      handleBookInputChange("edition", e.target.value)
                    }
                    className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>
              </div>
              <div className="grid gap-3">
                <Label
                  htmlFor="pages"
                  className="text-sm font-semibold text-gray-700"
                >
                  No. of Pages
                </Label>
                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                  <Input
                    id="pages"
                    placeholder="300"
                    type="number"
                    value={bookFormData.pages}
                    onChange={(e) =>
                      handleBookInputChange("pages", e.target.value)
                    }
                    className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="grid gap-3">
                <Label
                  htmlFor="category"
                  className="text-sm font-semibold text-gray-700"
                >
                  Category/Genre
                </Label>
                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                  <Select
                    value={bookFormData.category}
                    onValueChange={(value: string) =>
                      handleBookInputChange("category", value)
                    }
                  >
                    <SelectTrigger className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Computer Science">
                        Computer Science
                      </SelectItem>
                      <SelectItem value="Mathematics">Mathematics</SelectItem>
                      <SelectItem value="Literature">Literature</SelectItem>
                      <SelectItem value="Science">Science</SelectItem>
                      <SelectItem value="History">History</SelectItem>
                      <SelectItem value="Arts">Arts</SelectItem>
                      <SelectItem value="Business">Business</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-3">
                <Label
                  htmlFor="ddc"
                  className="text-sm font-semibold text-gray-700"
                >
                  DDC Classification
                </Label>
                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                  <Input
                    id="ddc"
                    placeholder="004.0"
                    value={bookFormData.ddc}
                    onChange={(e) =>
                      handleBookInputChange("ddc", e.target.value)
                    }
                    className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>
                {!validateDDC(bookFormData.ddc) && bookFormData.ddc && (
                  <p className="text-xs text-red-500 mt-1">
                    Invalid DDC format. Please use 1-3 digits.
                  </p>
                )}
                {validateDDC(bookFormData.ddc) && bookFormData.ddc && (
                  <p className="text-xs text-green-500 mt-1">
                    ✓ Valid DDC format
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3">
              <Label
                htmlFor="location"
                className="text-sm font-semibold text-gray-700"
              >
                Shelf Location
              </Label>
              <div className="border border-gray-200 rounded-lg p-3 bg-white">
                <Input
                  id="location"
                  placeholder="CS-001-A"
                  value={bookFormData.location}
                  onChange={(e) =>
                    handleBookInputChange("location", e.target.value)
                  }
                  className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleEditBook}>Update Book</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Book Dialog */}
      <Dialog
        open={isViewBookDialogOpen}
        onOpenChange={setIsViewBookDialogOpen}
      >
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span className="text-xl font-bold text-gray-900">
                Book Details
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsViewBookDialogOpen(false)}
                className="ml-2"
              >
                Close
              </Button>
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              Complete book information and copy details
            </DialogDescription>
          </DialogHeader>
          {selectedBook && (
            <div className="space-y-6 py-4">
              {/* Book Title Section */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-100">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  {selectedBook.title}
                </h2>
                {selectedBook.subtitle && (
                  <p className="text-lg text-gray-700 mb-4">
                    {selectedBook.subtitle}
                  </p>
                )}
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span className="font-medium">By: {selectedBook.author}</span>
                  <span>•</span>
                  <span>
                    {selectedBook.publisher} ({selectedBook.year})
                  </span>
                </div>
              </div>

              {/* Basic Information */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  Basic Information
                </h3>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Book ID
                    </Label>
                    <div className="text-sm font-mono bg-gray-50 p-2 rounded border">
                      {selectedBook.id}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      ISBN
                    </Label>
                    <div className="text-sm font-mono bg-gray-50 p-2 rounded border">
                      {selectedBook.isbn}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Edition
                    </Label>
                    <div className="text-sm bg-gray-50 p-2 rounded border">
                      {selectedBook.edition}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Pages
                    </Label>
                    <div className="text-sm bg-gray-50 p-2 rounded border">
                      {selectedBook.pages}
                    </div>
                  </div>
                </div>
              </div>

              {/* Classification Information */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-green-600" />
                  Classification & Location
                </h3>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Category
                    </Label>
                    <div className="text-sm bg-gray-50 p-2 rounded border">
                      {selectedBook.category}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      DDC Classification
                    </Label>
                    <div className="text-sm font-mono bg-gray-50 p-2 rounded border">
                      {selectedBook.ddcClassification}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Call Number
                    </Label>
                    <div className="text-sm font-mono bg-gray-50 p-2 rounded border">
                      {selectedBook.callNumber}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Shelf Location
                    </Label>
                    <div className="text-sm bg-gray-50 p-2 rounded border">
                      {selectedBook.shelfLocation}
                    </div>
                  </div>
                </div>
              </div>

              {/* Availability Information */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Copy className="w-5 h-5 text-orange-600" />
                  Availability Status
                </h3>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Total Copies
                    </Label>
                    <div className="text-lg font-bold text-gray-900 bg-blue-50 p-2 rounded border text-center">
                      {selectedBook.totalCopies}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Available Copies
                    </Label>
                    <div
                      className={`text-lg font-bold p-2 rounded border text-center ${
                        selectedBook.availableCopies > 0
                          ? "text-green-700 bg-green-50"
                          : "text-red-700 bg-red-50"
                      }`}
                    >
                      {selectedBook.availableCopies}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Borrowed Copies
                    </Label>
                    <div className="text-lg font-bold text-orange-700 bg-orange-50 p-2 rounded border text-center">
                      {selectedBook.totalCopies - selectedBook.availableCopies}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-700">
                      Date Added
                    </Label>
                    <div className="text-sm bg-gray-50 p-2 rounded border">
                      {new Date(selectedBook.dateAdded).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* QR Codes Section */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-purple-600" />
                  QR Codes for Copies
                </h3>
                <div className="mt-2 space-y-4">
                  {selectedBook.copies && selectedBook.copies.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedBook.copies.slice(0, 4).map((copy) => (
                        <div key={copy.id} className="flex justify-center">
                          <QRCode
                            bookId={selectedBook.id}
                            isbn={selectedBook.isbn}
                            bookCopyId={copy.id}
                            title={selectedBook.title}
                            copyNumber={copy.copyNumber}
                            size={120}
                            showActions={false}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-gray-500 py-4">
                      No copies available for QR code generation
                    </div>
                  )}
                  {selectedBook.copies && selectedBook.copies.length > 4 && (
                    <div className="text-center text-sm text-gray-500">
                      Showing first 4 copies. Use batch print for all copies.
                    </div>
                  )}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">
                  Copies Information
                </Label>
                <div className="mt-2 space-y-3">
                  {(bookCopies || [])
                    .filter((c) => c.bookId === selectedBook.id)
                    .map((copy) => (
                      <div
                        key={copy.id}
                        className="p-3 bg-gray-50 rounded-lg border"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="text-sm font-medium">
                              Copy #{copy.copyNumber}
                            </span>
                            <div className="text-xs text-gray-500 mt-1">
                              Acquired:{" "}
                              {new Date(copy.dateAcquired).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            {getConditionBadge(copy.condition)}
                            {getStatusBadge(copy.status)}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="font-medium">Location:</span>{" "}
                            {copy.location}
                          </div>
                          <div>
                            <span className="font-medium">Last Updated:</span>{" "}
                            {new Date(copy.lastUpdated).toLocaleDateString()}
                          </div>
                        </div>

                        {copy.borrowerId && (
                          <div className="mt-2 p-2 bg-blue-50 rounded text-xs">
                            <span className="font-medium">
                              Currently borrowed by:
                            </span>{" "}
                            {copy.borrowerName}
                            {copy.dueDate && (
                              <span className="ml-2 text-red-600">
                                Due:{" "}
                                {new Date(copy.dueDate).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex justify-center mt-3">
                          <div data-copy-id={copy.id}>
                            <QRCode
                              bookId={selectedBook.id}
                              isbn={selectedBook.isbn}
                              bookCopyId={copy.id}
                              title={selectedBook.title}
                              copyNumber={copy.copyNumber}
                              size={100}
                              showActions={true}
                            />
                          </div>
                        </div>

                        {/* Copy Actions */}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="flex justify-between">
            <div className="flex space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsViewBookDialogOpen(false);
                  if (selectedBook) {
                    openEditBookDialog(selectedBook);
                  }
                }}
              >
                Edit Book
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setIsViewBookDialogOpen(false);
                  setCopyFormData({
                    condition: "GOOD",
                    status: "AVAILABLE",
                    location: selectedBook?.shelfLocation || "",
                    userId: "",
                    dueDate: "",
                  });
                  setIsAddCopyDialogOpen(true);
                }}
              >
                Add Copy
              </Button>
            </div>
            <Button onClick={() => setIsViewBookDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Copy Dialog */}
      <Dialog open={isAddCopyDialogOpen} onOpenChange={setIsAddCopyDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Add New Copy</DialogTitle>
            <DialogDescription>
              Add a new copy for "{selectedBook?.title}"
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="condition">Condition</Label>
              <Select
                value={copyFormData.condition}
                onValueChange={(value: string) =>
                  handleCopyInputChange("condition", value)
                }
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

            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={copyFormData.status}
                onValueChange={(value: string) =>
                  handleCopyInputChange("status", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVAILABLE">Available</SelectItem>
                  <SelectItem value="BORROWED">Borrowed</SelectItem>
                  <SelectItem value="RESERVED">Reserved</SelectItem>
                  <SelectItem value="LOST">Lost</SelectItem>
                  <SelectItem value="DAMAGED">Damaged</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                placeholder={selectedBook?.shelfLocation || "Enter location"}
                value={copyFormData.location}
                onChange={(e) =>
                  handleCopyInputChange("location", e.target.value)
                }
              />
            </div>

            {/* User selection for borrowed/reserved status */}
            {(copyFormData.status === "BORROWED" ||
              copyFormData.status === "RESERVED") && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="userId">Select User</Label>
                  <Select
                    value={copyFormData.userId}
                    onValueChange={(value: string) =>
                      handleCopyInputChange("userId", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select user" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.firstName} {user.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {copyFormData.status === "BORROWED" && (
                  <div className="grid gap-2">
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      value={copyFormData.dueDate}
                      onChange={(e) =>
                        handleCopyInputChange("dueDate", e.target.value)
                      }
                    />
                  </div>
                )}
              </>
            )}
          </div>
          <DialogFooter>
            <Button onClick={handleAddCopy}>Add Copy</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Copy Dialog */}
      <Dialog
        open={isEditCopyDialogOpen}
        onOpenChange={setIsEditCopyDialogOpen}
      >
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Edit Copy</DialogTitle>
            <DialogDescription>
              Update copy information for {selectedCopy?.id}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="condition">Condition</Label>
              <Select
                value={copyFormData.condition}
                onValueChange={(value: string) =>
                  handleCopyInputChange("condition", value)
                }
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

            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={copyFormData.status}
                onValueChange={(value: string) =>
                  handleCopyInputChange("status", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVAILABLE">Available</SelectItem>
                  <SelectItem value="BORROWED">Borrowed</SelectItem>
                  <SelectItem value="RESERVED">Reserved</SelectItem>
                  <SelectItem value="LOST">Lost</SelectItem>
                  <SelectItem value="DAMAGED">Damaged</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                placeholder="Enter location"
                value={copyFormData.location}
                onChange={(e) =>
                  handleCopyInputChange("location", e.target.value)
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleEditCopy}>Update Copy</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Removed Books Dialog */}
      <Dialog open={showRemovedBooks} onOpenChange={setShowRemovedBooks}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Removed Books</DialogTitle>
            <DialogDescription>
              Books that have been removed from the inventory
            </DialogDescription>
          </DialogHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book ID</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>Removal Reason</TableHead>
                <TableHead>Removal Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(removedBooks || []).map((book) => (
                <TableRow key={book.id}>
                  <TableCell>{book.id}</TableCell>
                  <TableCell>{book.title}</TableCell>
                  <TableCell>{book.author}</TableCell>
                  <TableCell>{book.removalReason}</TableCell>
                  <TableCell>{book.removalDate}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
      </Dialog>

      {/* Archived Books Dialog */}
      <Dialog open={showArchivedBooks} onOpenChange={setShowArchivedBooks}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Archived Books</DialogTitle>
            <DialogDescription>
              Books that have been archived and can be recovered or permanently
              deleted
            </DialogDescription>
          </DialogHeader>

          {/* Date Filter */}
          <div className="flex items-center space-x-4 mb-4">
            <div className="flex items-center space-x-2">
              <Label htmlFor="archiveDateFilter">Filter by Date:</Label>
              <Input
                id="archiveDateFilter"
                type="date"
                value={archiveDateFilter}
                onChange={(e) => setArchiveDateFilter(e.target.value)}
                className="w-40"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setArchiveDateFilter("")}
            >
              Clear Filter
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book ID</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>ISBN</TableHead>
                <TableHead>Removal Reason</TableHead>
                <TableHead>Removal Date</TableHead>
                <TableHead>Archived By</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(archivedBooks || [])
                .filter((book) => {
                  if (!archiveDateFilter) return true;
                  const deletionDate = book.deletionDate
                    ? new Date(book.deletionDate).toISOString().split("T")[0]
                    : null;
                  return deletionDate === archiveDateFilter;
                })
                .map((book) => (
                  <TableRow key={book.id}>
                    <TableCell className="font-mono text-sm">
                      {book.id}
                    </TableCell>
                    <TableCell className="font-medium">{book.title}</TableCell>
                    <TableCell>{book.author}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {book.isbn}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {book.deletionReason || "No reason provided"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {book.deletionDate
                        ? new Date(book.deletionDate).toLocaleDateString()
                        : "Unknown"}
                    </TableCell>
                    <TableCell className="text-sm">System</TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRecoverBook(book)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Restore
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handlePermanentlyDeleteBook(book)}
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>

          {archivedBooks.length === 0 && (
            <div className="text-center text-gray-500 py-8">
              No archived books found
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
