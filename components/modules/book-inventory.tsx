"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  QrCode,
  Filter,
  BookOpen,
  MapPin,
  Calendar,
  History,
  Loader2,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { QRCode } from "@/components/ui/qr-code";
import { BatchQRPrinter } from "@/components/ui/batch-qr-printer";
import { toTitleCase, formatAuthorName, toSentenceCase } from "@/lib/qr-utils";

// REQ012: Store and manage comprehensive book information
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
  ddcClassification: string; // REQ012: DDC classification
  callNumber: string;
  shelfLocation: string; // REQ012: shelf location
  shelfLocationPrefix?: string; // NEW: Shelf location prefix (Fi, Fi/HS, Fi/E, Fi/K, Fi/senH)
  courseProgram?: string; // NEW: Course program (BEED, BSED, etc.)
  isBorrowable?: boolean; // NEW: Whether book can be borrowed (false for reference)
  pages: number;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED"; // REQ012: condition
  availabilityStatus:
    | "AVAILABLE"
    | "BORROWED"
    | "RESERVED"
    | "LOST"
    | "DAMAGED"; // REQ014: real-time availability
  qrCode: string; // REQ013: unique QR codes
  dateAdded: string;
  totalCopies: number;
  availableCopies: number;
  copies: BookCopy[];
  conditionHistory?: ConditionChange[]; // REQ015: historical records of condition changes
  deletionReason?: string; // REQ019: deletion reason documentation
  deletionDate?: string; // Date when book was deleted/archived
}

interface BookCopy {
  id: string;
  bookId: string;
  copyNumber: number;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  status: "AVAILABLE" | "BORROWED" | "RESERVED" | "LOST" | "DAMAGED";
  location: string;
  dateAcquired: string;
  lastUpdated: string;
  qr?: string;
  conditionHistory?: ConditionChange[];
  borrowerName?: string;
  dueDate?: string;
}

// REQ015: Historical records of book condition changes
interface ConditionChange {
  date: string;
  previousCondition: string;
  newCondition: string;
  reason: string;
  librarianId: string;
  copyNumber?: number; // Added for copy-specific history
}

export function BookInventory() {
  const [books, setBooks] = useState<Book[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [ddcFilter, setDdcFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isConditionDialogOpen, setIsConditionDialogOpen] = useState(false);
  const [isCopiesDialogOpen, setIsCopiesDialogOpen] = useState(false);
  const [deletionReason, setDeletionReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [archivedBooks, setArchivedBooks] = useState<Book[]>([]);
  const [showArchive, setShowArchive] = useState(false);
  const [archiveDateFilter, setArchiveDateFilter] = useState("");
  const [activeTab, setActiveTab] = useState("active");
  const [isConditionUpdating, setIsConditionUpdating] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    isbn: "",
    title: "",
    subtitle: "",
    author: "",
    publisher: "",
    year: "",
    edition: "",
    category: "",
    ddcClassification: "",
    callNumber: "",
    shelfLocation: "",
    shelfLocationPrefix: "Fi",
    courseProgram: "",
    isBorrowable: true,
    pages: "",
    condition: "GOOD" as Book["condition"],
  });

  // Condition change form
  const [conditionData, setConditionData] = useState({
    newCondition: "" as Book["condition"] | "",
    reason: "",
  });

  // Fetch books from API
  const fetchBooks = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/books");
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch books");
      }
      const data = await response.json();

      // Handle different API response structures
      let books = [];
      if (data && Array.isArray(data)) {
        books = data;
      } else if (data && data.data && Array.isArray(data.data)) {
        books = data.data;
      } else if (
        data &&
        data.data &&
        data.data.books &&
        Array.isArray(data.data.books)
      ) {
        books = data.data.books;
      } else {
        console.warn("Unexpected books API response structure:", data);
        books = [];
      }

      console.log("Regular books fetched:", books.length, "books");
      setBooks(books);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch books");
      console.error("Error fetching books:", err);
    } finally {
      setLoading(false);
    }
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

      // Handle different API response structures
      let archivedBooks = [];
      if (data && Array.isArray(data)) {
        archivedBooks = data;
      } else if (data && data.data && Array.isArray(data.data)) {
        archivedBooks = data.data;
      } else if (
        data &&
        data.data &&
        data.data.books &&
        Array.isArray(data.data.books)
      ) {
        archivedBooks = data.data.books;
      } else {
        console.warn("Unexpected archived books API response structure:", data);
        archivedBooks = [];
      }

      console.log("Archived books fetched:", archivedBooks.length, "books");
      setArchivedBooks(archivedBooks);
    } catch (err) {
      console.error("Error fetching archived books:", err);
      setArchivedBooks([]); // Ensure it's empty on error
    }
  };

  useEffect(() => {
    fetchBooks();
    fetchArchivedBooks();
  }, []);

  const resetForm = () => {
    setFormData({
      isbn: "",
      title: "",
      subtitle: "",
      author: "",
      publisher: "",
      year: "",
      edition: "",
      category: "",
      ddcClassification: "",
      callNumber: "",
      shelfLocation: "",
      shelfLocationPrefix: "Fi",
      courseProgram: "",
      isBorrowable: true,
      pages: "",
      condition: "GOOD",
    });
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    let formattedValue = value;

    // Apply proper formatting based on field type
    if (typeof value === "string") {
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
          formattedValue = toSentenceCase(value);
          break;
        default:
          formattedValue = value;
      }
    }

    setFormData((prev) => ({ ...prev, [field]: formattedValue }));
  };

  // REQ016: Add new book entries
  const handleAdd = async () => {
    try {
      const response = await fetch("/api/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to add book");
      }

      const newBook = await response.json();

      // Refresh the entire data to ensure consistency
      await fetchBooks();

      setIsAddDialogOpen(false);
      resetForm();
      toast({
        title: "Success",
        description: `Book "${newBook.title}" added successfully with QR code ${newBook.qrCode}.`,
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

  // REQ018: Update existing book information
  const handleEdit = async () => {
    if (!selectedBook) return;

    try {
      const response = await fetch(`/api/books/${selectedBook.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update book");
      }

      const updatedBook = await response.json();
      setBooks((prev) =>
        prev.map((book) => (book.id === selectedBook.id ? updatedBook : book))
      );
      setIsEditDialogOpen(false);
      setSelectedBook(null);
      resetForm();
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

  // REQ015: Update book condition with historical tracking
  const handleConditionChange = async () => {
    if (!selectedBook || !conditionData.newCondition || !conditionData.reason) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (isConditionUpdating) return;

    setIsConditionUpdating(true);
    try {
      const response = await fetch(`/api/books/${selectedBook.id}/condition`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          newCondition: conditionData.newCondition,
          reason: conditionData.reason,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update condition");
      }

      const updatedBook = await response.json();
      setBooks((prev) =>
        prev.map((book) => (book.id === selectedBook.id ? updatedBook : book))
      );
      setIsConditionDialogOpen(false);
      setSelectedBook(null);
      setConditionData({ newCondition: "", reason: "" });
      toast({
        title: "Success",
        description: "Book condition updated successfully.",
      });
    } catch (error) {
      console.error("Error updating condition:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update condition",
        variant: "destructive",
      });
    } finally {
      setIsConditionUpdating(false);
    }
  };

  // REQ019: Delete books with reason documentation
  const handleDelete = async (book: Book) => {
    if (!deletionReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for deletion.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/books/${book.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason: deletionReason }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete book");
      }

      // Refresh both active and archived books to ensure consistency
      await fetchBooks();
      await fetchArchivedBooks();
      setDeletionReason("");

      toast({
        title: "Success",
        description: `Book "${book.title}" moved to archive. Reason: ${deletionReason}`,
      });
    } catch (error) {
      console.error("Error deleting book:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to delete book",
        variant: "destructive",
      });
    }
  };

  // Restore archived book
  const handleRestoreBook = async (book: Book) => {
    try {
      const response = await fetch(`/api/books/${book.id}/restore`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to restore book");
      }

      // Refresh both active and archived books to ensure consistency
      await fetchBooks();
      await fetchArchivedBooks();

      toast({
        title: "Success",
        description: `Book "${book.title}" has been restored successfully.`,
      });
    } catch (error) {
      console.error("Error restoring book:", error);
      toast({
        title: "Error",
        description: "Failed to restore book",
        variant: "destructive",
      });
    }
  };

  // Permanently delete archived book
  const handlePermanentDelete = async (book: Book) => {
    try {
      const response = await fetch(`/api/books/${book.id}/permanent-delete`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to permanently delete book");
      }

      // Refresh archived books to ensure consistency
      await fetchArchivedBooks();

      toast({
        title: "Success",
        description: `Book "${book.title}" has been permanently deleted.`,
      });
    } catch (error) {
      console.error("Error permanently deleting book:", error);
      toast({
        title: "Error",
        description: "Failed to permanently delete book",
        variant: "destructive",
      });
    }
  };

  // REQ017: View book details
  const openViewDialog = (book: Book) => {
    setSelectedBook(book);
    setIsViewDialogOpen(true);
  };

  const openEditDialog = (book: Book) => {
    setSelectedBook(book);
    setFormData({
      isbn: book.isbn,
      title: book.title,
      subtitle: book.subtitle || "",
      author: book.author,
      publisher: book.publisher,
      year: book.year,
      edition: book.edition,
      category: book.category,
      ddcClassification: book.ddcClassification,
      callNumber: book.callNumber,
      shelfLocation: book.shelfLocation,
      shelfLocationPrefix: book.shelfLocationPrefix || "Fi",
      courseProgram: book.courseProgram || "",
      isBorrowable: book.isBorrowable !== false,
      pages: book.pages.toString(),
      condition: book.condition,
    });
    setIsEditDialogOpen(true);
  };

  const openConditionDialog = (book: Book) => {
    setSelectedBook(book);
    setConditionData({ newCondition: "", reason: "" });
    setIsConditionDialogOpen(true);
  };

  const openCopiesDialog = (book: Book) => {
    setSelectedBook(book);
    setIsCopiesDialogOpen(true);
  };

  // REQ020 & REQ021: Search and filter functionality
  const filteredBooks = (Array.isArray(books) ? books : []).filter((book) => {
    if (!book || typeof book !== "object") return false;

    const matchesSearch =
      searchTerm === "" ||
      (book.title &&
        book.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (book.author &&
        book.author.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (book.isbn && book.isbn.includes(searchTerm)) ||
      (book.callNumber &&
        book.callNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (book.id && book.id.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDDC =
      ddcFilter === "all" ||
      (book.ddcClassification && book.ddcClassification.startsWith(ddcFilter));
    const matchesAvailability =
      availabilityFilter === "all" ||
      (book.availabilityStatus &&
        book.availabilityStatus.toLowerCase() === availabilityFilter);
    const matchesCondition =
      conditionFilter === "all" ||
      (book.condition && book.condition.toLowerCase() === conditionFilter);

    return (
      matchesSearch && matchesDDC && matchesAvailability && matchesCondition
    );
  });

  // Filter archived books
  const filteredArchivedBooks = (
    Array.isArray(archivedBooks) ? archivedBooks : []
  ).filter((book) => {
    if (!book || typeof book !== "object") return false;

    const matchesSearch =
      searchTerm === "" ||
      (book.title &&
        book.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (book.author &&
        book.author.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (book.isbn && book.isbn.includes(searchTerm)) ||
      (book.callNumber &&
        book.callNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (book.id && book.id.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDate =
      archiveDateFilter === "" ||
      (book.deletionDate && book.deletionDate.includes(archiveDateFilter));

    return matchesSearch && matchesDate;
  });

  const getAvailabilityBadge = (status: Book["availabilityStatus"]) => {
    switch (status) {
      case "AVAILABLE":
        return <Badge {...({ variant: "default" } as any)}>Available</Badge>;
      case "BORROWED":
        return <Badge {...({ variant: "secondary" } as any)}>Borrowed</Badge>;
      case "RESERVED":
        return <Badge className="bg-blue-500">Reserved</Badge>;
      case "LOST":
        return <Badge {...({ variant: "destructive" } as any)}>Lost</Badge>;
      case "DAMAGED":
        return <Badge className="bg-orange-500">Damaged</Badge>;
      default:
        return <Badge {...({ variant: "outline" } as any)}>{status}</Badge>;
    }
  };

  const getConditionBadge = (condition: Book["condition"]) => {
    switch (condition) {
      case "EXCELLENT":
        return <Badge {...({ variant: "default" } as any)}>Excellent</Badge>;
      case "GOOD":
        return <Badge {...({ variant: "secondary" } as any)}>Good</Badge>;
      case "FAIR":
        return <Badge {...({ variant: "outline" } as any)}>Fair</Badge>;
      case "POOR":
        return <Badge className="bg-orange-500">Poor</Badge>;
      case "DAMAGED":
        return <Badge {...({ variant: "destructive" } as any)}>Damaged</Badge>;
      default:
        return <Badge {...({ variant: "outline" } as any)}>{condition}</Badge>;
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

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Book Catalog and Inventory
          </h1>
          <p className="text-gray-600">
            Manage library book collection with comprehensive tracking
          </p>
        </div>

        {/* REQ016: Add new book entries */}
        <div className="flex gap-2">
          <BatchQRPrinter
            bookCopies={(Array.isArray(books) ? books : []).flatMap((book) =>
              (book && Array.isArray(book.copies) ? book.copies : []).map(
                (copy) => ({
                  ...copy,
                  book: {
                    id: book.id,
                    title: book.title,
                    author: book.author,
                    isbn: book.isbn,
                  },
                })
              )
            )}
          />
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="w-4 h-4 mr-2" />
                Add Book
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Book</DialogTitle>
                <DialogDescription>
                  Enter comprehensive book information for catalog management.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="isbn">ISBN</Label>
                    <Input
                      id="isbn"
                      placeholder="978-0-123456-78-9"
                      value={formData.isbn}
                      onChange={(e) =>
                        handleInputChange("isbn", e.target.value)
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="callNumber">Call Number</Label>
                    <Input
                      id="callNumber"
                      placeholder="004.0 SMI"
                      value={formData.callNumber}
                      onChange={(e) =>
                        handleInputChange("callNumber", e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g., the art of computer programming"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                  />
                  <p className="text-xs text-gray-500">
                    Enter in any case - will be formatted to proper title case
                  </p>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="subtitle">Subtitle</Label>
                  <Input
                    id="subtitle"
                    placeholder="Enter subtitle (optional)"
                    value={formData.subtitle}
                    onChange={(e) =>
                      handleInputChange("subtitle", e.target.value)
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="author">Author(s)</Label>
                    <Input
                      id="author"
                      placeholder="Enter author names"
                      value={formData.author}
                      onChange={(e) =>
                        handleInputChange("author", e.target.value)
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="publisher">Publisher</Label>
                    <Input
                      id="publisher"
                      placeholder="Enter publisher"
                      value={formData.publisher}
                      onChange={(e) =>
                        handleInputChange("publisher", e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="year">Publication Year</Label>
                    <Input
                      id="year"
                      placeholder="2024"
                      value={formData.year}
                      onChange={(e) =>
                        handleInputChange("year", e.target.value)
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edition">Edition</Label>
                    <Input
                      id="edition"
                      placeholder="1st Edition"
                      value={formData.edition}
                      onChange={(e) =>
                        handleInputChange("edition", e.target.value)
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="pages">No. of Pages</Label>
                    <Input
                      id="pages"
                      placeholder="300"
                      type="number"
                      value={formData.pages}
                      onChange={(e) =>
                        handleInputChange("pages", e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="category">Category/Genre</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value: string) =>
                        handleInputChange("category", value)
                      }
                    >
                      <SelectTrigger>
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
                  <div className="grid gap-2">
                    <Label htmlFor="ddcClassification">
                      DDC Classification
                    </Label>
                    <Input
                      id="ddcClassification"
                      placeholder="004.0"
                      value={formData.ddcClassification}
                      onChange={(e) =>
                        handleInputChange("ddcClassification", e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="shelfLocationPrefix">
                      Shelf Location (Base)
                    </Label>
                    <Select
                      value={formData.shelfLocationPrefix}
                      onValueChange={(value: string) =>
                        handleInputChange("shelfLocationPrefix", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select shelf" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Fi">Fi — College</SelectItem>
                        <SelectItem value="Fi/senH">
                          Fi/senH — Senior High School
                        </SelectItem>
                        <SelectItem value="Fi/HS">
                          Fi/HS — Highschool
                        </SelectItem>
                        <SelectItem value="Fi/E">Fi/E — Elementary</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="shelfLocation">
                      Specification (optional)
                    </Label>
                    <Input
                      id="shelfLocation"
                      placeholder="e.g., A-1-01"
                      value={formData.shelfLocation}
                      onChange={(e) =>
                        handleInputChange("shelfLocation", e.target.value)
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="condition">Initial Condition</Label>
                    <Select
                      value={formData.condition}
                      onValueChange={(value: string) =>
                        handleInputChange("condition", value)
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
                </div>

                {/* New Shelf Location Fields */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="shelfLocationPrefix">
                      Shelf Location Prefix
                    </Label>
                    <Select
                      value={formData.shelfLocationPrefix}
                      onValueChange={(value: string) =>
                        handleInputChange("shelfLocationPrefix", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Fi">College (Fi)</SelectItem>
                        <SelectItem value="Fi/senH">
                          Senior High School (Fi/senH)
                        </SelectItem>
                        <SelectItem value="Fi/HS">
                          High School (Fi/HS)
                        </SelectItem>
                        <SelectItem value="Fi/E">Elementary (Fi/E)</SelectItem>
                        <SelectItem value="Fi/K">
                          Kindergarten (Fi/K)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="courseProgram">Course Program</Label>
                    <Select
                      value={formData.courseProgram}
                      onValueChange={(value: string) =>
                        handleInputChange("courseProgram", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select program" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Not specified</SelectItem>
                        <SelectItem value="BEED">
                          Bachelor of Elementary Education
                        </SelectItem>
                        <SelectItem value="BSED">
                          Bachelor of Secondary Education
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="isBorrowable">Borrowable Status</Label>
                    <Select
                      value={formData.isBorrowable.toString()}
                      onValueChange={(value: string) =>
                        handleInputChange("isBorrowable", value === "true")
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Borrowable</SelectItem>
                        <SelectItem value="false">Reference Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleAdd}>Add Book</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Main Content with Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="active">Active Books</TabsTrigger>
            <TabsTrigger value="archived">Archived Books</TabsTrigger>
          </TabsList>

          {/* Active Books Tab */}
          <TabsContent value="active" className="space-y-6">
            {/* REQ020 & REQ021: Search and Filter */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Filter className="w-5 h-5 mr-2" />
                  Search and Filter Active Books
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <div>
                    <Input
                      placeholder="Search by title, author, ISBN, call number..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  <Select value={ddcFilter} onValueChange={setDdcFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by DDC" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All DDC</SelectItem>
                      <SelectItem value="000">
                        000 - Computer Science
                      </SelectItem>
                      <SelectItem value="100">100 - Philosophy</SelectItem>
                      <SelectItem value="200">200 - Religion</SelectItem>
                      <SelectItem value="300">300 - Social Sciences</SelectItem>
                      <SelectItem value="400">400 - Language</SelectItem>
                      <SelectItem value="500">500 - Pure Sciences</SelectItem>
                      <SelectItem value="600">600 - Technology</SelectItem>
                      <SelectItem value="700">700 - Arts</SelectItem>
                      <SelectItem value="800">800 - Literature</SelectItem>
                      <SelectItem value="900">900 - History</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={availabilityFilter}
                    onValueChange={setAvailabilityFilter}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by availability" />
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
                    <SelectTrigger>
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

                  <Button>
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Active Books Table */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Active Book Catalog</h3>
                  <p className="text-sm text-gray-600">
                    {filteredBooks.length} books found
                  </p>
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book ID</TableHead>
                    <TableHead>Title & Author</TableHead>
                    <TableHead>DDC Classification</TableHead>
                    <TableHead>Call Number</TableHead>
                    <TableHead>Shelf Location</TableHead>
                    <TableHead>Condition</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead>Copies</TableHead>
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
                          <div className="text-sm text-gray-600">
                            {book.author}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {book.ddcClassification}
                          </div>
                          <div className="text-sm text-gray-600">
                            {book.callNumber}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-mono text-sm bg-gray-100 px-2 py-1 rounded border">
                          {book.shelfLocationPrefix || "Fi"}{" "}
                          {book.ddcClassification} {book.callNumber} {book.year}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="text-sm font-medium">
                            {book.shelfLocation}
                          </div>
                          <div className="flex items-center gap-1">
                            <Badge variant="outline" className="text-xs">
                              {book.shelfLocationPrefix || "Fi"}
                            </Badge>
                            <Badge
                              variant={
                                book.isBorrowable !== false
                                  ? "default"
                                  : "destructive"
                              }
                              className="text-xs"
                            >
                              {book.isBorrowable !== false
                                ? "Borrowable"
                                : "Reference"}
                            </Badge>
                          </div>
                          {book.courseProgram && (
                            <div className="text-xs text-gray-500">
                              {book.courseProgram}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{getBookConditionBadge(book)}</TableCell>
                      <TableCell>
                        {getAvailabilityBadge(book.availabilityStatus)}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-2">
                          <div className="text-sm font-medium">
                            {book.totalCopies} total copies
                          </div>
                          <div className="text-xs text-gray-600">
                            {book.availableCopies} available
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openCopiesDialog(book)}
                            className="text-xs"
                          >
                            <QrCode className="w-3 h-3 mr-1" />
                            View Copies
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {/* REQ017: View book details */}
                          <Button
                            {...({ variant: "ghost", size: "sm" } as any)}
                            onClick={() => openViewDialog(book)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          {/* REQ018: Update existing book information */}
                          <Button
                            {...({ variant: "ghost", size: "sm" } as any)}
                            onClick={() => openEditDialog(book)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>

                          {/* REQ015: Update book condition */}
                          <Button
                            {...({ variant: "ghost", size: "sm" } as any)}
                            onClick={() => openConditionDialog(book)}
                          >
                            <Badge
                              {...({ variant: "outline" } as any)}
                              className="cursor-pointer"
                            >
                              Update Condition
                            </Badge>
                          </Button>

                          {/* REQ019: Delete books with reason documentation */}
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
                                  Archive Book
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Please provide a reason for archiving this
                                  book from the active inventory.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <div className="grid gap-2">
                                <Label htmlFor="deletionReason">
                                  Reason for Archiving
                                </Label>
                                <Select
                                  value={deletionReason}
                                  onValueChange={setDeletionReason}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select reason" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Damaged Beyond Repair">
                                      Damaged Beyond Repair
                                    </SelectItem>
                                    <SelectItem value="Lost">Lost</SelectItem>
                                    <SelectItem value="Outdated Information">
                                      Outdated Information
                                    </SelectItem>
                                    <SelectItem value="Duplicate Copy">
                                      Duplicate Copy
                                    </SelectItem>
                                    <SelectItem value="Low Circulation">
                                      Low Circulation
                                    </SelectItem>
                                    <SelectItem value="Space Constraints">
                                      Space Constraints
                                    </SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <AlertDialogFooter>
                                <AlertDialogCancel
                                  onClick={() => setDeletionReason("")}
                                >
                                  Cancel
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(book)}
                                >
                                  Archive Book
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {filteredBooks.length === 0 && (
                <div className="p-8 text-center">
                  <Search className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No active books found
                  </h3>
                  <p className="text-gray-600">
                    Try adjusting your search criteria or filters.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Archived Books Tab */}
          <TabsContent value="archived" className="space-y-6">
            {/* Archive Search and Filter */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Filter className="w-5 h-5 mr-2" />
                  Search and Filter Archived Books
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Input
                      placeholder="Search archived books..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <div>
                    <Input
                      type="date"
                      placeholder="Filter by deletion date"
                      value={archiveDateFilter}
                      onChange={(e) => setArchiveDateFilter(e.target.value)}
                    />
                  </div>
                  <Button>
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Archived Books Table */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Archived Books</h3>
                  <p className="text-sm text-gray-600">
                    {filteredArchivedBooks.length} archived books found
                    {filteredArchivedBooks.length > 0 && (
                      <span className="ml-2 text-xs text-blue-600">
                        (Debug:{" "}
                        {filteredArchivedBooks.map((b) => b.title).join(", ")})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book ID</TableHead>
                    <TableHead>Title & Author</TableHead>
                    <TableHead>Deletion Reason</TableHead>
                    <TableHead>Deletion Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredArchivedBooks.map((book) => (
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
                          <div className="text-sm text-gray-600">
                            {book.author}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {book.deletionReason}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {book.deletionDate
                          ? new Date(book.deletionDate).toLocaleDateString()
                          : "N/A"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            {...({ variant: "ghost", size: "sm" } as any)}
                            onClick={() => handleRestoreBook(book)}
                          >
                            Restore
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                {...({
                                  variant: "destructive",
                                  size: "sm",
                                } as any)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Permanently Delete Book
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. This book will
                                  be permanently removed from the system.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handlePermanentDelete(book)}
                                >
                                  Permanently Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {filteredArchivedBooks.length === 0 && (
                <div className="p-8 text-center">
                  <Trash2 className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No archived books found
                  </h3>
                  <p className="text-gray-600">
                    Books that are archived will appear here.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Edit Dialog - REQ018 */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Book Information</DialogTitle>
              <DialogDescription>
                Update book details in the catalog.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="isbn">ISBN</Label>
                  <Input
                    id="isbn"
                    placeholder="978-0-123456-78-9"
                    value={formData.isbn}
                    onChange={(e) => handleInputChange("isbn", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="callNumber">Call Number</Label>
                  <Input
                    id="callNumber"
                    placeholder="004.0 SMI"
                    value={formData.callNumber}
                    onChange={(e) =>
                      handleInputChange("callNumber", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Enter book title"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="subtitle">Subtitle</Label>
                <Input
                  id="subtitle"
                  placeholder="Enter subtitle (optional)"
                  value={formData.subtitle}
                  onChange={(e) =>
                    handleInputChange("subtitle", e.target.value)
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="author">Author(s)</Label>
                  <Input
                    id="author"
                    placeholder="Enter author names"
                    value={formData.author}
                    onChange={(e) =>
                      handleInputChange("author", e.target.value)
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="publisher">Publisher</Label>
                  <Input
                    id="publisher"
                    placeholder="Enter publisher"
                    value={formData.publisher}
                    onChange={(e) =>
                      handleInputChange("publisher", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="year">Publication Year</Label>
                  <Input
                    id="year"
                    placeholder="2024"
                    value={formData.year}
                    onChange={(e) => handleInputChange("year", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edition">Edition</Label>
                  <Input
                    id="edition"
                    placeholder="1st Edition"
                    value={formData.edition}
                    onChange={(e) =>
                      handleInputChange("edition", e.target.value)
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pages">No. of Pages</Label>
                  <Input
                    id="pages"
                    placeholder="300"
                    type="number"
                    value={formData.pages}
                    onChange={(e) => handleInputChange("pages", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="category">Category/Genre</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value: string) =>
                      handleInputChange("category", value)
                    }
                  >
                    <SelectTrigger>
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
                <div className="grid gap-2">
                  <Label htmlFor="ddcClassification">DDC Classification</Label>
                  <Input
                    id="ddcClassification"
                    placeholder="004.0"
                    value={formData.ddcClassification}
                    onChange={(e) =>
                      handleInputChange("ddcClassification", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="shelfLocation">Shelf Location</Label>
                <Input
                  id="shelfLocation"
                  placeholder="CS-001-A"
                  value={formData.shelfLocation}
                  onChange={(e) =>
                    handleInputChange("shelfLocation", e.target.value)
                  }
                />
              </div>

              {/* New Shelf Location Fields */}
              <div className="grid grid-cols-3 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="shelfLocationPrefix">
                    Shelf Location Prefix
                  </Label>
                  <Select
                    value={formData.shelfLocationPrefix}
                    onValueChange={(value: string) =>
                      handleInputChange("shelfLocationPrefix", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Fi">College (Fi)</SelectItem>
                      <SelectItem value="Fi/senH">
                        Senior High School (Fi/senH)
                      </SelectItem>
                      <SelectItem value="Fi/HS">High School (Fi/HS)</SelectItem>
                      <SelectItem value="Fi/E">Elementary (Fi/E)</SelectItem>
                      <SelectItem value="Fi/K">Kindergarten (Fi/K)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="courseProgram">Course Program</Label>
                  <Select
                    value={formData.courseProgram}
                    onValueChange={(value: string) =>
                      handleInputChange("courseProgram", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select program" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Not specified</SelectItem>
                      <SelectItem value="BEED">
                        Bachelor of Elementary Education
                      </SelectItem>
                      <SelectItem value="BSED">
                        Bachelor of Secondary Education
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="isBorrowable">Borrowable Status</Label>
                  <Select
                    value={formData.isBorrowable.toString()}
                    onValueChange={(value: string) =>
                      handleInputChange("isBorrowable", value === "true")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Borrowable</SelectItem>
                      <SelectItem value="false">Reference Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleEdit}>Update Book</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View Dialog - REQ017 */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">
                Book Details
              </DialogTitle>
              <DialogDescription>
                Complete book information and inventory status
              </DialogDescription>
            </DialogHeader>
            {selectedBook && (
              <div className="space-y-6 py-4">
                {/* Header Section with QR Code */}
                <div className="grid grid-cols-3 gap-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border">
                  <div className="col-span-2">
                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                      {selectedBook.title}
                    </h3>
                    {selectedBook.subtitle && (
                      <p className="text-sm text-gray-600 mb-3 italic">
                        {selectedBook.subtitle}
                      </p>
                    )}
                    <p className="text-sm text-gray-700 mb-2">
                      <span className="font-semibold">Author:</span>{" "}
                      {selectedBook.author}
                    </p>
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold">Publisher:</span>{" "}
                      {selectedBook.publisher} ({selectedBook.year})
                    </p>
                  </div>
                  <div className="flex justify-center items-start">
                    <div className="text-center">
                      <QRCode
                        bookId={selectedBook.id}
                        isbn={selectedBook.isbn}
                        size={120}
                        showActions={true}
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        Book ID: {selectedBook.id}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Book Information Grid */}
                <div className="grid grid-cols-2 gap-6">
                  {/* Left Column */}
                  <div className="space-y-4">
                    <div className="bg-white p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                        <BookOpen className="w-4 h-4 mr-2" />
                        Publication Details
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">ISBN:</span>
                          <span className="font-medium">
                            {selectedBook.isbn}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Edition:</span>
                          <span className="font-medium">
                            {selectedBook.edition}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Pages:</span>
                          <span className="font-medium">
                            {selectedBook.pages}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Category:</span>
                          <span className="font-medium">
                            {selectedBook.category}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                        <MapPin className="w-4 h-4 mr-2" />
                        Location & Classification
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Call Number:</span>
                          <span className="font-medium">
                            {selectedBook.callNumber}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">
                            DDC Classification:
                          </span>
                          <span className="font-medium">
                            {selectedBook.ddcClassification}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Shelf Location:</span>
                          <span className="font-medium">
                            {selectedBook.shelfLocation}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-4">
                    <div className="bg-white p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                        <QrCode className="w-4 h-4 mr-2" />
                        Inventory Status
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            Current Condition:
                          </span>
                          {getConditionBadge(selectedBook.condition)}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            Availability:
                          </span>
                          {getAvailabilityBadge(
                            selectedBook.availabilityStatus
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            Total Copies:
                          </span>
                          <span className="font-semibold text-blue-600">
                            {selectedBook.totalCopies}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            Available Copies:
                          </span>
                          <span className="font-semibold text-green-600">
                            {selectedBook.availableCopies}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                        <Calendar className="w-4 h-4 mr-2" />
                        System Information
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Date Added:</span>
                          <span className="font-medium">
                            {new Date(
                              selectedBook.dateAdded
                            ).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">QR Code:</span>
                          <span className="font-medium text-xs">
                            {selectedBook.qrCode}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Copies Information */}
                {selectedBook.copies && selectedBook.copies.length > 0 && (
                  <div className="bg-white p-4 rounded-lg border">
                    <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <QrCode className="w-4 h-4 mr-2" />
                      Individual Copies ({selectedBook.copies.length})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selectedBook.copies.map((copy) => (
                        <div
                          key={copy.id}
                          className="p-3 bg-gray-50 rounded border"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-medium text-sm">
                              Copy #{copy.copyNumber}
                            </span>
                            {getAvailabilityBadge(copy.status)}
                          </div>
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Condition:</span>
                              {getConditionBadge(copy.condition)}
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Location:</span>
                              <span>{copy.location}</span>
                            </div>
                            {copy.borrowerName && (
                              <div className="flex justify-between">
                                <span className="text-gray-600">
                                  Borrowed by:
                                </span>
                                <span className="text-blue-600">
                                  {copy.borrowerName}
                                </span>
                              </div>
                            )}
                            {copy.dueDate && (
                              <div className="flex justify-between">
                                <span className="text-gray-600">Due Date:</span>
                                <span className="text-red-600">
                                  {new Date(copy.dueDate).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Condition History */}
                <div className="bg-white p-4 rounded-lg border">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <History className="w-4 h-4 mr-2" />
                    Condition History
                  </h4>
                  {selectedBook.conditionHistory &&
                  selectedBook.conditionHistory.length > 0 ? (
                    <div className="space-y-3">
                      {selectedBook.conditionHistory.map((change, index) => (
                        <div
                          key={index}
                          className="p-3 bg-gray-50 rounded border"
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-medium">
                                  {change.previousCondition} →{" "}
                                  {change.newCondition}
                                </span>
                                {change.copyNumber && (
                                  <Badge variant="outline" className="text-xs">
                                    Copy #{change.copyNumber}
                                  </Badge>
                                )}
                              </div>
                              <div className="text-xs text-gray-600 mb-2">
                                {change.reason}
                              </div>
                            </div>
                            <div className="text-xs text-gray-500 text-right">
                              <div>
                                {new Date(change.date).toLocaleDateString()}
                              </div>
                              <div>by {change.librarianId}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded border text-center">
                      <p className="text-sm text-gray-600">
                        No condition changes recorded yet.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Condition Change Dialog - REQ015 */}
        <Dialog
          open={isConditionDialogOpen}
          onOpenChange={setIsConditionDialogOpen}
        >
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Update Book Condition</DialogTitle>
              <DialogDescription>
                Record a change in the book's physical condition with reason.
              </DialogDescription>
            </DialogHeader>
            {selectedBook && (
              <div className="grid gap-4 py-4">
                <div className="p-3 bg-gray-50 rounded">
                  <div className="font-medium">{selectedBook.title}</div>
                  <div className="text-sm text-gray-600">
                    Current condition: {selectedBook.condition}
                  </div>
                </div>

                {/* Condition Change Rules */}
                <div className="p-3 bg-blue-50 rounded border border-blue-200">
                  <div className="text-sm font-medium text-blue-800 mb-2">
                    Condition Change Rules:
                  </div>
                  <div className="text-xs text-blue-700 space-y-1">
                    <div>• EXCELLENT → Any condition</div>
                    <div>• GOOD → FAIR, POOR, or DAMAGED</div>
                    <div>• FAIR → POOR or DAMAGED</div>
                    <div>• POOR → DAMAGED only</div>
                    <div>
                      • DAMAGED → EXCELLENT (if restored) or stay DAMAGED
                    </div>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="newCondition">New Condition</Label>
                  <Select
                    value={conditionData.newCondition}
                    onValueChange={(value: string) =>
                      setConditionData((prev) => ({
                        ...prev,
                        newCondition: value as Book["condition"],
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select new condition" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedBook.condition === "EXCELLENT" && (
                        <>
                          <SelectItem value="EXCELLENT">Excellent</SelectItem>
                          <SelectItem value="GOOD">Good</SelectItem>
                          <SelectItem value="FAIR">Fair</SelectItem>
                          <SelectItem value="POOR">Poor</SelectItem>
                          <SelectItem value="DAMAGED">Damaged</SelectItem>
                        </>
                      )}
                      {selectedBook.condition === "GOOD" && (
                        <>
                          <SelectItem value="FAIR">Fair</SelectItem>
                          <SelectItem value="POOR">Poor</SelectItem>
                          <SelectItem value="DAMAGED">Damaged</SelectItem>
                        </>
                      )}
                      {selectedBook.condition === "FAIR" && (
                        <>
                          <SelectItem value="POOR">Poor</SelectItem>
                          <SelectItem value="DAMAGED">Damaged</SelectItem>
                        </>
                      )}
                      {selectedBook.condition === "POOR" && (
                        <SelectItem value="DAMAGED">Damaged</SelectItem>
                      )}
                      {selectedBook.condition === "DAMAGED" && (
                        <>
                          <SelectItem value="DAMAGED">Damaged</SelectItem>
                          <SelectItem value="EXCELLENT">
                            Excellent (Restored)
                          </SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="reason">Reason for Change</Label>
                  <Textarea
                    id="reason"
                    placeholder="Describe the reason for condition change..."
                    value={conditionData.reason}
                    onChange={(e) =>
                      setConditionData((prev) => ({
                        ...prev,
                        reason: e.target.value,
                      }))
                    }
                    rows={3}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                {...({ variant: "outline" } as any)}
                onClick={() => setIsConditionDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConditionChange}
                disabled={isConditionUpdating}
              >
                {isConditionUpdating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Updating Condition...
                  </>
                ) : (
                  "Update Condition"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Book Copies Dialog */}
        <Dialog open={isCopiesDialogOpen} onOpenChange={setIsCopiesDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Book Copies - {selectedBook?.title}</DialogTitle>
              <DialogDescription>
                View and manage individual book copies with QR codes
              </DialogDescription>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // Print QR codes for all copies of this book
                    if (
                      selectedBook?.copies &&
                      selectedBook.copies.length > 0
                    ) {
                      const printWindow = window.open("", "_blank");
                      if (printWindow) {
                        const copiesHTML = selectedBook.copies
                          .map(
                            (copy: BookCopy) => `
                          <div class="qr-container">
                            <div class="book-title">${selectedBook.title}</div>
                            <div class="book-author">by ${selectedBook.author}</div>
                            <div class="copy-info">Copy #${copy.copyNumber}</div>
                            <div class="copy-details">
                              <div>Copy ID: ${copy.id}</div>
                              <div>Book ID: ${selectedBook.id}</div>
                              <div>ISBN: ${selectedBook.isbn}</div>
                              <div>Condition: ${copy.condition}</div>
                              <div>Status: ${copy.status}</div>
                              <div>Location: ${copy.location}</div>
                            </div>
                          </div>
                        `
                          )
                          .join("");

                        printWindow.document.write(`
                        <html>
                          <head>
                            <title>Book Copies QR Codes - ${selectedBook.title}</title>
                            <style>
                              body {
                                margin: 0;
                                padding: 20px;
                                font-family: Arial, sans-serif;
                              }
                              .qr-container {
                                display: inline-block;
                                border: 2px solid #000;
                                padding: 20px;
                                margin: 10px;
                                max-width: 300px;
                                text-align: center;
                                vertical-align: top;
                                page-break-inside: avoid;
                              }
                              .book-title {
                                font-size: 14px;
                                font-weight: bold;
                                color: #333;
                                margin-bottom: 4px;
                                line-height: 1.2;
                              }
                              .book-author {
                                font-size: 11px;
                                color: #555;
                                margin-bottom: 8px;
                                font-style: italic;
                              }
                              .copy-info {
                                font-size: 12px;
                                font-weight: bold;
                                color: #666;
                                margin-bottom: 10px;
                              }
                              .copy-details {
                                margin-top: 10px;
                                font-size: 9px;
                                color: #999;
                                line-height: 1.3;
                              }
                              @media print {
                                body { 
                                  margin: 0; 
                                  padding: 10px;
                                }
                                .qr-container { 
                                  break-inside: avoid;
                                  margin: 5px;
                                }
                              }
                            </style>
                          </head>
                          <body>
                            ${copiesHTML}
                          </body>
                        </html>
                      `);
                        printWindow.document.close();
                        printWindow.print();
                      }
                    }
                  }}
                >
                  <QrCode className="w-4 h-4 mr-2" />
                  Print All QR Codes
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // Print QR codes for all books in the current filtered list
                    if (filteredBooks.length > 0) {
                      const printWindow = window.open("", "_blank");
                      if (printWindow) {
                        const booksHTML = filteredBooks
                          .map(
                            (book) => `
                          <div class="qr-container">
                            <div class="book-title">${book.title}</div>
                            <div class="book-author">by ${book.author}</div>
                            <div class="book-details">
                              <div>Book ID: ${book.id}</div>
                              <div>ISBN: ${book.isbn}</div>
                              <div>Category: ${book.category}</div>
                              <div>Condition: ${book.condition}</div>
                              <div>Copies: ${book.totalCopies}</div>
                            </div>
                          </div>
                        `
                          )
                          .join("");

                        printWindow.document.write(`
                        <html>
                          <head>
                            <title>All Books QR Codes</title>
                            <style>
                              body {
                                margin: 0;
                                padding: 20px;
                                font-family: Arial, sans-serif;
                              }
                              .qr-container {
                                display: inline-block;
                                border: 2px solid #000;
                                padding: 20px;
                                margin: 10px;
                                max-width: 300px;
                                text-align: center;
                                vertical-align: top;
                                page-break-inside: avoid;
                              }
                              .book-title {
                                font-size: 14px;
                                font-weight: bold;
                                color: #333;
                                margin-bottom: 4px;
                                line-height: 1.2;
                              }
                              .book-author {
                                font-size: 11px;
                                color: #555;
                                margin-bottom: 8px;
                                font-style: italic;
                              }
                              .book-details {
                                margin-top: 10px;
                                font-size: 9px;
                                color: #999;
                                line-height: 1.3;
                              }
                              @media print {
                                body { 
                                  margin: 0; 
                                  padding: 10px;
                                }
                                .qr-container { 
                                  break-inside: avoid;
                                  margin: 5px;
                                }
                              }
                            </style>
                          </head>
                          <body>
                            ${booksHTML}
                          </body>
                        </html>
                      `);
                        printWindow.document.close();
                        printWindow.print();
                      }
                    }
                  }}
                >
                  <QrCode className="w-4 h-4 mr-2" />
                  Print All Books QR Codes
                </Button>
              </div>
            </DialogHeader>
            {selectedBook && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded">
                  <div>
                    <Label className="text-sm font-medium">Total Copies</Label>
                    <div className="text-lg font-bold">
                      {selectedBook.totalCopies}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">
                      Available Copies
                    </Label>
                    <div className="text-lg font-bold text-green-600">
                      {selectedBook.availableCopies}
                    </div>
                  </div>
                </div>

                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Copy #</TableHead>
                        <TableHead>Condition</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>QR Code</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedBook.copies && selectedBook.copies.length > 0 ? (
                        selectedBook.copies.map((copy: BookCopy) => (
                          <TableRow key={copy.id}>
                            <TableCell className="font-medium">
                              #{copy.copyNumber}
                            </TableCell>
                            <TableCell>
                              {getConditionBadge(copy.condition)}
                            </TableCell>
                            <TableCell>
                              {getAvailabilityBadge(copy.status)}
                            </TableCell>
                            <TableCell>{copy.location}</TableCell>
                            <TableCell>
                              <QRCode
                                bookId={selectedBook.id}
                                bookCopyId={copy.id}
                                isbn={selectedBook.isbn}
                                title={selectedBook.title}
                                copyNumber={copy.copyNumber}
                                size={60}
                                showActions={false}
                              />
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  openConditionDialog(selectedBook)
                                }
                              >
                                Update Condition
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8">
                            <div className="text-gray-500">
                              <QrCode className="w-12 h-12 mx-auto mb-2" />
                              <p>No copies found for this book</p>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// Helper function to get condition badge
function getConditionBadge(condition: string) {
  const conditionStyles = {
    EXCELLENT: {
      bg: "bg-green-100",
      text: "text-green-800",
      label: "Excellent",
    },
    GOOD: { bg: "bg-blue-100", text: "text-blue-800", label: "Good" },
    FAIR: { bg: "bg-yellow-300", text: "text-yellow-900", label: "Fair" },
    POOR: { bg: "bg-orange-100", text: "text-orange-800", label: "Poor" },
    DAMAGED: { bg: "bg-red-100", text: "text-red-800", label: "Damaged" },
  };

  const style =
    conditionStyles[condition as keyof typeof conditionStyles] ||
    conditionStyles.FAIR;

  return (
    <Badge className={`${style.bg} ${style.text} border-0`}>
      {style.label}
    </Badge>
  );
}

// Helper function to get book condition badge based on copies
function getBookConditionBadge(book: Book) {
  if (!book.copies || book.copies.length === 0) {
    return (
      <Badge className="bg-gray-100 text-gray-600 border-0">No Copies</Badge>
    );
  }

  // Count conditions
  const conditionCounts: { [key: string]: number } = {};
  book.copies.forEach((copy: BookCopy) => {
    conditionCounts[copy.condition] =
      (conditionCounts[copy.condition] || 0) + 1;
  });

  // Find the most common condition
  const mostCommonCondition = Object.keys(conditionCounts).reduce((a, b) =>
    conditionCounts[a] > conditionCounts[b] ? a : b
  );

  // Check if all copies have the same condition
  const allSameCondition = Object.keys(conditionCounts).length === 1;

  if (allSameCondition) {
    return getConditionBadge(mostCommonCondition);
  } else {
    // Multiple different conditions
    return (
      <Badge className="bg-purple-100 text-purple-800 border-0">Mixed</Badge>
    );
  }
}

// Helper function to get availability badge
function getAvailabilityBadge(status: string) {
  const statusStyles = {
    AVAILABLE: {
      bg: "bg-green-100",
      text: "text-green-800",
      label: "Available",
    },
    BORROWED: { bg: "bg-blue-100", text: "text-blue-800", label: "Borrowed" },
    RESERVED: {
      bg: "bg-yellow-100",
      text: "text-yellow-800",
      label: "Reserved",
    },
    LOST: { bg: "bg-red-100", text: "text-red-800", label: "Lost" },
    DAMAGED: { bg: "bg-red-100", text: "text-red-800", label: "Damaged" },
  };

  const style =
    statusStyles[status as keyof typeof statusStyles] || statusStyles.AVAILABLE;

  return (
    <Badge className={`${style.bg} ${style.text} border-0`}>
      {style.label}
    </Badge>
  );
}
