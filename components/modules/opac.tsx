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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  Search,
  Filter,
  BookOpen,
  MapPin,
  Grid3X3,
  List,
  X,
  QrCode,
  Printer,
  ArrowLeft,
  Calendar,
  History,
  Copy,
  Users,
} from "lucide-react";
import { QRCode } from "@/components/ui/qr-code";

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
}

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
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  availabilityStatus:
    | "AVAILABLE"
    | "BORROWED"
    | "RESERVED"
    | "LOST"
    | "DAMAGED";
  qrCode: string;
  dateAdded: string;
  totalCopies: number;
  availableCopies: number;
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

const CATEGORIES = [
  {
    id: "Computer Science",
    name: "Computer Science",
    icon: "💻",
    color: "bg-gradient-to-br from-green-500 to-green-600",
    description: "Programming, algorithms, and technology",
  },
  {
    id: "Mathematics",
    name: "Mathematics",
    icon: "🔢",
    color: "bg-gradient-to-br from-purple-500 to-purple-600",
    description: "Numbers, equations, and mathematical concepts",
  },
  {
    id: "Literature",
    name: "Literature",
    icon: "📖",
    color: "bg-gradient-to-br from-red-500 to-red-600",
    description: "Fiction, poetry, and literary works",
  },
  {
    id: "Science",
    name: "Science",
    icon: "🔬",
    color: "bg-gradient-to-br from-yellow-500 to-yellow-600",
    description: "Physics, chemistry, and natural sciences",
  },
  {
    id: "History",
    name: "History",
    icon: "🏛️",
    color: "bg-gradient-to-br from-orange-500 to-orange-600",
    description: "Historical events and civilizations",
  },
  {
    id: "Arts",
    name: "Arts",
    icon: "🎨",
    color: "bg-gradient-to-br from-pink-500 to-pink-600",
    description: "Visual arts, music, and creative expression",
  },
  {
    id: "Business",
    name: "Business",
    icon: "💼",
    color: "bg-gradient-to-br from-indigo-500 to-indigo-600",
    description: "Management, economics, and commerce",
  },
  {
    id: "Philosophy",
    name: "Philosophy",
    icon: "🤔",
    color: "bg-gradient-to-br from-teal-500 to-teal-600",
    description: "Critical thinking and philosophical inquiry",
  },
  {
    id: "Religion",
    name: "Religion",
    icon: "⛪",
    color: "bg-gradient-to-br from-gray-500 to-gray-600",
    description: "Religious texts and spiritual studies",
  },
  {
    id: "Social Sciences",
    name: "Social Sciences",
    icon: "👥",
    color: "bg-gradient-to-br from-cyan-500 to-cyan-600",
    description: "Psychology, sociology, and human behavior",
  },
  {
    id: "Language",
    name: "Language",
    icon: "🗣️",
    color: "bg-gradient-to-br from-emerald-500 to-emerald-600",
    description: "Linguistics and language learning",
  },
  {
    id: "Technology",
    name: "Technology",
    icon: "⚙️",
    color: "bg-gradient-to-br from-slate-500 to-slate-600",
    description: "Engineering and technical applications",
  },
];

export function OPAC() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showCategories, setShowCategories] = useState(true);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedBookQueue, setSelectedBookQueue] = useState<any[]>([]);
  const [showQueueDialog, setShowQueueDialog] = useState(false);

  // Advanced filters
  const [authorFilter, setAuthorFilter] = useState("");
  const [publisherFilter, setPublisherFilter] = useState("");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("");

  // Fetch books from API
  const fetchBooks = async () => {
    try {
      setLoading(true);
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

      setBooks(books);
    } catch (error) {
      console.error("Error fetching books:", error);
      setError(
        error instanceof Error ? error.message : "Failed to fetch books"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const handleViewQueue = async (bookId: string, bookTitle: string) => {
    try {
      const response = await fetch(`/api/book-reservations/queue/${bookId}`);
      if (response.ok) {
        const queueData = await response.json();
        setSelectedBookQueue(queueData);
        setShowQueueDialog(true);
      } else {
        throw new Error("Failed to fetch queue data");
      }
    } catch (error) {
      console.error("Error fetching queue:", error);
      alert("Failed to fetch reservation queue. Please try again.");
    }
  };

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
        book.callNumber.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory =
      selectedCategory === null ||
      (book.category && book.category === selectedCategory);
    const matchesAvailability =
      availabilityFilter === "all" ||
      (availabilityFilter === "available" && book.availableCopies > 0) ||
      (availabilityFilter === "borrowed" && book.availableCopies === 0);
    const matchesCondition =
      conditionFilter === "all" ||
      (book.condition && book.condition.toLowerCase() === conditionFilter);
    const matchesYear =
      yearFilter === "" || (book.year && book.year.includes(yearFilter));

    return (
      matchesSearch &&
      matchesCategory &&
      matchesAvailability &&
      matchesCondition &&
      matchesYear
    );
  });

  const getAvailabilityBadge = (status: Book["availabilityStatus"]) => {
    switch (status) {
      case "AVAILABLE":
        return (
          <Badge
            variant="default"
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            Available
          </Badge>
        );
      case "BORROWED":
        return (
          <Badge
            variant="secondary"
            className="bg-slate-600 hover:bg-slate-700 text-white"
          >
            Borrowed
          </Badge>
        );
      case "RESERVED":
        return (
          <Badge className="bg-amber-600 hover:bg-amber-700 text-white">
            Reserved
          </Badge>
        );
      case "LOST":
        return <Badge variant="destructive">Lost</Badge>;
      case "DAMAGED":
        return (
          <Badge className="bg-red-600 hover:bg-red-700 text-white">
            Damaged
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getConditionBadge = (condition: Book["condition"]) => {
    switch (condition) {
      case "EXCELLENT":
        return (
          <Badge
            variant="default"
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            Excellent
          </Badge>
        );
      case "GOOD":
        return (
          <Badge
            variant="secondary"
            className="bg-slate-600 hover:bg-slate-700 text-white"
          >
            Good
          </Badge>
        );
      case "FAIR":
        return (
          <Badge
            variant="outline"
            className="border-amber-500 text-amber-700 bg-amber-50"
          >
            Fair
          </Badge>
        );
      case "POOR":
        return (
          <Badge className="bg-orange-600 hover:bg-orange-700 text-white">
            Poor
          </Badge>
        );
      case "DAMAGED":
        return (
          <Badge className="bg-red-600 hover:bg-red-700 text-white">
            Damaged
          </Badge>
        );
      default:
        return <Badge variant="outline">{condition}</Badge>;
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCategory(null);
    setAuthorFilter("");
    setPublisherFilter("");
    setConditionFilter("all");
    setAvailabilityFilter("all");
    setYearFilter("");
  };

  const getCategoryStats = () => {
    const stats: { [key: string]: number } = {};
    CATEGORIES.forEach((cat) => {
      stats[cat.id] = Array.isArray(books)
        ? books.filter((book) => book && book.category === cat.id).length
        : 0;
    });
    return stats;
  };

  const categoryStats = getCategoryStats();

  const printAllBooksQR = () => {
    if (Array.isArray(filteredBooks) && filteredBooks.length > 0) {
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
            <title>OPAC Books QR Codes</title>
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
  };

  // Open book details dialog
  const openBookDetails = (book: Book) => {
    setSelectedBook(book);
    setIsViewDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading library catalog...</p>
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
            <div className="text-red-500 text-lg mb-2">Error:</div>
            <p className="text-gray-600">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          Online Public Access Catalog (OPAC)
        </h1>
        <p className="text-slate-600 text-lg">
          Explore our comprehensive collection of books organized by category
        </p>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-slate-700">
              {Array.isArray(books) ? books.length : 0}
            </div>
            <div className="text-sm text-slate-600">Total Books</div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-slate-700">
              {Array.isArray(books)
                ? books.filter((book) => book && book.availableCopies > 0)
                    .length
                : 0}
            </div>
            <div className="text-sm text-slate-600">Available Books</div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-slate-700">
              {Array.isArray(books)
                ? books.filter((book) => book && book.condition === "EXCELLENT")
                    .length
                : 0}
            </div>
            <div className="text-sm text-slate-600">Excellent Condition</div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-slate-700">
              {Array.isArray(books)
                ? books.filter((book) => book && book.condition === "DAMAGED")
                    .length
                : 0}
            </div>
            <div className="text-sm text-slate-600">Need Attention</div>
          </div>
        </div>
      </div>

      {/* Search and Filter Section - Always at the top */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center">
                <Search className="w-5 h-5 mr-2" />
                Search & Filter
              </CardTitle>
              <CardDescription>
                {selectedCategory
                  ? `Searching in ${selectedCategory} category`
                  : "Search across all books or browse by category below"}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {selectedCategory && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedCategory(null)}
                  className="flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to All Categories
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={printAllBooksQR}
                className="flex items-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                <Printer className="w-4 h-4" />
                Print QR Codes
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="w-4 h-4 mr-2" />
                {showFilters ? "Hide" : "Show"} Filters
              </Button>
              <div className="flex items-center gap-1">
                <Button
                  variant={viewMode === "grid" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Basic Search */}
            <div className="flex gap-4">
              <div className="flex-1">
                <Input
                  placeholder={
                    selectedCategory
                      ? `Search in ${selectedCategory}...`
                      : "Search by title, author, ISBN, or call number..."
                  }
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
              </div>
              <Button onClick={() => {}}>
                <Search className="w-4 h-4 mr-2" />
                Search
              </Button>
              <Button variant="outline" onClick={clearFilters}>
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t">
                <div className="grid gap-2">
                  <Label
                    htmlFor="searchType"
                    className="text-sm font-medium text-slate-700"
                  >
                    Search In
                  </Label>
                  <Select
                    value={conditionFilter}
                    onValueChange={setConditionFilter}
                  >
                    <SelectTrigger className="border-gray-300 focus:ring-blue-500 focus:border-blue-500">
                      <SelectValue placeholder="All Conditions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Conditions</SelectItem>
                      <SelectItem value="excellent">🟢 Excellent</SelectItem>
                      <SelectItem value="good">🟡 Good</SelectItem>
                      <SelectItem value="fair">🟠 Fair</SelectItem>
                      <SelectItem value="poor">🔴 Poor</SelectItem>
                      <SelectItem value="damaged">⚫ Damaged</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label
                    htmlFor="availability"
                    className="text-sm font-medium text-slate-700"
                  >
                    Availability
                  </Label>
                  <Select
                    value={availabilityFilter}
                    onValueChange={setAvailabilityFilter}
                  >
                    <SelectTrigger className="border-gray-300 focus:ring-blue-500 focus:border-blue-500">
                      <SelectValue placeholder="All Books" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Books</SelectItem>
                      <SelectItem value="available">Available Only</SelectItem>
                      <SelectItem value="borrowed">Borrowed Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label
                    htmlFor="condition"
                    className="text-sm font-medium text-slate-700 flex items-center gap-2"
                  >
                    <span className="w-2 h-2 bg-slate-400 rounded-full"></span>
                    Book Condition
                  </Label>
                  <Select
                    value={conditionFilter}
                    onValueChange={setConditionFilter}
                  >
                    <SelectTrigger className="border-gray-300 focus:ring-blue-500 focus:border-blue-500">
                      <SelectValue placeholder="All Conditions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Conditions</SelectItem>
                      <SelectItem value="excellent">🟢 Excellent</SelectItem>
                      <SelectItem value="good">🟡 Good</SelectItem>
                      <SelectItem value="fair">🟠 Fair</SelectItem>
                      <SelectItem value="poor">🔴 Poor</SelectItem>
                      <SelectItem value="damaged">⚫ Damaged</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label
                    htmlFor="year"
                    className="text-sm font-medium text-slate-700"
                  >
                    Publication Year
                  </Label>
                  <Input
                    id="year"
                    placeholder="e.g., 2023"
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    className="border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Category Navigation Grid - Only show when no category is selected and showCategories is true */}
      {!selectedCategory && showCategories && (
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-slate-800">
              Browse by Category
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCategories(false)}
              className="text-slate-600 hover:text-slate-800"
            >
              <X className="w-4 h-4 mr-2" />
              Hide Categories
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {CATEGORIES.map((category) => (
              <Card
                key={category.id}
                className="cursor-pointer transition-all duration-300 hover:shadow-lg border-slate-200 hover:border-slate-300"
                onClick={() => setSelectedCategory(category.id)}
              >
                <CardContent className="p-6 text-center relative overflow-hidden">
                  {/* Background gradient overlay */}
                  <div className="absolute inset-0 bg-slate-50 opacity-50 rounded-lg" />

                  {/* Icon with enhanced styling */}
                  <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center text-white text-3xl mx-auto mb-4 shadow-md relative z-10">
                    {category.icon}
                  </div>

                  {/* Category name with better typography */}
                  <h3 className="font-bold text-slate-800 mb-2 text-lg relative z-10">
                    {category.name}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-slate-600 mb-3 relative z-10 line-clamp-2">
                    {category.description}
                  </p>

                  {/* Book count with enhanced styling */}
                  <div className="relative z-10">
                    <span className="text-2xl font-bold text-slate-700">
                      {categoryStats[category.id]}
                    </span>
                    <p className="text-sm text-slate-600 mt-1">
                      {categoryStats[category.id] === 1 ? "book" : "books"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Show Categories Button - when categories are hidden */}
      {!selectedCategory && !showCategories && (
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => setShowCategories(true)}
            className="text-slate-600 hover:text-slate-800"
          >
            <Grid3X3 className="w-4 h-4 mr-2" />
            Show Browse by Category
          </Button>
        </div>
      )}

      {/* Results Section */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-slate-800">
            {selectedCategory ? `${selectedCategory} Books` : "All Books"}
            {searchTerm && ` - Search Results`}
          </h2>
          <div className="text-sm text-slate-600">
            {Array.isArray(filteredBooks) ? filteredBooks.length : 0} of{" "}
            {Array.isArray(books) ? books.length : 0} books found
          </div>
        </div>

        {/* Grid View */}
        {viewMode === "grid" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredBooks &&
              Array.isArray(filteredBooks) &&
              filteredBooks.map((book) => (
                <Card
                  key={book.id}
                  className="group hover:shadow-lg transition-all duration-300 border-slate-200 hover:border-slate-300 overflow-hidden cursor-pointer"
                  onClick={() => {
                    setSelectedBook(book);
                    setIsViewDialogOpen(true);
                  }}
                >
                  <CardHeader className="pb-3 bg-slate-50">
                    <div className="flex justify-between items-start mb-3">
                      <Badge
                        variant="outline"
                        className="text-xs font-medium border-slate-300 text-slate-700 bg-slate-100"
                      >
                        {book.category}
                      </Badge>
                      {getAvailabilityBadge(book.availabilityStatus)}
                    </div>
                    <CardTitle className="text-base leading-tight line-clamp-2 text-slate-800 group-hover:text-slate-600 transition-colors">
                      {book.title}
                    </CardTitle>
                    {book.subtitle && (
                      <CardDescription className="text-xs line-clamp-1 text-slate-600">
                        {book.subtitle}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-3 text-sm">
                      <div className="flex items-start gap-2">
                        <span className="font-semibold text-slate-700 min-w-[60px]">
                          Author:
                        </span>
                        <span className="text-slate-800">{book.author}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="font-semibold text-slate-700 min-w-[60px]">
                          Publisher:
                        </span>
                        <span className="text-slate-800">
                          {book.publisher} ({book.year})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-700 min-w-[60px]">
                          Condition:
                        </span>
                        {getConditionBadge(book.condition)}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-700 min-w-[60px]">
                          Copies:
                        </span>
                        <span className="text-emerald-600 font-bold">
                          {book.availableCopies}
                        </span>
                        <span className="text-slate-400">/</span>
                        <span className="text-slate-800 font-medium">
                          {book.totalCopies}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <MapPin className="w-4 h-4 text-slate-500" />
                        <span className="text-xs text-slate-600 font-medium">
                          {book.shelfLocation}
                        </span>
                      </div>
                    </div>

                    {/* QR Code with enhanced styling */}
                    <div className="mt-4 flex justify-center p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <QRCode
                        bookId={book.id}
                        isbn={book.isbn}
                        size={80}
                        showActions={false}
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}

        {/* List View */}
        {viewMode === "list" && (
          <div className="bg-white rounded-lg shadow">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Book Details</TableHead>
                  <TableHead>Author & Publisher</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Availability</TableHead>
                  <TableHead>QR Code</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBooks &&
                  Array.isArray(filteredBooks) &&
                  filteredBooks.map((book) => (
                    <TableRow
                      key={book.id}
                      className="cursor-pointer hover:bg-gray-50 transition-colors"
                      onClick={() => openBookDetails(book)}
                    >
                      <TableCell>
                        <div>
                          <div className="font-medium">{book.title}</div>
                          {book.subtitle && (
                            <div className="text-sm text-gray-600">
                              {book.subtitle}
                            </div>
                          )}
                          <div className="text-xs text-gray-500 mt-1">
                            ISBN: {book.isbn} | Call No: {book.callNumber}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{book.author}</div>
                          <div className="text-sm text-gray-600">
                            {book.publisher} ({book.year})
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{book.category}</Badge>
                      </TableCell>
                      <TableCell>{getConditionBadge(book.condition)}</TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <MapPin className="w-4 h-4 mr-1 text-gray-400" />
                          <span className="text-sm">{book.shelfLocation}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>
                            {book.availableCopies} of {book.totalCopies}{" "}
                            available
                          </div>
                          {getAvailabilityBadge(book.availabilityStatus)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <QRCode
                          bookId={book.id}
                          isbn={book.isbn}
                          size={60}
                          showActions={false}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        )}

        {(!Array.isArray(filteredBooks) || filteredBooks.length === 0) && (
          <div className="p-8 text-center">
            <BookOpen className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No books found
            </h3>
            <p className="text-gray-600">
              {selectedCategory
                ? `No books found in ${selectedCategory} category. Try adjusting your search criteria.`
                : "Try adjusting your search criteria or filters."}
            </p>
          </div>
        )}

        {/* Book View Dialog */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between">
                <span className="text-xl font-bold text-gray-900">
                  Book Details
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsViewDialogOpen(false)}
                  className="ml-2"
                >
                  Close
                </Button>
              </DialogTitle>
              <DialogDescription className="text-gray-600">
                Complete book information and availability status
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
                    <span className="font-medium">
                      By: {selectedBook.author}
                    </span>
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
                        {selectedBook.totalCopies -
                          selectedBook.availableCopies}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold text-gray-700">
                        Condition
                      </Label>
                      <div className="flex justify-center">
                        {getConditionBadge(selectedBook.condition)}
                      </div>
                    </div>
                  </div>

                  {/* Reservation Queue Button */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <Button
                      variant="outline"
                      onClick={() =>
                        handleViewQueue(selectedBook.id, selectedBook.title)
                      }
                      className="w-full"
                    >
                      <Users className="w-4 h-4 mr-2" />
                      View Reservation Queue
                    </Button>
                  </div>
                </div>

                {/* Copy Details */}
                {selectedBook.copies && selectedBook.copies.length > 0 && (
                  <div className="bg-white p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <QrCode className="w-5 h-5 text-purple-600" />
                      Copy Details
                    </h3>
                    <div className="space-y-3">
                      {selectedBook.copies &&
                        Array.isArray(selectedBook.copies) &&
                        selectedBook.copies.map((copy) => (
                          <div
                            key={copy.id}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
                          >
                            <div className="flex items-center gap-4">
                              <div className="text-sm font-medium">
                                Copy #{copy.copyNumber}
                              </div>
                              <div className="flex items-center gap-2">
                                {getConditionBadge(copy.condition)}
                                <Badge
                                  variant={
                                    copy.status === "AVAILABLE"
                                      ? "default"
                                      : "secondary"
                                  }
                                >
                                  {copy.status}
                                </Badge>
                              </div>
                            </div>
                            <div className="text-xs text-gray-500">
                              Location: {copy.location}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Queue Dialog */}
        <Dialog open={showQueueDialog} onOpenChange={setShowQueueDialog}>
          <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Reservation Queue</DialogTitle>
              <DialogDescription>{selectedBook?.title}</DialogDescription>
            </DialogHeader>

            {selectedBookQueue &&
            Array.isArray(selectedBookQueue) &&
            selectedBookQueue.length > 0 ? (
              <div className="space-y-4">
                <div className="text-sm text-gray-600">
                  {selectedBookQueue && Array.isArray(selectedBookQueue)
                    ? selectedBookQueue.length
                    : 0}{" "}
                  person(s) in queue
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Position</TableHead>
                      <TableHead>Borrower</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Reservation Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedBookQueue &&
                      Array.isArray(selectedBookQueue) &&
                      selectedBookQueue.map((queueItem) => (
                        <TableRow key={queueItem.id}>
                          <TableCell className="font-medium">
                            #{queueItem.queuePosition}
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">
                                {queueItem.borrowerName}
                              </div>
                              <div className="text-sm text-gray-600">
                                {queueItem.borrowerEmail}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{queueItem.borrowerRole}</TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              #{queueItem.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                queueItem.status === "ACTIVE"
                                  ? "default"
                                  : queueItem.status === "READY"
                                  ? "secondary"
                                  : "outline"
                              }
                            >
                              {queueItem.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(
                              queueItem.reservationDate
                            ).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8">
                <Users className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No active reservations
                </h3>
                <p className="text-gray-600">
                  There are no active reservations for this book.
                </p>
              </div>
            )}

            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={() => setShowQueueDialog(false)}
              >
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
