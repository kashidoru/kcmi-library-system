"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePagination } from "@/hooks/usePagination";
import { PaginationControls } from "@/components/ui/pagination-controls";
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
import { Checkbox } from "@/components/ui/checkbox";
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
  Filter,
  History,
  AlertTriangle,
  Loader2,
  Image as ImageIcon,
  X,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import {
  getValidConditionOptions,
  isValidConditionChange,
  getConditionChangeErrorMessage,
  getConditionDisplayInfo,
  type BookCondition,
} from "../utils/condition-validation";
import { QRCode } from "@/components/ui/qr-code";
import { BatchQRPrinter } from "@/components/ui/batch-qr-printer";
import { toTitleCase, formatAuthorName, toSentenceCase } from "@/lib/qr-utils";
import {
  Skeleton,
  SkeletonTable,
  SkeletonBookCard,
} from "@/components/ui/skeleton";
import { LoadingArea } from "@/components/ui/loading-overlay";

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
  shelfLocationPrefix?: string;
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
  images?: string[]; // Array of Cloudinary URLs for book images (at least 3 supported)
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

type CoverPreviewSource = "isbn" | "search";

interface BookCoverPreviewState {
  url: string | null;
  source: CoverPreviewSource | null;
  openLibraryUrl: string | null;
  attribution: string | null;
  error: string | null;
  loading: boolean;
}

interface BookCopy {
  id: string;
  bookId: string;
  copyNumber: number;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  status:
    | "AVAILABLE"
    | "BORROWED"
    | "RESERVED"
    | "LOST"
    | "DAMAGED"
    | "ARCHIVED";
  location: string;
  qr?: string;
  dateAcquired: string;
  lastUpdated: string;
  borrowerId?: string;
  borrowerName?: string;
  dueDate?: string;
  isArchived?: boolean;
  archiveReason?: string;
  archiveDate?: string;
  book?: {
    id: string;
    title: string;
    author: string;
    isbn: string;
    qrCode: string;
  };
}

const initialCoverPreviewState: BookCoverPreviewState = {
  url: null,
  source: null,
  openLibraryUrl: null,
  attribution: null,
  error: null,
  loading: false,
};

export function BookInventoryEnhanced() {
  const router = useRouter();
  const [deletionReason, setDeletionReason] = useState("");
  const [books, setBooks] = useState<Book[]>([]);
  const [archivedBooks, setArchivedBooks] = useState<Book[]>([]);
  const [archivedBookCopies, setArchivedBookCopies] = useState<BookCopy[]>([]);
  const [archiveDateFilter, setArchiveDateFilter] = useState("");
  const [bookCopies, setBookCopies] = useState<BookCopy[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [selectedCopy, setSelectedCopy] = useState<BookCopy | null>(null);
  const [coverPreview, setCoverPreview] = useState<BookCoverPreviewState>(
    initialCoverPreviewState
  );
  const [isAddBookDialogOpen, setIsAddBookDialogOpen] = useState(false);
  const [isEditBookDialogOpen, setIsEditBookDialogOpen] = useState(false);
  const [isViewBookDialogOpen, setIsViewBookDialogOpen] = useState(false);
  const [isAddCopyDialogOpen, setIsAddCopyDialogOpen] = useState(false);
  const [isEditCopyDialogOpen, setIsEditCopyDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("books");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCopyUpdating, setIsCopyUpdating] = useState(false);
  const [isAddingCopy, setIsAddingCopy] = useState(false);
  const [selectedCopies, setSelectedCopies] = useState<string[]>([]);
  const [isBulkArchiveDialogOpen, setIsBulkArchiveDialogOpen] = useState(false);
  const [bulkArchiveReason, setBulkArchiveReason] = useState("");
  const [addCopyQuantity, setAddCopyQuantity] = useState(1);

  // Recovery dialog state
  const [isRecoveryDialogOpen, setIsRecoveryDialogOpen] = useState(false);
  const [recoveryNotes, setRecoveryNotes] = useState("");
  const [recoveryCondition, setRecoveryCondition] = useState<string>("");
  const [selectedRecoveryItem, setSelectedRecoveryItem] = useState<{
    type: "book" | "copy";
    item: Book | BookCopy;
  } | null>(null);
  const [isRecoveryLoading, setIsRecoveryLoading] = useState(false);
  const [isArchiveLoading, setIsArchiveLoading] = useState<string | null>(null);

  const fetchBookImages = async (
    book: Book
  ): Promise<Omit<BookCoverPreviewState, "loading">> => {
    // Use book's stored images (Cloudinary URLs)
    if (book.images && book.images.length > 0) {
      const attemptImageLoad = (url: string) =>
        new Promise<boolean>((resolve) => {
          const img = new window.Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(true);
          img.onerror = () => resolve(false);
          img.src =
            url + (url.includes("?") ? "&" : "?") + "cacheBust=" + Date.now();
        });

      // Try to load the first image
      if (await attemptImageLoad(book.images[0])) {
        return {
          url: book.images[0],
          source: "isbn",
          openLibraryUrl: null, // No Open Library links
          attribution: "Image from library collection",
          error: null,
        };
      }
    }

    // No images available
    return {
      url: null,
      source: null,
      openLibraryUrl: null,
      attribution: null,
      error: "No images available for this book.",
    };
  };

  useEffect(() => {
    let cancelled = false;

    const loadCover = async () => {
      if (!selectedBook || !isViewBookDialogOpen) {
        if (!cancelled) {
          setCoverPreview(initialCoverPreviewState);
        }
        return;
      }

      setCoverPreview((prev) => ({
        ...prev,
        loading: true,
        error: null,
      }));

      try {
        const result = await fetchBookImages(selectedBook);
        if (!cancelled) {
          setCoverPreview({
            ...result,
            loading: false,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setCoverPreview({
            url: null,
            source: null,
            openLibraryUrl: null,
            attribution: null,
            error: "Failed to load book images.",
            loading: false,
          });
        }
      }
    };

    void loadCover();

    return () => {
      cancelled = true;
    };
  }, [selectedBook, isViewBookDialogOpen]);


  // Pagination state
  const [itemsPerPage, setItemsPerPage] = useState(10);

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
    shelfLocationPrefix: "Fi",
    images: [], // Array of Cloudinary URLs for book images
  });

  // Book images upload state
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isUploadingImages, setIsUploadingImages] = useState(false);

  // Dropdown options state
  const [publisherOptions, setPublisherOptions] = useState<string[]>([]);
  const [authorOptions, setAuthorOptions] = useState<string[]>([]);
  const [callNumberOptions, setCallNumberOptions] = useState<string[]>([]);

  const [copyFormData, setCopyFormData] = useState({
    condition: "GOOD" as BookCopy["condition"],
    status: "AVAILABLE" as BookCopy["status"],
    location: "",
    locationSpec: "",
    userId: "", // For borrowed/reserved status
    dueDate: "", // For borrowed status
  });

  // ISBN validation function
  const validateISBN = (isbn: string) => {
    // Remove hyphens and spaces
    const cleanISBN = isbn.replace(/[-\s]/g, "");

    // Only allow exactly 10 or 13 digits
    if (cleanISBN.length !== 10 && cleanISBN.length !== 13) {
      return false;
    }

    // Check if it's ISBN-10 (10 digits, last can be X)
    if (cleanISBN.length === 10) {
      const pattern = /^[0-9]{9}[0-9X]$/;
      return pattern.test(cleanISBN);
    }

    // Check if it's ISBN-13 (13 digits)
    if (cleanISBN.length === 13) {
      const pattern = /^[0-9]{13}$/;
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

      setArchivedBooks(archivedBooks);
    } catch (err) {
      console.error("Error fetching archived books:", err);
    }
  };

  // Fetch archived book copies from API
  const fetchArchivedBookCopies = async () => {
    try {
      const response = await fetch("/api/book-copies/archived");
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || "Failed to fetch archived book copies"
        );
      }
      const data = await response.json();

      // Handle different API response structures
      let archivedCopies = [];
      if (data && Array.isArray(data)) {
        archivedCopies = data;
      } else if (data && data.data && Array.isArray(data.data)) {
        archivedCopies = data.data;
      } else if (
        data &&
        data.data &&
        data.data.bookCopies &&
        Array.isArray(data.data.bookCopies)
      ) {
        archivedCopies = data.data.bookCopies;
      } else {
        console.warn(
          "Unexpected archived copies API response structure:",
          data
        );
        archivedCopies = [];
      }

      setArchivedBookCopies(archivedCopies);
    } catch (err) {
      console.error("Error fetching archived book copies:", err);
    }
  };

  // Fetch book copies from API
  const fetchBookCopies = async () => {
    try {
      const response = await fetch("/api/book-copies");
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch book copies");
      }
      const data = await response.json();

      // Handle different API response structures
      let bookCopies = [];
      if (data && Array.isArray(data)) {
        bookCopies = data;
      } else if (data && data.data && Array.isArray(data.data)) {
        bookCopies = data.data;
      } else if (
        data &&
        data.data &&
        data.data.bookCopies &&
        Array.isArray(data.data.bookCopies)
      ) {
        bookCopies = data.data.bookCopies;
      } else {
        console.warn("Unexpected book copies API response structure:", data);
        bookCopies = [];
      }

      setBookCopies(bookCopies);
    } catch (err) {
      console.error("Error fetching book copies:", err);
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

      // Handle different API response structures
      let users = [];
      if (data && Array.isArray(data)) {
        users = data;
      } else if (data && data.data && Array.isArray(data.data)) {
        users = data.data;
      } else if (
        data &&
        data.data &&
        data.data.users &&
        Array.isArray(data.data.users)
      ) {
        users = data.data.users;
      } else {
        console.warn("Unexpected users API response structure:", data);
        users = [];
      }

      setUsers(users);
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

      // Handle different API response structures
      let books = [];
      if (booksData && Array.isArray(booksData)) {
        books = booksData;
      } else if (booksData && booksData.data && Array.isArray(booksData.data)) {
        books = booksData.data;
      } else if (
        booksData &&
        booksData.data &&
        booksData.data.books &&
        Array.isArray(booksData.data.books)
      ) {
        books = booksData.data.books;
      } else {
        console.warn("Unexpected books API response structure:", booksData);
        books = [];
      }

      let copies = [];
      if (copiesData && Array.isArray(copiesData)) {
        copies = copiesData;
      } else if (
        copiesData &&
        copiesData.data &&
        Array.isArray(copiesData.data)
      ) {
        copies = copiesData.data;
      } else if (
        copiesData &&
        copiesData.data &&
        copiesData.data.bookCopies &&
        Array.isArray(copiesData.data.bookCopies)
      ) {
        copies = copiesData.data.bookCopies;
      } else {
        console.warn("Unexpected copies API response structure:", copiesData);
        copies = [];
      }

      // Group copies by book ID
      const copiesByBookId = copies.reduce((acc: any, copy: any) => {
        if (!acc[copy.bookId]) {
          acc[copy.bookId] = [];
        }
        acc[copy.bookId].push(copy);
        return acc;
      }, {});

      // Add copies to books
      const booksWithCopies = books.map((book: any) => ({
        ...book,
        copies: copiesByBookId[book.id] || [],
      }));

      setBooks(booksWithCopies);
      setBookCopies(copies);

      console.log(`Fetched ${books.length} books and ${copies.length} copies`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch data");
      console.error("Error in fetchBooks:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
    fetchBookCopies();
    fetchArchivedBooks();
    fetchArchivedBookCopies();
    fetchUsers();
    fetchDropdownOptions();
  }, []);

  // Fetch dropdown options from existing books
  const fetchDropdownOptions = async () => {
    try {
      const response = await fetch("/api/books?limit=1000");
      if (response.ok) {
        const data = await response.json();
        const books = data.data?.books || [];
        
        // Extract unique publishers
        const publishers = Array.from(
          new Set(books.map((book: Book) => book.publisher).filter(Boolean))
        ).sort() as string[];
        
        // Extract unique authors
        const authors = Array.from(
          new Set(books.map((book: Book) => book.author).filter(Boolean))
        ).sort() as string[];
        
        // Extract unique call numbers
        const callNumbers = Array.from(
          new Set(books.map((book: Book) => book.callNumber).filter(Boolean))
        ).sort() as string[];
        
        setPublisherOptions(publishers);
        setAuthorOptions(authors);
        setCallNumberOptions(callNumbers);
      }
    } catch (error) {
      console.error("Error fetching dropdown options:", error);
    }
  };

  // Update book counts when copies data changes
  useEffect(() => {
    if (
      Array.isArray(books) &&
      books.length > 0 &&
      Array.isArray(bookCopies) &&
      bookCopies.length > 0
    ) {
      updateAllBookCounts();
    }
  }, [bookCopies]);

  const generateBookId = () => {
    if (!Array.isArray(books) || books.length === 0) return "BK001";
    const existingIds = books.map((b) =>
      b ? Number.parseInt(b.id.slice(2)) : 0
    );
    const nextId = Math.max(...existingIds, 0) + 1;
    return `BK${nextId.toString().padStart(3, "0")}`;
  };

  const generateCopyId = () => {
    if (!Array.isArray(bookCopies) || bookCopies.length === 0) return "CP001";
    const existingIds = bookCopies.map((c) =>
      c ? Number.parseInt(c.id.slice(2)) : 0
    );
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
      shelfLocationPrefix: "Fi",
      images: [],
    });
    setImageFiles([]);
    setImagePreviews([]);
  };

  const resetCopyForm = () => {
    setCopyFormData({
      condition: "GOOD",
      status: "AVAILABLE",
      location: "",
      locationSpec: "",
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
    if (!Array.isArray(bookCopies) || !Array.isArray(books)) return;

    const copies = bookCopies.filter((c) => c && c.bookId === bookId);
    const availableCopies = copies.filter(
      (c) => c && c.status === "AVAILABLE"
    ).length;

    const bookIndex = books.findIndex((b) => b && b.id === bookId);
    if (bookIndex !== -1) {
      books[bookIndex].totalCopies = copies.length;
      books[bookIndex].availableCopies = availableCopies;
    }

    setBooks([...books]);
  };

  // Update all book counts when copies data changes
  const updateAllBookCounts = () => {
    if (!Array.isArray(books) || !Array.isArray(bookCopies)) return;

    const updatedBooks = books.map((book) => {
      if (!book) return book;

      const copies = bookCopies.filter((c) => c && c.bookId === book.id);
      const availableCopies = copies.filter(
        (c) => c && c.status === "AVAILABLE"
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

      // Validate middle initials
      for (let i = 0; i < bookFormData.authors.length; i++) {
        const author = bookFormData.authors[i];
        if (
          author.middleInitial &&
          !validateMiddleInitial(author.middleInitial)
        ) {
          toast({
            title: "Error",
            description: `Author ${
              i + 1
            }: Middle initial must be a single letter.`,
            variant: "destructive",
          });
          return;
        }
      }

      // Upload book images if new files are selected
      let images = bookFormData.images || [];
      if (imageFiles.length > 0) {
        const uploadedUrls = await uploadBookImages();
        if (uploadedUrls.length > 0) {
          images = uploadedUrls;
        } else {
          // User can still proceed without images
          console.warn("Image upload failed, proceeding without images");
        }
      }

      // Format the data for the API
      const apiData = {
        ...bookFormData,
        author: getAuthorsString(),
        isbn: formatISBN(bookFormData.isbn),
        ddc: bookFormData.ddc,
        edition: formatEdition(bookFormData.edition),
        shelfLocationPrefix: (bookFormData as any).shelfLocationPrefix || "Fi",
        images: images.length > 0 ? images : undefined,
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
          (errorMessage.includes("ISBN already exists") ||
            errorMessage.includes("Unique constraint") ||
            errorMessage.includes("Book_isbn_key"))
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
      // Validate ISBN before submitting
      if (!validateISBN(bookFormData.isbn)) {
        toast({
          title: "Error",
          description: "Please enter a valid ISBN (10 or 13 digits).",
          variant: "destructive",
        });
        return;
      }

      // Validate DDC before submitting
      if (!validateDDC(bookFormData.ddc)) {
        toast({
          title: "Error",
          description:
            "Please enter a valid DDC classification (000-999 with optional decimal).",
          variant: "destructive",
        });
        return;
      }

      // Validate middle initials
      for (let i = 0; i < bookFormData.authors.length; i++) {
        const author = bookFormData.authors[i];
        if (
          author.middleInitial &&
          !validateMiddleInitial(author.middleInitial)
        ) {
          toast({
            title: "Error",
            description: `Author ${
              i + 1
            }: Middle initial must be a single letter.`,
            variant: "destructive",
          });
          return;
        }
      }

      // Upload book images if new files are selected
      let images = bookFormData.images || [];
      if (imageFiles.length > 0) {
        const uploadedUrls = await uploadBookImages();
        if (uploadedUrls.length > 0) {
          images = uploadedUrls;
        } else {
          // User can still proceed without images
          console.warn("Image upload failed, proceeding without images");
        }
      }

      // Check if ISBN is being changed - normalize both ISBNs for comparison
      const formattedISBN = formatISBN(bookFormData.isbn);
      const normalizedOriginalISBN = selectedBook.isbn.replace(/[-\s]/g, "");
      const normalizedFormattedISBN = formattedISBN.replace(/[-\s]/g, "");
      const isISBNChanged = normalizedOriginalISBN !== normalizedFormattedISBN;

      console.log("ISBN Debug Info:");
      console.log("Selected Book ID:", selectedBook.id);
      console.log("Selected Book ISBN:", selectedBook.isbn);
      console.log("Form Data ISBN:", bookFormData.isbn);
      console.log("Formatted ISBN:", formattedISBN);
      console.log("Normalized Original ISBN:", normalizedOriginalISBN);
      console.log("Normalized Formatted ISBN:", normalizedFormattedISBN);
      console.log("Is ISBN Changed:", isISBNChanged);
      console.log("Selected Book Data:", selectedBook);

      // If ISBN is being changed, check if it already exists in another book
      if (isISBNChanged) {
        console.log("Checking for duplicate ISBNs...");
        const existingBook = books?.find(
          (book) => book.id !== selectedBook.id && book.isbn === formattedISBN
        );

        console.log("Existing book found:", existingBook);

        if (existingBook) {
          toast({
            title: "Error",
            description: `ISBN ${formattedISBN} is already used by "${existingBook.title}". Please use a different ISBN.`,
            variant: "destructive",
          });
          return;
        }
      }

      // Only include fields that have actually changed
      const requestData: any = {};

      // Only include ISBN if it's actually being changed
      console.log("ISBN comparison details:");
      console.log("  Original ISBN:", selectedBook.isbn);
      console.log("  Formatted ISBN:", formattedISBN);
      console.log("  Normalized Original:", normalizedOriginalISBN);
      console.log("  Normalized Formatted:", normalizedFormattedISBN);
      console.log(
        "  Are they equal?",
        normalizedOriginalISBN === normalizedFormattedISBN
      );
      console.log("  Is ISBN changed?", isISBNChanged);

      if (isISBNChanged) {
        console.log("  Adding ISBN to request data");
        requestData.isbn = formattedISBN;
      } else {
        console.log("  ISBN not changed, not including in request");
      }

      // Only include other fields if they've changed from the original book
      if (bookFormData.title !== selectedBook.title) {
        requestData.title = bookFormData.title;
      }
      if (bookFormData.subtitle !== selectedBook.subtitle) {
        requestData.subtitle = bookFormData.subtitle;
      }
      if (getAuthorsString() !== selectedBook.author) {
        requestData.author = getAuthorsString();
      }
      if (bookFormData.publisher !== selectedBook.publisher) {
        requestData.publisher = bookFormData.publisher;
      }
      if (bookFormData.year !== selectedBook.year) {
        requestData.year = bookFormData.year;
      }
      if (formatEdition(bookFormData.edition) !== selectedBook.edition) {
        requestData.edition = formatEdition(bookFormData.edition);
      }
      if (bookFormData.category !== selectedBook.category) {
        requestData.category = bookFormData.category;
      }
      if (bookFormData.ddc !== selectedBook.ddcClassification) {
        requestData.ddc = bookFormData.ddc;
      }
      if (bookFormData.callNumber !== selectedBook.callNumber) {
        requestData.callNumber = bookFormData.callNumber;
      }
      if (bookFormData.location !== selectedBook.shelfLocation) {
        requestData.location = bookFormData.location;
      }
      if (parseInt(bookFormData.pages) !== selectedBook.pages) {
        requestData.pages = bookFormData.pages;
      }
      // Check if images changed
      const currentImages = JSON.stringify((selectedBook.images || []).sort());
      const newImages = JSON.stringify(images.sort());
      if (currentImages !== newImages) {
        requestData.images = images.length > 0 ? images : null;
      }

      // Check if there are any changes to update
      if (Object.keys(requestData).length === 0) {
        toast({
          title: "Info",
          description:
            "No changes detected. The book information remains the same.",
        });
        return;
      }

      console.log("Sending update request for book ID:", selectedBook.id);
      console.log("Request data:", requestData);
      console.log("Fields being updated:", Object.keys(requestData));
      console.log("Is ISBN in request data?", "isbn" in requestData);
      console.log("ISBN value in request:", requestData.isbn);

      const response = await fetch(`/api/books/${selectedBook.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        let errorMessage = "Failed to update book";

        console.log("Response not OK - Status:", response.status);
        console.log("Response Status Text:", response.statusText);

        try {
          const errorData = await response.json();
          console.log("API Error Response:", errorData);
          console.log("Response Status:", response.status);
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          // If we can't parse the error response, use the status text
          console.log("Could not parse error response:", parseError);
          console.log("Response Status:", response.status);
          console.log("Response Status Text:", response.statusText);
          errorMessage = response.statusText || errorMessage;
        }

        // Handle specific error cases
        if (
          response.status === 409 &&
          (errorMessage.includes("ISBN already exists") ||
            errorMessage.includes("Unique constraint") ||
            errorMessage.includes("Book_isbn_key"))
        ) {
          throw new Error(
            "A book with this ISBN already exists. Please use a different ISBN."
          );
        }

        throw new Error(errorMessage);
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

    if (isAddingCopy) return;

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

    setIsAddingCopy(true);
    try {
      const quantity =
        Number.isFinite(addCopyQuantity) && addCopyQuantity > 0
          ? addCopyQuantity
          : 1;
      const createdCopyIds: string[] = [];

      for (let i = 0; i < quantity; i++) {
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
            locationSpec: (copyFormData as any).locationSpec || undefined,
            userId: copyFormData.userId || null,
            dueDate: copyFormData.dueDate || null,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to add copy");
        }

        const newCopy = await response.json();
        createdCopyIds.push(newCopy.id);

        // Create condition history record for each new copy
        const currentLibrarian = users.find((u) => u.role === "LIBRARIAN");
        try {
          await fetch("/api/book-condition-history", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              bookCopyId: newCopy.id,
              newCondition: copyFormData.condition,
              reason: "New copy added to inventory",
              librarianId: currentLibrarian?.id || "system",
            }),
          });
        } catch (error) {
          console.error(
            "Failed to create condition history for new copy:",
            error
          );
        }
      }

      // Refresh the entire data once after adding all copies
      await fetchBooks();

      setIsAddCopyDialogOpen(false);
      resetCopyForm();
      setAddCopyQuantity(1);
      toast({
        title: "Success",
        description:
          quantity === 1
            ? `New copy added to "${selectedBook.title}".`
            : `${quantity} new copies added to "${selectedBook.title}".`,
      });
    } catch (error) {
      console.error("Error adding copy:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to add copy",
        variant: "destructive",
      });
    } finally {
      setIsAddingCopy(false);
    }
  };

  const handleEditCopy = async () => {
    if (!selectedCopy) return;

    if (isCopyUpdating) return;

    // Validate condition change if condition is being updated
    if (copyFormData.condition !== selectedCopy.condition) {
      const isValid = isValidConditionChange(
        selectedCopy.condition as BookCondition,
        copyFormData.condition as BookCondition
      );

      if (!isValid) {
        const errorMessage = getConditionChangeErrorMessage(
          selectedCopy.condition as BookCondition,
          copyFormData.condition as BookCondition
        );
        toast({
          title: "Invalid Condition Change",
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }
    }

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

    setIsCopyUpdating(true);
    try {
      // Check if we're changing from BORROWED to AVAILABLE (return process)
      const isReturning =
        selectedCopy.status === "BORROWED" &&
        copyFormData.status === "AVAILABLE";

      // Check if we're changing to BORROWED or RESERVED (borrow process)
      const isBorrowing =
        (selectedCopy.status !== "BORROWED" &&
          copyFormData.status === "BORROWED") ||
        (selectedCopy.status !== "RESERVED" &&
          copyFormData.status === "RESERVED");

      if (isReturning) {
        // Process return with fine calculation
        await processReturnWithFines(selectedCopy);
      } else {
        if (isBorrowing) {
          // Create borrow transaction
          await createBorrowTransaction(selectedCopy);
        }

        // Get current librarian for condition history
        const currentLibrarian = users.find((u) => u.role === "LIBRARIAN");

        // Regular copy update
        const response = await fetch(`/api/book-copies/${selectedCopy.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...copyFormData,
            librarianId: currentLibrarian?.id || "system",
            reason: `Condition updated via book inventory management - ${copyFormData.condition}`,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to update copy");
        }

        const updatedCopy = await response.json();
      }

      // Refresh the entire data to ensure consistency
      await fetchBooks();

      setIsEditCopyDialogOpen(false);
      setSelectedCopy(null);
      resetCopyForm();
      toast({
        title: "Success",
        description: isReturning
          ? "Book returned successfully with fine calculation."
          : isBorrowing
          ? "Book borrowed successfully with transaction created."
          : "Copy information updated successfully.",
      });
    } catch (error) {
      console.error("Error updating copy:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update copy",
        variant: "destructive",
      });
    } finally {
      setIsCopyUpdating(false);
    }
  };

  // Check borrowing eligibility for a user
  const checkBorrowingEligibility = async (userId: string) => {
    try {
      const user = users.find((u) => u.id === userId);
      if (!user) {
        return { eligible: false, reason: "User not found" };
      }

      // Check if user account is active
      if (user.status !== "ACTIVE") {
        return { eligible: false, reason: "User account is not active" };
      }

      // Get user's current active borrows
      const response = await fetch(
        `/api/borrow-transactions?userId=${userId}&status=ACTIVE`
      );
      if (!response.ok) {
        return {
          eligible: false,
          reason: "Failed to fetch user's borrow history",
        };
      }

      const activeBorrows = await response.json();
      const currentBorrows = activeBorrows.filter(
        (borrow: any) => borrow.status === "ACTIVE"
      );

      // Check for overdue books
      const overdueBorrows = currentBorrows.filter(
        (borrow: any) => new Date(borrow.dueDate) < new Date()
      );

      if (overdueBorrows.length > 0) {
        return {
          eligible: false,
          reason: `User has ${overdueBorrows.length} overdue book(s) and cannot borrow new ones`,
          currentBorrows: currentBorrows.length,
          overdueCount: overdueBorrows.length,
        };
      }

      // Note: Fines check would be implemented here if we had fines data
      // For now, we rely on the API to handle fines validation

      if (user.role === "TEACHER") {
        // Teachers have no book limit but semester-based due dates
        return {
          eligible: true,
          maxBooks: -1, // No limit
          maxDays: 120, // End of semester (approximately 4 months)
          currentBorrows: currentBorrows.length,
          reason: "Teacher - unlimited books, semester due date",
        };
      } else if (user.role === "STUDENT") {
        // Students: max 3 books, 3 days each
        const maxBooks = 3;
        const maxDays = 3;

        if (currentBorrows.length >= maxBooks) {
          return {
            eligible: false,
            reason: `Student limit reached. Maximum ${maxBooks} books allowed.`,
            maxBooks,
            maxDays,
            currentBorrows: currentBorrows.length,
          };
        }

        return {
          eligible: true,
          maxBooks,
          maxDays,
          currentBorrows: currentBorrows.length,
          reason: `Student - ${maxBooks} books max, ${maxDays} days each`,
        };
      } else {
        return { eligible: false, reason: "Invalid user role" };
      }
    } catch (error) {
      console.error("Error checking borrowing eligibility:", error);
      return { eligible: false, reason: "Error checking eligibility" };
    }
  };

  // Calculate due date based on user role
  const calculateDueDate = (userRole: string) => {
    const today = new Date();

    if (userRole === "TEACHER") {
      // End of semester (approximately 4 months from now)
      const endOfSemester = new Date(today);
      endOfSemester.setMonth(endOfSemester.getMonth() + 4);
      return endOfSemester.toISOString().split("T")[0];
    } else if (userRole === "STUDENT") {
      // 3 days from now
      const dueDate = new Date(today);
      dueDate.setDate(dueDate.getDate() + 3);
      return dueDate.toISOString().split("T")[0];
    }

    return today.toISOString().split("T")[0];
  };

  // Create borrow transaction
  const createBorrowTransaction = async (copy: BookCopy) => {
    try {
      // Validate user can borrow
      const eligibility = await checkBorrowingEligibility(copyFormData.userId);
      if (!eligibility.eligible) {
        throw new Error(eligibility.reason);
      }

      // Overdue check is already handled in checkBorrowingEligibility function
      // No additional check needed here since the API will also validate this

      // Get current librarian (for demo, using first librarian found)
      const currentLibrarian = users.find((u) => u.role === "LIBRARIAN");
      if (!currentLibrarian) {
        throw new Error("No librarian found to process borrow");
      }

      // Create borrow transaction
      const response = await fetch("/api/borrow-transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: copyFormData.userId,
          bookCopyId: copy.id,
          initialCondition: copyFormData.condition,
          librarianId: currentLibrarian.id,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || "Failed to create borrow transaction"
        );
      }
    } catch (error) {
      console.error("Error creating borrow transaction:", error);
      throw error;
    }
  };

  // User Borrowing Info Component
  const UserBorrowingInfo = ({ userId }: { userId: string }) => {
    const [eligibility, setEligibility] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
      const fetchEligibility = async () => {
        setLoading(true);
        try {
          const result = await checkBorrowingEligibility(userId);
          setEligibility(result);
        } catch (error) {
          console.error("Error fetching eligibility:", error);
        } finally {
          setLoading(false);
        }
      };

      if (userId) {
        fetchEligibility();
      }
    }, [userId]);

    if (loading) {
      return (
        <div className="p-2 bg-slate-50 rounded text-xs text-slate-600">
          Loading user information...
        </div>
      );
    }

    if (!eligibility) {
      return null;
    }

    const user = users.find((u) => u.id === userId);
    if (!user) return null;

    return (
      <div
        className={`p-3 rounded-lg text-xs ${
          eligibility.eligible
            ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
            : "bg-red-50 border border-red-200 text-red-800"
        }`}
      >
        <div className="font-medium mb-1">
          {user.firstName} {user.lastName} ({user.role})
        </div>
        <div className="space-y-1">
          {eligibility.eligible ? (
            <>
              <div>✅ {eligibility.reason}</div>
              <div>Current borrows: {eligibility.currentBorrows}</div>
              {user.role === "STUDENT" && (
                <div>
                  Available slots:{" "}
                  {eligibility.maxBooks - eligibility.currentBorrows}
                </div>
              )}
            </>
          ) : (
            <>
              <div>❌ {eligibility.reason}</div>
              <div>Current borrows: {eligibility.currentBorrows}</div>
              {user.role === "STUDENT" && (
                <div>Limit: {eligibility.maxBooks} books</div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  // Process return with fine calculation
  const processReturnWithFines = async (copy: BookCopy) => {
    try {
      console.log("Processing return for copy:", copy.id);

      // Find the active borrow transaction for this copy
      const response = await fetch(
        `/api/borrow-transactions?bookCopyId=${copy.id}&status=ACTIVE`
      );
      console.log("API response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("API error response:", errorText);
        throw new Error(
          `Failed to fetch borrow transaction: ${response.status} ${errorText}`
        );
      }

      const borrowTransactions = await response.json();
      console.log("Found borrow transactions:", borrowTransactions);

      const activeBorrow = borrowTransactions.find(
        (t: any) => t.bookCopyId === copy.id && t.status === "ACTIVE"
      );
      console.log("Active borrow found:", activeBorrow);

      if (!activeBorrow) {
        // Try alternative approach - search without status filter
        console.log("No active borrow found, trying without status filter...");
        const altResponse = await fetch(
          `/api/borrow-transactions?bookCopyId=${copy.id}`
        );
        if (altResponse.ok) {
          const allTransactions = await altResponse.json();
          console.log("All transactions for copy:", allTransactions);

          // Look for any transaction with this copy that might be active
          const anyBorrow = allTransactions.find(
            (t: any) =>
              t.bookCopyId === copy.id &&
              (t.status === "ACTIVE" || t.status === "OVERDUE")
          );

          if (anyBorrow) {
            console.log("Found alternative borrow transaction:", anyBorrow);
            // Use this transaction for return processing
            await processReturnTransaction(anyBorrow, copy);
            return;
          }
        }

        throw new Error(
          "No active borrow transaction found for this copy. Please check if the copy was properly borrowed."
        );
      }

      // Process the main transaction
      await processReturnTransaction(activeBorrow, copy);
    } catch (error) {
      console.error("Error processing return:", error);
      throw error;
    }
  };

  // Helper function to process return transaction
  const processReturnTransaction = async (borrow: any, copy: BookCopy) => {
    // Calculate overdue status and fines
    const getBorrowStatus = (borrow: any) => {
      const dueDate = new Date(borrow.dueDate);
      const today = new Date();
      const daysOverdue = Math.max(
        Math.ceil(
          (today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)
        ),
        0
      );
      const isOverdue = daysOverdue > 0;

      let fineAmount = 0;
      if (daysOverdue > 0) {
        if (daysOverdue === 1) {
          fineAmount = 2; // Day 1: ₱2
        } else if (daysOverdue <= 25) {
          fineAmount = 2 + (daysOverdue - 1); // ₱2 for first day + ₱1 for each additional day
        } else {
          // After 25 days, fine doubles
          const doubledAmount = 2 + 24; // ₱2 + ₱24 = ₱26
          const additionalDays = daysOverdue - 25;
          const additionalAmount = additionalDays * 2; // ₱2 per day after 25 days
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

    const status = getBorrowStatus(borrow);

    // Show fine notification if overdue
    if (status.isOverdue) {
      toast({
        title: "Overdue Book Returned",
        description: `Book is ${
          status.daysOverdue
        } days overdue. Fine amount: ₱${status.fineAmount.toFixed(
          2
        )}. User will be notified of the fine.`,
        variant: "destructive",
      });
    }

    // Validate borrow transaction has required fields
    if (!borrow.userId || !borrow.bookId || !borrow.bookCopyId) {
      throw new Error(
        "Borrow transaction missing required fields (userId, bookId, or bookCopyId)"
      );
    }

    // Get current librarian (for demo, using first librarian found)
    const currentLibrarian = users.find((u) => u.role === "LIBRARIAN");
    if (!currentLibrarian) {
      throw new Error("No librarian found to process return");
    }

    // Create return transaction
    const returnResponse = await fetch("/api/return-transactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        borrowTransactionId: borrow.id,
        userId: borrow.userId, // Add the user ID from the borrow transaction
        bookId: borrow.bookId, // Add the book ID from the borrow transaction
        bookCopyId: borrow.bookCopyId, // Add the book copy ID from the borrow transaction
        returnCondition: copyFormData.condition || "GOOD", // Default to GOOD if not specified
        librarianId: currentLibrarian.id,
        notes: `Returned via copy management. Fine: ₱${status.fineAmount.toFixed(
          2
        )}`,
      }),
    });

    if (!returnResponse.ok) {
      const errorText = await returnResponse.text();
      console.error(
        "Return transaction creation failed:",
        returnResponse.status,
        errorText
      );
      throw new Error(
        `Failed to create return transaction: ${returnResponse.status} ${errorText}`
      );
    }

    // Update copy status to AVAILABLE
    const copyResponse = await fetch(`/api/book-copies/${copy.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...copyFormData,
        status: "AVAILABLE",
      }),
    });

    if (!copyResponse.ok) {
      const errorText = await copyResponse.text();
      console.error(
        "Copy status update failed:",
        copyResponse.status,
        errorText
      );
      throw new Error(
        `Failed to update copy status: ${copyResponse.status} ${errorText}`
      );
    }

    // Notify other modules to refresh overdue/fines lists
    try {
      window.dispatchEvent(
        new CustomEvent("fineProcessed", {
          detail: { action: "RETURNED", borrowId: borrow.id },
        })
      );
    } catch (_) {}

    // Success toast
    toast({
      title: "Return Processed Successfully",
      description: "Overdue & Fines modules will refresh shortly.",
    });
  };

  const handleDeleteCopy = async (copy: BookCopy) => {
    console.log("handleDeleteCopy called with copy:", copy);
    console.log("Archive reason:", copy.archiveReason);

    if (!copy.archiveReason) {
      toast({
        title: "Error",
        description: "Please select a reason for archiving this copy.",
        variant: "destructive",
      });
      return;
    }

    setIsArchiveLoading(copy.id);
    try {
      console.log(
        "Sending archive request for copy:",
        copy.id,
        "with reason:",
        copy.archiveReason
      );

      const response = await fetch(`/api/book-copies/${copy.id}/archive`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason: copy.archiveReason,
        }),
      });

      console.log("Archive response status:", response.status);

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Archive API error:", errorData);
        throw new Error(errorData.error || "Failed to archive copy");
      }

      const result = await response.json();
      console.log("Archive successful:", result);

      // Refresh the data to get updated copy status and book counts
      await Promise.all([
        fetchBooks(),
        fetchBookCopies(),
        fetchArchivedBookCopies(),
      ]);
      toast({
        title: "Success",
        description:
          "Book copy archived successfully. You can view it in the Archived tab.",
      });
    } catch (error) {
      console.error("Error archiving copy:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to archive copy",
        variant: "destructive",
      });
    } finally {
      setIsArchiveLoading(null);
    }
  };

  // Handle bulk archive of multiple copies
  const handleBulkArchive = async () => {
    if (!bulkArchiveReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for archiving these copies.",
        variant: "destructive",
      });
      return;
    }

    if (selectedCopies.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one copy to archive.",
        variant: "destructive",
      });
      return;
    }

    try {
      const archivePromises = selectedCopies.map((copyId) =>
        fetch(`/api/book-copies/${copyId}/archive`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: bulkArchiveReason,
          }),
        })
      );

      const responses = await Promise.all(archivePromises);

      // Check if all requests were successful
      const failedRequests = responses.filter((response) => !response.ok);

      if (failedRequests.length > 0) {
        throw new Error(`${failedRequests.length} copies failed to archive`);
      }

      // Refresh the entire data to ensure consistency
      await Promise.all([
        fetchBooks(),
        fetchBookCopies(),
        fetchArchivedBookCopies(),
      ]);

      toast({
        title: "Success",
        description: `${selectedCopies.length} book copies archived successfully. You can view them in the Archived tab.`,
      });

      // Reset selection and close dialog
      setSelectedCopies([]);
      setIsBulkArchiveDialogOpen(false);
      setBulkArchiveReason("");
    } catch (error) {
      console.error("Error bulk archiving copies:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to archive copies",
        variant: "destructive",
      });
    }
  };

  // Handle copy selection
  const handleCopySelection = (copyId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedCopies((prev) => [...prev, copyId]);
    } else {
      setSelectedCopies((prev) => prev.filter((id) => id !== copyId));
    }
  };

  // Handle select all copies
  const handleSelectAllCopies = (isSelected: boolean) => {
    if (isSelected) {
      setSelectedCopies(copiesPagination.paginatedData.map((copy) => copy.id));
    } else {
      setSelectedCopies([]);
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
      shelfLocationPrefix: (book as any).shelfLocationPrefix || "Fi",
      images: book.images || [],
    });
    // Set preview if images exist
    if (book.images && book.images.length > 0) {
      setImagePreviews(book.images);
    } else {
      setImagePreviews([]);
    }
    setImageFiles([]);
    setIsEditBookDialogOpen(true);
  };

  // Handle book images file selection
  const handleImageFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Validate all files
    const validFiles: File[] = [];
    for (const file of files) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Error",
          description: `${file.name} is not an image file`,
          variant: "destructive",
        });
        continue;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Error",
          description: `${file.name} is too large (max 5MB)`,
          variant: "destructive",
        });
        continue;
      }

      validFiles.push(file);
    }

    // Limit to 5 images max
    const filesToAdd = validFiles.slice(0, 5 - imageFiles.length);
    if (filesToAdd.length < validFiles.length) {
      toast({
        title: "Info",
        description: `Only ${filesToAdd.length} image(s) added. Maximum 5 images per book.`,
      });
    }

    setImageFiles((prev) => [...prev, ...filesToAdd]);

    // Create previews
    filesToAdd.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  // Remove image from preview
  const removeImagePreview = (index: number) => {
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    // Also remove from bookFormData.images if it exists
    if (bookFormData.images && bookFormData.images.length > index) {
      const updatedImages = bookFormData.images.filter((_, i) => i !== index);
      setBookFormData((prev) => ({ ...prev, images: updatedImages }));
    }
  };

  // Upload book images to Cloudinary
  const uploadBookImages = async (): Promise<string[]> => {
    const uploadedUrls: string[] = [];
    
    // Keep existing images that are still in previews (not removed)
    // Match existing images with previews to determine which to keep
    const existingImages = bookFormData.images || [];
    
    // Add existing images that match previews (previews starting with http/https are existing images)
    imagePreviews.forEach((preview, idx) => {
      if (preview.startsWith('http://') || preview.startsWith('https://')) {
        // This is an existing image, find it in bookFormData.images
        const existingIdx = existingImages.findIndex(img => img === preview);
        if (existingIdx >= 0) {
          uploadedUrls.push(existingImages[existingIdx]);
        }
      }
    });

    if (imageFiles.length === 0) {
      return uploadedUrls;
    }

    setIsUploadingImages(true);
    try {
      for (const file of imageFiles) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("type", "bookImage");
        formData.append("bookId", selectedBook?.id || `book_${Date.now()}`);

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error(`Failed to upload image ${file.name}:`, errorData);
          continue; // Skip failed uploads but continue with others
        }

        const result = await response.json();
        if (result.success && result.data?.url) {
          uploadedUrls.push(result.data.url);
        }
      }

      if (uploadedUrls.length === 0 && imageFiles.length > 0) {
        throw new Error("Failed to upload images");
      }
    } catch (error) {
      console.error("Error uploading images:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to upload some images",
        variant: "destructive",
      });
    } finally {
      setIsUploadingImages(false);
    }

    return uploadedUrls;
  };

  const openEditCopyDialog = async (copy: BookCopy) => {
    setSelectedCopy(copy);

    // Initialize form data
    let formData = {
      condition: copy.condition,
      status: copy.status,
      location: copy.location,
      userId: "",
      dueDate: "",
    };

    // If copy is borrowed or reserved, try to get the associated user and due date
    if (copy.status === "BORROWED" || copy.status === "RESERVED") {
      try {
        // Fetch the active borrow transaction for this copy
        const response = await fetch(
          `/api/borrow-transactions?bookCopyId=${copy.id}&status=ACTIVE`
        );
        if (response.ok) {
          const borrowTransactions = await response.json();
          const activeBorrow = borrowTransactions.find(
            (t: any) => t.bookCopyId === copy.id && t.status === "ACTIVE"
          );

          if (activeBorrow) {
            formData.userId = activeBorrow.userId || "";
            formData.dueDate = activeBorrow.dueDate
              ? new Date(activeBorrow.dueDate).toISOString().split("T")[0]
              : "";
          }
        }
      } catch (error) {
        console.error("Error fetching borrow transaction:", error);
        // Continue with empty user/due date if fetch fails
      }
    }

    setCopyFormData({
      ...formData,
      locationSpec: (formData as any).locationSpec || "",
    });
    setIsEditCopyDialogOpen(true);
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

    return matchesSearch;
  });

  const filteredCopies = (Array.isArray(bookCopies) ? bookCopies : []).filter(
    (copy) => {
      if (!copy || typeof copy !== "object") return false;

      const book = (Array.isArray(books) ? books : []).find(
        (b) => b && b.id === copy.bookId
      );
      if (!book) return false;

      const matchesSearch =
        searchTerm === "" ||
        (book.title &&
          book.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (book.author &&
          book.author.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (copy.id && copy.id.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus =
        statusFilter === "all" ||
        (copy.status &&
          copy.status.toLowerCase() === statusFilter.toLowerCase());
      const matchesCondition =
        conditionFilter === "all" ||
        (copy.condition &&
          copy.condition.toLowerCase() === conditionFilter.toLowerCase());

      return matchesSearch && matchesStatus && matchesCondition;
    }
  );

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
        book.callNumber.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDate =
      archiveDateFilter === "" ||
      (book.deletionDate && book.deletionDate.includes(archiveDateFilter));

    return matchesSearch && matchesDate;
  });

  const filteredArchivedBookCopies = (
    Array.isArray(archivedBookCopies) ? archivedBookCopies : []
  ).filter((copy) => {
    if (!copy || typeof copy !== "object") return false;

    const matchesSearch =
      searchTerm === "" ||
      (copy.book?.title &&
        copy.book.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (copy.book?.author &&
        copy.book.author.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (copy.book?.isbn && copy.book.isbn.includes(searchTerm)) ||
      (copy.id && copy.id.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDate =
      archiveDateFilter === "" ||
      (copy.archiveDate && copy.archiveDate.includes(archiveDateFilter));

    return matchesSearch && matchesDate;
  });

  // Pagination hooks for each tab
  const booksPagination = usePagination({
    data: filteredBooks,
    itemsPerPage,
  });

  const copiesPagination = usePagination({
    data: filteredCopies,
    itemsPerPage,
  });

  const archivedBooksPagination = usePagination({
    data: filteredArchivedBooks,
    itemsPerPage,
  });

  const archivedCopiesPagination = usePagination({
    data: filteredArchivedBookCopies,
    itemsPerPage,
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
          <Badge className="bg-yellow-300 text-yellow-900 border-yellow-300">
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
        <div className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="flex space-x-4">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-28" />
          </div>
          <SkeletonTable />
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
    const [bookCopiesCount, setBookCopiesCount] = useState(0);

    // Fetch book copies count when dialog opens
    const fetchBookCopiesCount = async () => {
      try {
        const response = await fetch(`/api/books/${book.id}/copies`);
        if (response.ok) {
          const copies = await response.json();
          const activeCopies = copies.filter(
            (copy: any) => !["LOST", "DAMAGED"].includes(copy.status)
          );
          setBookCopiesCount(activeCopies.length);
        }
      } catch (error) {
        console.error("Failed to fetch book copies count:", error);
        setBookCopiesCount(0);
      }
    };

    const handleDeleteClick = async () => {
      if (!localDeletionReason.trim()) {
        toast({
          title: "Error",
          description: "Please select a reason for archiving this book.",
          variant: "destructive",
        });
        return;
      }

      try {
        // Call the archive API
        const response = await fetch(`/api/books/${book.id}/archive`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: localDeletionReason,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to archive book");
        }

        const result = await response.json();

        // Refresh both active and archived books
        await Promise.all([fetchBooks(), fetchArchivedBooks()]);

        // Close dialog and reset
        setIsOpen(false);
        setLocalDeletionReason("");

        // Show success message with copies info
        toast({
          title: "Success",
          description: `"${book.title}" and ${
            result.archivedCopiesCount || bookCopiesCount
          } copies have been successfully archived. You can view them in the Archived Books tab.`,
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

    return (
      <AlertDialog
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          if (open) {
            fetchBookCopiesCount();
          }
        }}
      >
        <AlertDialogTrigger asChild>
          <Button {...({ variant: "ghost", size: "sm" } as any)}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Book</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-2">
                <p>
                  Please provide a reason for archiving "{book.title}" from the
                  inventory.
                </p>
                {bookCopiesCount > 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                    <div className="flex items-start">
                      <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 mr-2 flex-shrink-0" />
                      <div className="text-sm text-yellow-800">
                        <p className="font-medium">
                          Warning: This will also archive all book copies!
                        </p>
                        <p>
                          All {bookCopiesCount} active copy
                          {bookCopiesCount > 1 ? "ies" : ""} of this book will
                          be archived along with the book record.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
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

  const handleRecoverBook = (archivedBook: Book) => {
    setSelectedRecoveryItem({ type: "book", item: archivedBook });
    setRecoveryNotes("");
    setRecoveryCondition("");
    setIsRecoveryDialogOpen(true);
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

  // Recover archived book copy
  const handleRecoverBookCopy = (archivedCopy: BookCopy) => {
    setSelectedRecoveryItem({ type: "copy", item: archivedCopy });
    setRecoveryNotes("");
    setRecoveryCondition("");
    setIsRecoveryDialogOpen(true);
  };

  // Process recovery with notes and condition
  const handleProcessRecovery = async () => {
    if (!selectedRecoveryItem || !recoveryNotes.trim() || !recoveryCondition) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setIsRecoveryLoading(true);
    try {
      const endpoint =
        selectedRecoveryItem.type === "book"
          ? `/api/books/${selectedRecoveryItem.item.id}/restore`
          : `/api/book-copies/${selectedRecoveryItem.item.id}/restore`;

      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recoveryNotes: recoveryNotes.trim(),
          recoveryCondition: recoveryCondition,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to restore item");
      }

      // Refresh data
      if (selectedRecoveryItem.type === "book") {
        await Promise.all([fetchBooks(), fetchArchivedBooks()]);
      } else {
        // When restoring a copy, also refresh books list since the book might be restored too
        await Promise.all([
          fetchBooks(), 
          fetchArchivedBooks(), 
          fetchBookCopies(), 
          fetchArchivedBookCopies()
        ]);
      }

      // Close dialog and reset state
      setIsRecoveryDialogOpen(false);
      setSelectedRecoveryItem(null);
      setRecoveryNotes("");
      setRecoveryCondition("");

      toast({
        title: "Success",
        description: `${
          selectedRecoveryItem.type === "book" ? "Book" : "Book copy"
        } restored successfully with recovery notes`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to restore item",
        variant: "destructive",
      });
    } finally {
      setIsRecoveryLoading(false);
    }
  };

  // Permanently delete archived book copy
  const handlePermanentlyDeleteBookCopy = async (archivedCopy: BookCopy) => {
    try {
      const response = await fetch(
        `/api/book-copies/${archivedCopy.id}/permanent-delete`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || "Failed to permanently delete book copy"
        );
      }

      // Refresh archived book copies
      await fetchArchivedBookCopies();

      toast({
        title: "Success",
        description: "Book copy permanently deleted",
      });
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to permanently delete book copy",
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
            bookCopies={
              (Array.isArray(books) ? books : []).flatMap((book) =>
                (book && Array.isArray(book.copies) ? book.copies : [])
                  .filter((copy) => copy && copy.status !== "ARCHIVED")
                  .map((copy) => ({
                    id: copy.id,
                    bookId: copy.bookId,
                    copyNumber: copy.copyNumber,
                    condition: copy.condition,
                    status: (copy.status === "ARCHIVED"
                      ? "LOST"
                      : copy.status) as
                      | "AVAILABLE"
                      | "BORROWED"
                      | "RESERVED"
                      | "LOST"
                      | "DAMAGED",
                    location: copy.location,
                    book: {
                      id: book.id,
                      title: book.title,
                      author: book.author,
                      isbn: book.isbn,
                    },
                  }))
              ) as any
            }
          />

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
                          // Only allow digits, hyphens, spaces, and X for ISBN-10
                          const cleanValue = value.replace(/[^0-9\-\sX]/gi, "");
                          // Limit to reasonable length (13 digits + formatting)
                          if (cleanValue.replace(/[-\s]/g, "").length <= 13) {
                            handleBookInputChange("isbn", cleanValue);
                            // Auto-format ISBN as user type
                            if (cleanValue.replace(/[-\s]/g, "").length >= 10) {
                              const formatted = formatISBN(cleanValue);
                              if (formatted !== cleanValue) {
                                // Update with formatted version
                                setTimeout(() => {
                                  setBookFormData((prev) => ({
                                    ...prev,
                                    isbn: formatted,
                                  }));
                                }, 100);
                              }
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
                      <div className="flex gap-2">
                      <Input
                        id="callNumber"
                        placeholder="004.0 SMI"
                        value={bookFormData.callNumber}
                        onChange={(e) =>
                          handleBookInputChange("callNumber", e.target.value)
                        }
                          list={`callNumber-list-${isAddBookDialogOpen ? 'add' : 'edit'}`}
                          className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0 flex-1"
                      />
                        <datalist id={`callNumber-list-${isAddBookDialogOpen ? 'add' : 'edit'}`}>
                          {callNumberOptions.map((callNumber) => (
                            <option key={callNumber} value={callNumber} />
                          ))}
                        </datalist>
                        {callNumberOptions.length > 0 && (
                          <Select
                            value={bookFormData.callNumber || ""}
                            onValueChange={(value) => {
                              handleBookInputChange("callNumber", value);
                            }}
                          >
                            <SelectTrigger className="w-32 h-auto text-xs border border-gray-300">
                              <SelectValue placeholder="Choose..." />
                            </SelectTrigger>
                            <SelectContent>
                              {callNumberOptions.slice(0, 50).map((callNumber) => (
                                <SelectItem key={callNumber} value={callNumber}>
                                  {callNumber}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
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
                    <div className="flex items-center justify-between">
                    <Label
                      htmlFor="author"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Author(s)
                    </Label>
                      {authorOptions.length > 0 && (
                        <Select
                          value=""
                          onValueChange={(value) => {
                            if (value) {
                              // Parse author name (format: "FirstName MiddleInitial LastName" or "FirstName LastName")
                              const parts = value.trim().split(/\s+/);
                              if (parts.length >= 2) {
                                const firstName = parts[0];
                                const lastName = parts[parts.length - 1];
                                const middleInitial = parts.length > 2 ? parts[1] : "";
                                
                                // Update first author or add new one
                                if (bookFormData.authors[0]?.firstName === "" && bookFormData.authors[0]?.lastName === "") {
                                  updateAuthor(0, "firstName", firstName);
                                  if (middleInitial) updateAuthor(0, "middleInitial", middleInitial);
                                  updateAuthor(0, "lastName", lastName);
                                } else {
                                  // Add as new author
                                  addAuthor();
                                  setTimeout(() => {
                                    const newIndex = bookFormData.authors.length;
                                    updateAuthor(newIndex, "firstName", firstName);
                                    if (middleInitial) updateAuthor(newIndex, "middleInitial", middleInitial);
                                    updateAuthor(newIndex, "lastName", lastName);
                                  }, 100);
                                }
                              }
                            }
                          }}
                        >
                          <SelectTrigger className="w-40 h-8 text-xs border border-gray-300">
                            <SelectValue placeholder="Quick Select..." />
                          </SelectTrigger>
                          <SelectContent>
                            {authorOptions.slice(0, 50).map((author) => (
                              <SelectItem key={author} value={author}>
                                {author.length > 30 ? `${author.substring(0, 30)}...` : author}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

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
                                  // Only allow single letters
                                  if (
                                    value.length <= 1 &&
                                    /^[A-Za-z]*$/.test(value)
                                  ) {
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
                      <div className="flex gap-2">
                      <Input
                        id="publisher"
                        placeholder="e.g., Addison-Wesley Professional"
                        value={bookFormData.publisher}
                        onChange={(e) =>
                          handleBookInputChange("publisher", e.target.value)
                        }
                          list={`publisher-list-${isAddBookDialogOpen ? 'add' : 'edit'}`}
                          className="border-0 p-0 h-9 text-sm focus-visible:ring-0 focus-visible:ring-offset-0 flex-1"
                      />
                        <datalist id={`publisher-list-${isAddBookDialogOpen ? 'add' : 'edit'}`}>
                          {publisherOptions.map((publisher) => (
                            <option key={publisher} value={publisher} />
                          ))}
                        </datalist>
                        {publisherOptions.length > 0 && (
                          <Select
                            value={bookFormData.publisher || ""}
                            onValueChange={(value) => {
                              handleBookInputChange("publisher", value);
                            }}
                          >
                            <SelectTrigger className="w-32 h-9 text-xs border border-gray-300">
                              <SelectValue placeholder="Choose..." />
                            </SelectTrigger>
                            <SelectContent>
                              {publisherOptions.slice(0, 50).map((publisher) => (
                                <SelectItem key={publisher} value={publisher}>
                                  {publisher.length > 20 ? `${publisher.substring(0, 20)}...` : publisher}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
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
                      <Input
                        id="year"
                        type="number"
                        placeholder="2024"
                        value={bookFormData.year}
                        onChange={(e) =>
                          handleBookInputChange("year", e.target.value)
                        }
                        className="border-0 p-0 h-9 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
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

                {/* Book Images Upload */}
                <div className="grid gap-3">
                  <Label
                    htmlFor="bookImages"
                    className="text-sm font-semibold text-gray-700"
                  >
                    Book Images (Up to 5 images)
                  </Label>
                  <div className="border border-gray-200 rounded-lg p-4 bg-white">
                    {/* Image Previews Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
                      {imagePreviews.map((preview, index) => (
                        <div key={index} className="relative">
                          <img
                            src={preview}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg border border-gray-200 shadow-sm"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeImagePreview(index)}
                            className="absolute top-1 right-1 h-6 w-6 p-0 bg-red-500 hover:bg-red-600 text-white rounded-full"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                      {imagePreviews.length < 5 && (
                        <div className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                          <div className="text-center text-xs text-gray-500">
                            <ImageIcon className="w-6 h-6 mx-auto mb-1 text-gray-400" />
                            <p>Add image</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Upload Controls */}
                    <div className="space-y-3">
                      <div>
                        <Input
                          id="bookImages"
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleImageFilesChange}
                          className="text-sm"
                          disabled={isUploadingImages || imagePreviews.length >= 5}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Upload book images (JPG, PNG, max 5MB each). You can add up to 5 images per book.
                        </p>
                        {imagePreviews.length >= 5 && (
                          <p className="text-xs text-amber-600 mt-1">
                            Maximum 5 images reached. Remove an image to add more.
                          </p>
                        )}
                      </div>
                      {isUploadingImages && (
                        <div className="flex items-center gap-2 text-sm text-blue-600">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Uploading images...</span>
                        </div>
                      )}
                      {imagePreviews.length > 0 && !isUploadingImages && (
                        <p className="text-xs text-green-600">
                          ✓ {imagePreviews.length} image(s) ready to upload
                        </p>
                      )}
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
                      htmlFor="shelfLocationPrefix"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Shelf Location (Base)
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Select
                        value={bookFormData.shelfLocationPrefix}
                        onValueChange={(value: string) =>
                          handleBookInputChange("shelfLocationPrefix", value)
                        }
                      >
                        <SelectTrigger className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0">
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
                          <SelectItem value="Fi/E">
                            Fi/E — Elementary
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid gap-3">
                    <Label
                      htmlFor="location"
                      className="text-sm font-semibold text-gray-700"
                    >
                      Specification (optional)
                    </Label>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white">
                      <Input
                        id="location"
                        placeholder="e.g., A-1-01"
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
            Books ({booksPagination.totalItems})
          </TabsTrigger>
          <TabsTrigger value="copies" className="flex items-center">
            <Copy className="w-4 h-4 mr-2" />
            Copies ({copiesPagination.totalItems})
          </TabsTrigger>
          <TabsTrigger value="archived" className="flex items-center">
            <History className="w-4 h-4 mr-2" />
            Archived ({archivedCopiesPagination.totalItems})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="books">
          <div className="bg-white rounded-lg shadow">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Image</TableHead>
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
                {booksPagination.paginatedData.map((book) => (
                  <TableRow key={book.id}>
                    <TableCell>
                      {book.images && book.images.length > 0 ? (
                        <div 
                          className="w-16 h-20 cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => {
                            setSelectedBook(book);
                            setIsViewBookDialogOpen(true);
                          }}
                        >
                          <img
                            src={book.images[0]}
                            alt={book.title}
                            className="w-full h-full object-cover rounded border border-gray-200"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                      ) : (
                        <div className="w-16 h-20 border-2 border-dashed border-gray-300 rounded flex items-center justify-center bg-gray-50">
                          <ImageIcon className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                    </TableCell>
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
                              location:
                                (book as any).shelfLocationPrefix ||
                                book.shelfLocation,
                              locationSpec: "",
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

            {/* Pagination Controls for Books */}
            {booksPagination.totalItems > 0 && (
              <div className="border-t border-gray-200 bg-gray-50 px-6">
                <PaginationControls
                  currentPage={booksPagination.currentPage}
                  totalPages={booksPagination.totalPages}
                  totalItems={booksPagination.totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={booksPagination.goToPage}
                  onItemsPerPageChange={setItemsPerPage}
                  showItemsPerPageSelector={true}
                  className="py-4"
                />
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="copies">
          <div className="bg-white rounded-lg shadow">
            {/* Bulk Actions Header */}
            {selectedCopies.length > 0 && (
              <div className="p-4 border-b border-gray-200 bg-blue-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-medium text-blue-700">
                      {selectedCopies.length} copy
                      {selectedCopies.length > 1 ? "ies" : ""} selected
                    </span>
                    <Button
                      onClick={() => setIsBulkArchiveDialogOpen(true)}
                      variant="destructive"
                      size="sm"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Archive Selected
                    </Button>
                  </div>
                  <Button
                    onClick={() => setSelectedCopies([])}
                    variant="ghost"
                    size="sm"
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        selectedCopies.length ===
                          copiesPagination.paginatedData.length &&
                        copiesPagination.paginatedData.length > 0
                      }
                      onCheckedChange={handleSelectAllCopies}
                    />
                  </TableHead>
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
                {copiesPagination.paginatedData.map((copy) => {
                  const book = books.find((b) => b.id === copy.bookId);
                  const isSelected = selectedCopies.includes(copy.id);
                  return (
                    <TableRow
                      key={copy.id}
                      className={isSelected ? "bg-blue-50" : ""}
                    >
                      <TableCell>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) =>
                            handleCopySelection(copy.id, checked as boolean)
                          }
                        />
                      </TableCell>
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
                          <span className="text-gray-500">None</span>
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
                            {new Date(copy.dueDate).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-gray-500">Not applicable</span>
                        )}
                      </TableCell>
                      <TableCell>{copy.location}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className="w-16 h-16 flex items-center justify-center">
                            <QRCode
                              bookId={copy.bookId}
                              isbn={book?.isbn || ""}
                              bookCopyId={copy.id}
                              title={book?.title}
                              copyNumber={copy.copyNumber}
                              size={64}
                              showActions={false}
                              className="block"
                              hideLabels
                              variant="compact"
                            />
                          </div>
                          <Button
                            {...({ variant: "ghost", size: "sm" } as any)}
                            onClick={() =>
                              openEditCopyDialog(copy).catch(console.error)
                            }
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
                                  Please provide a reason for archiving this
                                  book copy. The copy will be marked as lost and
                                  removed from circulation.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <div className="grid gap-2 py-4">
                                <Label htmlFor="archiveReason">
                                  Reason for Archiving
                                </Label>
                                <Select
                                  value={
                                    selectedCopy?.id === copy.id
                                      ? selectedCopy?.archiveReason || ""
                                      : copy.archiveReason || ""
                                  }
                                  onValueChange={(value) => {
                                    console.log(
                                      "Archive reason selected:",
                                      value,
                                      "for copy:",
                                      copy.id
                                    );
                                    setSelectedCopy({
                                      ...copy,
                                      archiveReason: value,
                                    });
                                  }}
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
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => {
                                    const copyToArchive =
                                      selectedCopy?.id === copy.id
                                        ? selectedCopy
                                        : copy;
                                    console.log(
                                      "Archive button clicked for copy:",
                                      copyToArchive.id,
                                      "reason:",
                                      copyToArchive.archiveReason
                                    );
                                    handleDeleteCopy(copyToArchive);
                                  }}
                                  disabled={
                                    !(selectedCopy?.id === copy.id
                                      ? selectedCopy?.archiveReason || ""
                                      : copy.archiveReason || "") ||
                                    isArchiveLoading === copy.id
                                  }
                                >
                                  {isArchiveLoading === copy.id ? (
                                    <>
                                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                      Archiving...
                                    </>
                                  ) : (
                                    "Archive Copy"
                                  )}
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

            {/* Pagination Controls for Copies */}
            {copiesPagination.totalItems > 0 && (
              <div className="border-t border-gray-200 bg-gray-50 px-6">
                <PaginationControls
                  currentPage={copiesPagination.currentPage}
                  totalPages={copiesPagination.totalPages}
                  totalItems={copiesPagination.totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={copiesPagination.goToPage}
                  onItemsPerPageChange={setItemsPerPage}
                  showItemsPerPageSelector={true}
                  className="py-4"
                />
              </div>
            )}
          </div>
        </TabsContent>

        {/* Archived Book Copies Tab */}
        <TabsContent value="archived" className="space-y-6">
          {/* Archive Search and Filter */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Filter className="w-5 h-5 mr-2" />
                Search and Filter Archived Book Copies
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Input
                    placeholder="Search archived copies..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div>
                  <Input
                    type="date"
                    placeholder="Filter by archive date"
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

          {/* Archived Book Copies Table */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Archived Book Copies</h3>
                <p className="text-sm text-gray-600">
                  {filteredArchivedBookCopies.length} archived copies found
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Copy ID</TableHead>
                  <TableHead>Book Title & Author</TableHead>
                  <TableHead>Copy #</TableHead>
                  <TableHead>Archive Reason</TableHead>
                  <TableHead>Archive Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {archivedCopiesPagination.paginatedData.map((copy) => (
                  <TableRow key={copy.id}>
                    <TableCell className="font-medium">{copy.id}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {copy.book?.title || "Unknown Book"}
                        </div>
                        <div className="text-sm text-gray-600">
                          {copy.book?.author || "Unknown Author"}
                        </div>
                        <div className="text-xs text-gray-500">
                          ISBN: {copy.book?.isbn || "N/A"}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        Copy #{copy.copyNumber}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {copy.archiveReason || "No reason provided"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {copy.archiveDate
                        ? new Date(copy.archiveDate).toLocaleDateString()
                        : "N/A"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRecoverBookCopy(copy)}
                        >
                          Restore
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                              Delete Permanently
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Permanently Delete Book Copy
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. The book copy will
                                be permanently removed from the system.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  handlePermanentlyDeleteBookCopy(copy)
                                }
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Delete Permanently
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {archivedCopiesPagination.totalItems === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="text-gray-400 mb-4">
                        <Copy className="w-16 h-16 mx-auto" />
                      </div>
                      <p className="text-sm text-gray-500">
                        {searchTerm || archiveDateFilter
                          ? "Try adjusting your search criteria."
                          : "Book copies that are archived will appear here."}
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {/* Pagination Controls for Archived Copies */}
            {archivedCopiesPagination.totalItems > 0 && (
              <div className="border-t border-gray-200 bg-gray-50 px-6">
                <PaginationControls
                  currentPage={archivedCopiesPagination.currentPage}
                  totalPages={archivedCopiesPagination.totalPages}
                  totalItems={archivedCopiesPagination.totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={archivedCopiesPagination.goToPage}
                  onItemsPerPageChange={setItemsPerPage}
                  showItemsPerPageSelector={true}
                  className="py-4"
                />
              </div>
            )}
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
                      // Only allow digits, hyphens, spaces, and X for ISBN-10
                      const cleanValue = value.replace(/[^0-9\-\sX]/gi, "");
                      // Limit to reasonable length (13 digits + formatting)
                      if (cleanValue.replace(/[-\s]/g, "").length <= 13) {
                        handleBookInputChange("isbn", cleanValue);
                        // Auto-format ISBN as user types
                        if (cleanValue.replace(/[-\s]/g, "").length >= 10) {
                          const formatted = formatISBN(cleanValue);
                          if (formatted !== cleanValue) {
                            // Update with formatted version
                            setTimeout(() => {
                              setBookFormData((prev) => ({
                                ...prev,
                                isbn: formatted,
                              }));
                            }, 100);
                          }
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
                  <div className="flex gap-2">
                  <Input
                    id="callNumber"
                    placeholder="004.0 SMI"
                    value={bookFormData.callNumber}
                    onChange={(e) =>
                      handleBookInputChange("callNumber", e.target.value)
                    }
                      list={`callNumber-list-edit`}
                      className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0 flex-1"
                  />
                    <datalist id={`callNumber-list-edit`}>
                      {callNumberOptions.map((callNumber) => (
                        <option key={callNumber} value={callNumber} />
                      ))}
                    </datalist>
                    {callNumberOptions.length > 0 && (
                      <Select
                        value={bookFormData.callNumber || ""}
                        onValueChange={(value) => {
                          handleBookInputChange("callNumber", value);
                        }}
                      >
                        <SelectTrigger className="w-32 h-auto text-xs border border-gray-300">
                          <SelectValue placeholder="Choose..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Clear</SelectItem>
                          {callNumberOptions.slice(0, 50).map((callNumber) => (
                            <SelectItem key={callNumber} value={callNumber}>
                              {callNumber}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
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
                <div className="flex items-center justify-between">
                <Label
                  htmlFor="author"
                  className="text-sm font-semibold text-gray-700"
                >
                  Author(s)
                </Label>
                  {authorOptions.length > 0 && (
                    <Select
                      value=""
                      onValueChange={(value) => {
                        if (value) {
                          // Parse author name (format: "FirstName MiddleInitial LastName" or "FirstName LastName")
                          const parts = value.trim().split(/\s+/);
                          if (parts.length >= 2) {
                            const firstName = parts[0];
                            const lastName = parts[parts.length - 1];
                            const middleInitial = parts.length > 2 ? parts[1] : "";
                            
                            // Update first author or add new one
                            if (bookFormData.authors[0]?.firstName === "" && bookFormData.authors[0]?.lastName === "") {
                              updateAuthor(0, "firstName", firstName);
                              if (middleInitial) updateAuthor(0, "middleInitial", middleInitial);
                              updateAuthor(0, "lastName", lastName);
                            } else {
                              // Add as new author
                              addAuthor();
                              setTimeout(() => {
                                const newIndex = bookFormData.authors.length;
                                updateAuthor(newIndex, "firstName", firstName);
                                if (middleInitial) updateAuthor(newIndex, "middleInitial", middleInitial);
                                updateAuthor(newIndex, "lastName", lastName);
                              }, 100);
                            }
                          }
                        }
                      }}
                    >
                      <SelectTrigger className="w-40 h-8 text-xs border border-gray-300">
                        <SelectValue placeholder="Quick Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        {authorOptions.slice(0, 50).map((author) => (
                          <SelectItem key={author} value={author}>
                            {author.length > 30 ? `${author.substring(0, 30)}...` : author}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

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
                              // Only allow single letters
                              if (
                                value.length <= 1 &&
                                /^[A-Za-z]*$/.test(value)
                              ) {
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
                  <div className="flex gap-2">
                  <Input
                    id="publisher"
                    placeholder="Enter publisher"
                    value={bookFormData.publisher}
                    onChange={(e) =>
                      handleBookInputChange("publisher", e.target.value)
                    }
                      list={`publisher-list-edit`}
                      className="border-0 p-0 h-9 text-sm focus-visible:ring-0 focus-visible:ring-offset-0 flex-1"
                  />
                    <datalist id={`publisher-list-edit`}>
                      {publisherOptions.map((publisher) => (
                        <option key={publisher} value={publisher} />
                      ))}
                    </datalist>
                    {publisherOptions.length > 0 && (
                      <Select
                        value={bookFormData.publisher || ""}
                        onValueChange={(value) => {
                          handleBookInputChange("publisher", value);
                        }}
                      >
                        <SelectTrigger className="w-32 h-9 text-xs border border-gray-300">
                          <SelectValue placeholder="Choose..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Clear</SelectItem>
                          {publisherOptions.slice(0, 50).map((publisher) => (
                            <SelectItem key={publisher} value={publisher}>
                              {publisher.length > 20 ? `${publisher.substring(0, 20)}...` : publisher}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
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
                  <Input
                    id="year"
                    type="number"
                    placeholder="2024"
                    value={bookFormData.year}
                    onChange={(e) =>
                      handleBookInputChange("year", e.target.value)
                    }
                    className="border-0 p-0 h-9 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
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
                    placeholder="CS-001-A"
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
                  htmlFor="shelfLocationPrefix"
                  className="text-sm font-semibold text-gray-700"
                >
                  Shelf Location Prefix
                </Label>
                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                  <Select
                    value={(bookFormData as any).shelfLocationPrefix || "Fi"}
                    onValueChange={(value: string) =>
                      handleBookInputChange("shelfLocationPrefix" as any, value)
                    }
                  >
                    <SelectTrigger className="border-0 p-0 h-auto text-sm focus-visible:ring-0 focus-visible:ring-offset-0">
                      <SelectValue placeholder="Select shelf location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Fi">Fi — College</SelectItem>
                      <SelectItem value="Fi/senH">
                        Fi/senH — Senior High School
                      </SelectItem>
                      <SelectItem value="Fi/HS">Fi/HS — Highschool</SelectItem>
                      <SelectItem value="Fi/E">Fi/E — Elementary</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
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

              {/* Book Images Preview */}
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-indigo-600" />
                  Book Images
                </h3>
                {selectedBook.images && selectedBook.images.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {selectedBook.images.map((imageUrl, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={imageUrl}
                          alt={`${selectedBook.title} - Image ${index + 1}`}
                          className="w-full h-64 object-cover rounded-lg shadow-sm border border-gray-200 bg-white cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => window.open(imageUrl, '_blank')}
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all rounded-lg flex items-center justify-center">
                          <Eye className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-32 h-48 mx-auto rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50 text-xs text-gray-500">
                      <div className="text-center">
                        <ImageIcon className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                        <p>No images available</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mt-4">
                      {coverPreview.error || "No images have been uploaded for this book."}
                    </p>
                  </div>
                )}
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
                            size={120}
                            showActions={false}
                            hideLabels
                            variant="compact"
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
                <div className="mt-2 grid grid-cols-1 gap-3">
                  {(bookCopies || [])
                    .filter((c) => c.bookId === selectedBook.id)
                    .map((copy) => (
                      <div
                        key={copy.id}
                        className="p-3 bg-white rounded-lg border shadow-sm"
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
                        <div className="grid grid-cols-3 gap-3 text-xs">
                          <div>
                            <span className="font-medium">Location:</span>{" "}
                            {copy.location}
                          </div>
                          <div>
                            <span className="font-medium">
                              Current Borrower:
                            </span>{" "}
                            {copy.borrowerName || "None"}
                          </div>
                          <div>
                            <span className="font-medium">Due Date:</span>{" "}
                            {copy.dueDate
                              ? new Date(copy.dueDate).toLocaleDateString()
                              : "Not applicable"}
                          </div>
                        </div>

                        <div className="flex justify-center mt-3">
                          <div
                            className="flex justify-center"
                            data-copy-id={copy.id}
                          >
                            <QRCode
                              bookId={selectedBook.id}
                              isbn={selectedBook.isbn}
                              bookCopyId={copy.id}
                              title={selectedBook.title}
                              copyNumber={copy.copyNumber}
                              size={96}
                              showActions={true}
                              variant="compact"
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
                    location:
                      (selectedBook as any)?.shelfLocationPrefix ||
                      selectedBook?.shelfLocation ||
                      "",
                    locationSpec: "",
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
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min={1}
                value={addCopyQuantity}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  setAddCopyQuantity(Number.isFinite(v) && v > 0 ? v : 1);
                }}
              />
            </div>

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
                  {getValidConditionOptions(
                    copyFormData.condition as BookCondition
                  ).map((condition: BookCondition) => {
                    const conditionInfo = getConditionDisplayInfo(condition);
                    return (
                      <SelectItem key={condition} value={condition}>
                        {conditionInfo.emoji} {conditionInfo.label}
                      </SelectItem>
                    );
                  })}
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
              <Select
                value={copyFormData.location}
                onValueChange={(value: string) =>
                  handleCopyInputChange("location", value)
                }
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      selectedBook?.shelfLocation || "Select location"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Fi">Fi — College</SelectItem>
                  <SelectItem value="Fi/senH">
                    Fi/senH — Senior High School
                  </SelectItem>
                  <SelectItem value="Fi/HS">Fi/HS — Highschool</SelectItem>
                  <SelectItem value="Fi/E">Fi/E — Elementary</SelectItem>
                </SelectContent>
              </Select>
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
            <Button onClick={handleAddCopy} disabled={isAddingCopy}>
              {isAddingCopy ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding Copy...
                </>
              ) : (
                "Add Copy"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Copy Dialog */}
      <Dialog
        open={isEditCopyDialogOpen}
        onOpenChange={setIsEditCopyDialogOpen}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Copy</DialogTitle>
            <DialogDescription>
              Update copy information for {selectedCopy?.id}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="condition">Condition</Label>
              {selectedCopy && (
                <div className="text-sm text-gray-600 mb-2">
                  Current condition:{" "}
                  {
                    getConditionDisplayInfo(
                      selectedCopy.condition as BookCondition
                    ).emoji
                  }{" "}
                  {
                    getConditionDisplayInfo(
                      selectedCopy.condition as BookCondition
                    ).label
                  }
                </div>
              )}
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
                  {selectedCopy
                    ? getValidConditionOptions(
                        selectedCopy.condition as BookCondition
                      ).map((condition: BookCondition) => {
                        const conditionInfo =
                          getConditionDisplayInfo(condition);
                        const isCurrentCondition =
                          condition === selectedCopy.condition;
                        return (
                          <SelectItem
                            key={condition}
                            value={condition}
                            disabled={isCurrentCondition}
                          >
                            {conditionInfo.emoji} {conditionInfo.label}
                            {isCurrentCondition && " (Current)"}
                          </SelectItem>
                        );
                      })
                    : getValidConditionOptions(
                        copyFormData.condition as BookCondition
                      ).map((condition: BookCondition) => {
                        const conditionInfo =
                          getConditionDisplayInfo(condition);
                        return (
                          <SelectItem key={condition} value={condition}>
                            {conditionInfo.emoji} {conditionInfo.label}
                          </SelectItem>
                        );
                      })}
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

            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-2">
                <Label htmlFor="baseLocation">Shelf Location</Label>
                <Select
                  value={
                    copyFormData.location ||
                    (selectedBook as any)?.shelfLocationPrefix ||
                    ""
                  }
                  onValueChange={(value: string) =>
                    handleCopyInputChange("location", value)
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
                    <SelectItem value="Fi/HS">Fi/HS — Highschool</SelectItem>
                    <SelectItem value="Fi/E">Fi/E — Elementary</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="locationSpec">Specification (optional)</Label>
                <Input
                  id="locationSpec"
                  placeholder="e.g., A-1-01"
                  onChange={(e) =>
                    handleCopyInputChange("locationSpec" as any, e.target.value)
                  }
                />
              </div>
            </div>

            {/* User selection for borrowed/reserved status */}
            {(copyFormData.status === "BORROWED" ||
              copyFormData.status === "RESERVED") && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="userId">User</Label>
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
                          {user.firstName} {user.middleInitial} {user.lastName}{" "}
                          ({user.role})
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

            {/* Return notification for BORROWED to AVAILABLE transition */}
            {selectedCopy?.status === "BORROWED" &&
              copyFormData.status === "AVAILABLE" && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-center gap-2 text-amber-800">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="text-sm font-medium">Return Process</span>
                  </div>
                  <p className="text-xs text-amber-700 mt-1">
                    Changing status from BORROWED to AVAILABLE will process a
                    return with overdue fine calculation.
                  </p>
                </div>
              )}
          </div>
          <DialogFooter>
            <Button onClick={handleEditCopy} disabled={isCopyUpdating}>
              {isCopyUpdating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating Copy...
                </>
              ) : (
                "Update Copy"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Archive Dialog */}
      <Dialog
        open={isBulkArchiveDialogOpen}
        onOpenChange={setIsBulkArchiveDialogOpen}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Archive Multiple Book Copies</DialogTitle>
            <DialogDescription>
              You are about to archive {selectedCopies.length} book copy
              {selectedCopies.length > 1 ? "ies" : ""}. Please provide a reason
              for archiving these copies.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="bulkArchiveReason">Reason for Archiving</Label>
              <Select
                value={bulkArchiveReason}
                onValueChange={setBulkArchiveReason}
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
                  <SelectItem value="Duplicate Copy">Duplicate Copy</SelectItem>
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
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsBulkArchiveDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleBulkArchive} variant="destructive">
              Archive {selectedCopies.length} Cop
              {selectedCopies.length > 1 ? "ies" : "y"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Recovery Dialog */}
      <Dialog
        open={isRecoveryDialogOpen}
        onOpenChange={setIsRecoveryDialogOpen}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              Restore{" "}
              {selectedRecoveryItem?.type === "book" ? "Book" : "Book Copy"}
            </DialogTitle>
            <DialogDescription>
              You are about to restore this{" "}
              {selectedRecoveryItem?.type === "book" ? "book" : "book copy"}.
              Please provide recovery details and set the condition.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="recoveryNotes">Recovery Notes *</Label>
              <Textarea
                id="recoveryNotes"
                placeholder="Enter details about how the book was recovered..."
                value={recoveryNotes}
                onChange={(e) => setRecoveryNotes(e.target.value)}
                className="mt-1"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="recoveryCondition">Book Condition *</Label>
              <Select
                value={recoveryCondition}
                onValueChange={setRecoveryCondition}
              >
                <SelectTrigger className="mt-1">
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
            {selectedRecoveryItem && (
              <div className="p-3 bg-gray-50 rounded-md">
                <p className="text-sm text-gray-600">
                  <strong>Item:</strong>{" "}
                  {selectedRecoveryItem.type === "book"
                    ? (selectedRecoveryItem.item as Book).title
                    : `Copy ${
                        (selectedRecoveryItem.item as BookCopy).copyNumber
                      } of ${
                        (selectedRecoveryItem.item as BookCopy).book?.title ||
                        "Unknown Book"
                      }`}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsRecoveryDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleProcessRecovery}
              disabled={isRecoveryLoading}
            >
              {isRecoveryLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Restoring...
                </>
              ) : (
                `Restore ${
                  selectedRecoveryItem?.type === "book" ? "Book" : "Copy"
                }`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
