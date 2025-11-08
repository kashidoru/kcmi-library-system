"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useModuleRealtimeSync } from "@/hooks/use-module-realtime-sync";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ProgressIndicator,
  RESERVATION_PROGRESS_STEPS,
} from "@/components/ui/progress-indicator";
import {
  Search,
  Filter,
  Calendar,
  CheckCircle,
  XCircle,
  Eye,
  Bell,
  Users,
  BookOpen,
  Clock,
  User,
  RefreshCw,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";

// Debounce hook for search optimization
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function BookReservations() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReservation, setSelectedReservation] = useState<any>(null);
  const [reservations, setReservations] = useState<any[]>([]);
  const [renewalRequests, setRenewalRequests] = useState<any[]>([]);
  const [selectedRenewal, setSelectedRenewal] = useState<any>(null);
  const [renewalNotes, setRenewalNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [selectedBookQueue, setSelectedBookQueue] = useState<any[]>([]);
  const [showQueueDialog, setShowQueueDialog] = useState(false);
  const [selectedBookForQueue, setSelectedBookForQueue] = useState<any>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    "approve" | "reject" | "fulfill" | "renew" | "process" | null
  >(null);
  const [activeTab, setActiveTab] = useState("reservations");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);

  // Debounced search for better performance
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Real-time sync: auto-refresh when reservations or renewals change
  useModuleRealtimeSync("reservations", () => {
    console.log(
      "🔄 Reservations: Received real-time update, refreshing data..."
    );
    fetchReservations();
  });

  useModuleRealtimeSync("renewals", () => {
    console.log("🔄 Renewals: Received real-time update, refreshing data...");
    fetchRenewalRequests();
  });

  // Memoized filtered data for better performance
  const filteredReservations = useMemo(() => {
    if (!reservations.length) return [];

    return reservations.filter((reservation) => {
      const matchesSearch =
        debouncedSearchTerm === "" ||
        reservation.borrowerName
          .toLowerCase()
          .includes(debouncedSearchTerm.toLowerCase()) ||
        reservation.bookTitle
          .toLowerCase()
          .includes(debouncedSearchTerm.toLowerCase()) ||
        reservation.bookId
          .toLowerCase()
          .includes(debouncedSearchTerm.toLowerCase()) ||
        reservation.id
          .toLowerCase()
          .includes(debouncedSearchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        reservation.status.toLowerCase().includes(statusFilter.toLowerCase());

      return matchesSearch && matchesStatus;
    });
  }, [reservations, debouncedSearchTerm, statusFilter]);

  const filteredRenewalRequests = useMemo(() => {
    if (!renewalRequests.length) return [];
    const q = debouncedSearchTerm.toLowerCase();
    return renewalRequests.filter((r) => {
      if (!q) return true;
      return (
        (r.borrowerName || "").toLowerCase().includes(q) ||
        (r.bookTitle || "").toLowerCase().includes(q) ||
        String(r.id || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [renewalRequests, debouncedSearchTerm]);

  // Paginated data
  const paginatedReservations = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredReservations.slice(startIndex, endIndex);
  }, [filteredReservations, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredReservations.length / pageSize);

  // Fetch reservations from API with pagination
  const fetchReservations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/book-reservations?page=${currentPage}&limit=${pageSize}&status=${
          statusFilter !== "all" ? statusFilter : ""
        }`
      );
      if (!response.ok) {
        throw new Error("Failed to fetch reservations");
      }
      const data = await response.json();

      // Handle both paginated and non-paginated responses
      if (data.reservations && data.total !== undefined) {
        setReservations(data.reservations);
        setTotalItems(data.total);
      } else {
        setReservations(data);
        setTotalItems(data.length);
      }
    } catch (error) {
      console.error("Error fetching reservations:", error);
      setError(
        error instanceof Error ? error.message : "Failed to fetch reservations"
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, statusFilter]);

  // Fetch renewal requests from API
  const fetchRenewalRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // New approval-first source: admin renewal requests endpoint
      const response = await fetch(
        "/api/renewal-requests?status=PENDING&page=1&limit=50"
      );
      if (!response.ok) throw new Error("Failed to fetch renewal requests");
      const json = await response.json();

      // Expect { success: true, data: Array }
      const rows: any[] =
        json?.data && Array.isArray(json.data) ? json.data : [];

      setRenewalRequests(rows);
    } catch (error) {
      console.error("Error fetching renewal requests:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Failed to fetch renewal requests"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, debouncedSearchTerm]);

  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  useEffect(() => {
    fetchRenewalRequests();
  }, [fetchRenewalRequests]);

  // Approval-first renewal actions
  const handleApproveRenewalRequest = async (row: any) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/renewal-requests/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve",
          approvedBy: "current_librarian",
        }),
      });
      if (!res.ok) throw new Error("Failed to approve renewal request");
      toast({ title: "Renewal approved", description: "Due date updated." });
      await fetchRenewalRequests();
    } catch (err) {
      console.error(err);
      toast({
        title: "Error",
        description: "Failed to approve renewal",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRejectRenewalRequest = async () => {
    if (!selectedRenewal) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/renewal-requests/${selectedRenewal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reject",
          approvedBy: "current_librarian",
          reason: renewalNotes || "Not specified",
        }),
      });
      if (!res.ok) throw new Error("Failed to reject renewal request");
      toast({ title: "Renewal rejected" });
      setSelectedRenewal(null);
      setRenewalNotes("");
      await fetchRenewalRequests();
    } catch (err) {
      console.error(err);
      toast({
        title: "Error",
        description: "Failed to reject renewal",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return <Badge variant="default">Active</Badge>;
      case "READY":
        return <Badge className="bg-green-500">Ready for Pickup</Badge>;
      case "EXPIRED":
        return <Badge variant="destructive">Expired</Badge>;
      case "FULFILLED":
        return <Badge variant="secondary">Fulfilled</Badge>;
      case "CANCELLED":
        return <Badge variant="outline">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: number) => {
    return <Badge variant="outline">#{priority}</Badge>;
  };

  const getQueuePositionBadge = (reservation: any, allReservations: any[]) => {
    // Find all reservations for the same book, ordered by priority and date
    const bookReservations = allReservations
      .filter((r) => r.bookId === reservation.bookId && r.status === "ACTIVE")
      .sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        return (
          new Date(a.reservationDate).getTime() -
          new Date(b.reservationDate).getTime()
        );
      });

    const position =
      bookReservations.findIndex((r) => r.id === reservation.id) + 1;
    return (
      <Badge variant="outline" className="bg-blue-100 text-blue-800">
        #{position}
      </Badge>
    );
  };

  const getDaysUntilDue = (dueDate: string) => {
    const today = new Date();
    const due = new Date(dueDate);
    const daysUntilDue = Math.ceil(
      (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysUntilDue;
  };

  const getRenewalStatusBadge = (request: any) => {
    const daysUntilDue = getDaysUntilDue(request.dueDate);

    if (daysUntilDue === 0) {
      return <Badge variant="destructive">Due Today</Badge>;
    } else if (daysUntilDue === 1) {
      return <Badge className="bg-orange-500">Due Tomorrow</Badge>;
    } else {
      return <Badge className="bg-yellow-500">{daysUntilDue} Days Left</Badge>;
    }
  };

  const checkIfBookCanBeRenewed = async (
    bookCopyId: string,
    dueDate?: string,
    userRole?: string
  ) => {
    try {
      // Check if the book is reserved
      const reservationResponse = await fetch(
        `/api/book-reservations?bookId=${bookCopyId}&status=ACTIVE`
      );
      if (reservationResponse.ok) {
        const reservations = await reservationResponse.json();
        if (reservations.length > 0) {
          const firstReservation = reservations[0];
          const reservedByName =
            firstReservation.borrowerName || "another user";
          return {
            canRenew: false,
            reason: `Book is reserved by ${reservedByName}. Please return the book so they can borrow it.`,
          };
        }
      }

      // Check if the book copy is available for renewal
      const copyResponse = await fetch(`/api/books/copies/${bookCopyId}`);
      if (copyResponse.ok) {
        const copy = await copyResponse.json();
        if (copy.status !== "BORROWED") {
          return { canRenew: false, reason: "Book is not currently borrowed" };
        }
      }

      // Check renewal timing based on user role
      if (dueDate) {
        const now = new Date();
        const due = new Date(dueDate);
        const daysUntilDue = Math.ceil(
          (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );

        let canRenew = false;
        let renewalThreshold = 1; // Default fallback

        if (userRole === "STUDENT") {
          // Students can renew 2 days before due date
          canRenew = daysUntilDue <= 2 && daysUntilDue >= 0;
          renewalThreshold = 2;
        } else if (userRole === "TEACHER") {
          // Teachers can renew at half the renewal period before due date
          const renewalPeriod = 120; // 120 days for teachers
          const halfPeriod = Math.ceil(renewalPeriod / 2); // 60 days
          canRenew = daysUntilDue <= halfPeriod && daysUntilDue >= 0;
          renewalThreshold = halfPeriod;
        } else {
          // Default to student rules
          canRenew = daysUntilDue <= 2 && daysUntilDue >= 0;
          renewalThreshold = 2;
        }

        if (!canRenew) {
          return {
            canRenew: false,
            reason: `Cannot renew yet. You can only renew when the book is due within ${renewalThreshold} days (currently ${daysUntilDue} days remaining).`,
          };
        }
      }

      return { canRenew: true, reason: "Book can be renewed" };
    } catch (error) {
      console.error("Error checking renewal eligibility:", error);
      return { canRenew: false, reason: "Error checking renewal eligibility" };
    }
  };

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

  const handleRenewBook = async (request: any) => {
    try {
      // Check if book can be renewed
      const renewalCheck = await checkIfBookCanBeRenewed(
        request.bookCopyId,
        request.dueDate,
        request.user.role
      );
      if (!renewalCheck.canRenew) {
        toast({
          title: "Cannot Renew",
          description: renewalCheck.reason,
          variant: "destructive",
        });
        return;
      }

      // Calculate new due date
      const newDueDate = calculateNewDueDate(
        request.user.role,
        request.dueDate
      );

      // Update the borrow transaction with new due date
      const response = await fetch(`/api/borrow-transactions/${request.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          dueDate: newDueDate,
          notes: `Renewed on ${new Date().toISOString()}. Original due date: ${
            request.dueDate
          }`,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to renew book");
      }

      toast({
        title: "Book Renewed Successfully",
        description: `Due date extended to ${new Date(
          newDueDate
        ).toLocaleDateString()}`,
      });

      // Refresh the renewal requests
      fetchRenewalRequests();
    } catch (error) {
      console.error("Error renewing book:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to renew book",
        variant: "destructive",
      });
    }
  };

  const handleApproveReservation = async () => {
    // Show confirmation dialog first
    setConfirmAction("approve");
    setShowConfirmDialog(true);
  };

  const handleApproveReservationConfirmed = async () => {
    // Notes are optional on approval; only required on rejection
    try {
      const response = await fetch(
        `/api/book-reservations/${selectedReservation.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: "READY",
            notes: reviewNotes || undefined,
            librarianId: null, // Optional - will be set to null if not provided
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || `Server error: ${response.status}`);
      }

      const responseData = await response.json();

      if (responseData.success) {
        if (responseData.data?.queued) {
          // Reservation approved but queued
          toast({
            title: "Reservation Approved & Queued",
            description: `The reservation has been approved and added to the queue. ${responseData.data.user?.firstName || ''} ${responseData.data.user?.lastName || ''} will be notified when the book becomes available.`,
          });
        } else {
          // Reservation approved and ready for pickup
          toast({
            title: "Reservation Approved",
            description: responseData.message || "The book is now ready for pickup.",
          });
        }
        setSelectedReservation(null);
        setReviewNotes("");
        fetchReservations(); // Refresh the list
      } else {
        // Handle error response - especially for "book still borrowed"
        const errorMessage = responseData.error || responseData.message || "Failed to approve reservation";
        const errorCode = responseData.code || "";
        
        // Show error dialog for "book still borrowed" or other errors
        if (errorCode === "ALL_COPIES_BORROWED" || errorMessage.toLowerCase().includes("book still borrowed")) {
          toast({
            title: "❌ Cannot Approve Reservation",
            description: "Book still borrowed. All copies of this book are currently borrowed by other users. Please wait until a copy is returned.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Cannot Approve Reservation",
            description: errorMessage + (errorCode ? ` (${errorCode})` : ""),
            variant: "destructive",
          });
        }
      }
    } catch (error: any) {
      console.error("Error approving reservation:", error);
      const errorMessage = error?.message || "Failed to approve reservation. Please try again.";
      
      // Check if error message indicates book is still borrowed
      if (errorMessage.toLowerCase().includes("book still borrowed") || 
          errorMessage.toLowerCase().includes("all copies") && errorMessage.toLowerCase().includes("borrowed")) {
        toast({
          title: "❌ Cannot Approve Reservation",
          description: "Book still borrowed. All copies of this book are currently borrowed by other users. Please wait until a copy is returned.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      }
    } finally {
      setShowConfirmDialog(false);
      setConfirmAction(null);
    }
  };

  const handleProcessReservation = () => {
    if (!selectedReservation) return;

    // Persist minimal data for prefill in borrow-books
    try {
      sessionStorage.setItem(
        "reservationData",
        JSON.stringify({
          reservationId: selectedReservation.id,
          userId: selectedReservation.borrowerId,
          bookId: selectedReservation.bookId,
          borrowerName: selectedReservation.borrowerName,
          bookTitle: selectedReservation.bookTitle,
        })
      );
    } catch (error) {
      console.error('Failed to save reservation data to sessionStorage:', error);
    }

    // Close dialogs first to prevent state issues
    setSelectedReservation(null);
    setReviewNotes("");
    setShowConfirmDialog(false);
    setConfirmAction(null);
    
    // Use router.push for client-side navigation to avoid full page reload
    // This prevents the page restart and maintains state
    const borrowUrl = `/dashboard?module=borrow-books&reservationId=${selectedReservation.id}&userId=${selectedReservation.borrowerId}&bookId=${selectedReservation.bookId}`;
    router.push(borrowUrl);
  };

  const handleConfirmAction = () => {
    if (confirmAction === "approve") {
      if (selectedRenewal) {
        // Approve renewal request
        handleApproveRenewalRequest(selectedRenewal);
      } else {
        // Approve reservation
        handleApproveReservationConfirmed();
      }
    } else if (confirmAction === "reject") {
      handleRejectReservationConfirmed();
    } else if (confirmAction === "fulfill") {
      handleFulfillReservation();
    } else if (confirmAction === "process") {
      handleProcessReservation();
    } else if (confirmAction === "renew") {
      // reject renewal request via admin endpoint using selectedRenewal
      handleRejectRenewalRequest();
    }
    setShowConfirmDialog(false);
    setConfirmAction(null);
  };

  const handleRejectReservation = async () => {
    if (!reviewNotes.trim()) {
      alert("Please add review notes explaining the rejection reason.");
      return;
    }

    // Show confirmation dialog first
    setConfirmAction("reject");
    setShowConfirmDialog(true);
  };

  const handleRejectReservationConfirmed = async () => {
    try {
      const response = await fetch(
        `/api/book-reservations/${selectedReservation.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: "CANCELLED",
            notes: reviewNotes,
            librarianId: null, // Optional - will be set to null if not provided
          }),
        }
      );

      if (response.ok) {
        alert("Reservation rejected successfully.");
        setSelectedReservation(null);
        setReviewNotes("");
        fetchReservations(); // Refresh the list
      } else {
        throw new Error("Failed to reject reservation");
      }
    } catch (error) {
      console.error("Error rejecting reservation:", error);
      alert("Failed to reject reservation. Please try again.");
    }
  };

  const handleFulfillReservation = async () => {
    try {
      const response = await fetch(
        `/api/book-reservations/${selectedReservation.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: "FULFILLED",
            notes: "Reservation fulfilled",
            librarianId: null, // Optional - will be set to null if not provided
          }),
        }
      );

      if (response.ok) {
        alert("Reservation fulfilled successfully.");
        setSelectedReservation(null);
        fetchReservations(); // Refresh the list
      } else {
        throw new Error("Failed to fulfill reservation");
      }
    } catch (error) {
      console.error("Error fulfilling reservation:", error);
      alert("Failed to fulfill reservation. Please try again.");
    }
  };

  const handleViewQueue = async (bookId: string) => {
    try {
      const response = await fetch(`/api/book-reservations/queue/${bookId}`);
      if (response.ok) {
        const queue = await response.json();
        setSelectedBookQueue(queue);
        setSelectedBookForQueue(reservations.find((r) => r.bookId === bookId));
        setShowQueueDialog(true);
      } else {
        throw new Error("Failed to fetch queue");
      }
    } catch (error) {
      console.error("Error fetching queue:", error);
      alert("Failed to fetch queue. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-red-600">{error}</p>
          <Button
            onClick={() => {
              fetchReservations();
              fetchRenewalRequests();
            }}
            className="mt-2"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Book Reservations & Renewals
        </h1>
        <p className="text-gray-600">
          Manage book reservations and renewal requests
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="reservations" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Reservations
          </TabsTrigger>
          <TabsTrigger value="renewals" className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Renewal Requests
          </TabsTrigger>
          <TabsTrigger value="completed" className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Completed
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reservations" className="mt-0">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Book Reservations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search reservations..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="ready">Ready</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                    <SelectItem value="fulfilled">Fulfilled</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="bg-white rounded-lg shadow">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Book Reservations</h3>
                    <p className="text-sm text-gray-600">
                      {totalItems} reservations found
                    </p>
                  </div>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reservation ID</TableHead>
                      <TableHead>Borrower</TableHead>
                      <TableHead>Book</TableHead>
                      <TableHead>Queue Position</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Reservation Date</TableHead>
                      <TableHead>Expiry Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedReservations.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="text-center text-muted-foreground"
                        >
                          No reservations found
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedReservations.map((reservation) => (
                        <TableRow key={reservation.id}>
                          <TableCell className="font-mono text-sm">
                            {reservation.id}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              {reservation.borrowerName}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <BookOpen className="h-4 w-4 text-muted-foreground" />
                              {reservation.bookTitle}
                            </div>
                          </TableCell>
                          <TableCell>
                            {getQueuePositionBadge(reservation, reservations)}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(reservation.status)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              {new Date(
                                reservation.reservationDate
                              ).toLocaleDateString()}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              {new Date(
                                reservation.expiryDate
                              ).toLocaleDateString()}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedReservation(reservation);
                                  setReviewNotes("");
                                }}
                              >
                                <Eye className="h-4 w-4" />
                                Review
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleViewQueue(reservation.bookId)
                                }
                              >
                                <Users className="h-4 w-4" />
                                Queue
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-4">
                    <Button
                      variant="outline"
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm text-gray-600">
                      Page {currentPage} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                      }
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="renewals" className="mt-0">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5" />
                Renewal Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 mb-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search renewal requests..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Renewal Requests</h3>
                    <p className="text-sm text-gray-600">
                      {filteredRenewalRequests.length} renewal requests found
                    </p>
                  </div>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Transaction ID</TableHead>
                      <TableHead>Borrower</TableHead>
                      <TableHead>Book</TableHead>
                      <TableHead>Current Due Date</TableHead>
                      <TableHead>Requested Due Date</TableHead>
                      <TableHead>Days Left</TableHead>
                      <TableHead>User Role</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRenewalRequests.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="text-center text-muted-foreground"
                        >
                          No renewal requests found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredRenewalRequests.slice(0, 20).map((request) => (
                        <TableRow key={request.id}>
                          <TableCell className="font-mono text-sm">
                            {request.id}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              {request.borrowerName || "-"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <BookOpen className="h-4 w-4 text-muted-foreground" />
                              {request.bookTitle || "-"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              {request.currentDueDate
                                ? new Date(
                                    request.currentDueDate
                                  ).toLocaleDateString()
                                : "-"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              {request.requestedDueDate
                                ? new Date(
                                    request.requestedDueDate
                                  ).toLocaleDateString()
                                : "-"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className="bg-yellow-500">
                              {typeof request.daysLeft === "number"
                                ? `${request.daysLeft} Days Left`
                                : "-"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {request.userRole || "-"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => {
                                  setSelectedRenewal(request);
                                  setRenewalNotes("");
                                  setConfirmAction("approve");
                                  setShowConfirmDialog(true);
                                }}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  setSelectedRenewal(request);
                                  setRenewalNotes("");
                                  setConfirmAction("renew");
                                  setShowConfirmDialog(true);
                                }}
                              >
                                Reject
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                {filteredRenewalRequests.length > 20 && (
                  <div className="p-4 text-center text-sm text-gray-600">
                    Showing first 20 renewal requests. Use search to find
                    specific items.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Completed Reservations Tab (fulfilled) */}
      {activeTab === "completed" && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Completed Reservations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">
                    Fulfilled Reservations
                  </h3>
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reservation ID</TableHead>
                    <TableHead>Borrower</TableHead>
                    <TableHead>Book</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reservation Date</TableHead>
                    <TableHead>Expiry Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reservations.filter((r) => r.status === "FULFILLED")
                    .length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center text-muted-foreground"
                      >
                        No completed reservations
                      </TableCell>
                    </TableRow>
                  ) : (
                    reservations
                      .filter((r) => r.status === "FULFILLED")
                      .slice(0, 50)
                      .map((reservation) => (
                        <TableRow key={reservation.id}>
                          <TableCell className="font-mono text-sm">
                            {reservation.id}
                          </TableCell>
                          <TableCell>{reservation.borrowerName}</TableCell>
                          <TableCell>{reservation.bookTitle}</TableCell>
                          <TableCell>
                            {getPriorityBadge(reservation.priority)}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(reservation.status)}
                          </TableCell>
                          <TableCell>
                            {new Date(
                              reservation.reservationDate
                            ).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            {new Date(
                              reservation.expiryDate
                            ).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Review Reservation Dialog */}
      <Dialog
        open={!!selectedReservation}
        onOpenChange={(open) => !open && setSelectedReservation(null)}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Reservation</DialogTitle>
            <DialogDescription>
              Review and take action on this book reservation
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Reservation ID</label>
                <p className="text-sm text-muted-foreground">
                  {selectedReservation?.id}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium">Borrower</label>
                <p className="text-sm text-muted-foreground">
                  {selectedReservation?.borrowerName}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium">Book Title</label>
                <p className="text-sm text-muted-foreground">
                  {selectedReservation?.bookTitle}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium">Priority</label>
                <p className="text-sm text-muted-foreground">
                  {selectedReservation?.priority}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium">Status</label>
                <p className="text-sm text-muted-foreground">
                  {selectedReservation?.status}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium">Reservation Date</label>
                <p className="text-sm text-muted-foreground">
                  {selectedReservation?.reservationDate
                    ? new Date(
                        selectedReservation.reservationDate
                      ).toLocaleDateString()
                    : "N/A"}
                </p>
              </div>
            </div>
            {/* Progress Indicator */}
            <div className="mt-4">
              <label className="text-sm font-medium mb-2 block">
                Reservation Progress
              </label>
              <ProgressIndicator
                steps={
                  RESERVATION_PROGRESS_STEPS[
                    selectedReservation?.status as keyof typeof RESERVATION_PROGRESS_STEPS
                  ] || RESERVATION_PROGRESS_STEPS.ACTIVE
                }
                orientation="horizontal"
                className="mb-3"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Review Notes</label>
              <textarea
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                className="w-full mt-1 p-2 border rounded-md"
                rows={3}
                placeholder="Add your review notes here..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSelectedReservation(null)}
            >
              Cancel
            </Button>
            {selectedReservation?.status === "ACTIVE" && (
              <>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setConfirmAction("reject");
                    setShowConfirmDialog(true);
                  }}
                >
                  Reject
                </Button>
                <Button
                  onClick={() => {
                    setConfirmAction("approve");
                    setShowConfirmDialog(true);
                  }}
                >
                  Approve
                </Button>
              </>
            )}
            {selectedReservation?.status === "READY" && (
              <Button
                onClick={() => {
                  setConfirmAction("process");
                  setShowConfirmDialog(true);
                }}
                className="bg-green-600 hover:bg-green-700"
              >
                Process Borrowing
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Renewal Action</DialogTitle>
            <DialogDescription>
              {selectedRenewal ? (
                <div className="space-y-2">
                  <div className="text-sm">
                    <strong>Transaction:</strong> {selectedRenewal?.id}
                  </div>
                  <div className="text-sm">
                    <strong>Borrower:</strong>{" "}
                    {selectedRenewal?.borrowerName || "-"}
                  </div>
                  <div className="text-sm">
                    <strong>Book:</strong> {selectedRenewal?.bookTitle || "-"}
                  </div>
                  <div className="text-sm">
                    <strong>Current Due:</strong>{" "}
                    {selectedRenewal?.currentDueDate
                      ? new Date(
                          selectedRenewal.currentDueDate
                        ).toLocaleDateString()
                      : "-"}
                  </div>
                  <div className="text-sm">
                    <strong>Requested Due:</strong>{" "}
                    {selectedRenewal?.requestedDueDate
                      ? new Date(
                          selectedRenewal.requestedDueDate
                        ).toLocaleDateString()
                      : "-"}
                  </div>
                  {confirmAction === "reject" && (
                    <div className="pt-2">
                      <label className="text-sm font-medium">
                        Rejection Notes
                      </label>
                      <textarea
                        value={renewalNotes}
                        onChange={(e) => setRenewalNotes(e.target.value)}
                        className="w-full mt-1 p-2 border rounded-md"
                        rows={3}
                        placeholder="Reason for rejection"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <span>Review and confirm the action.</span>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirmAction}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Queue Dialog */}
      <Dialog open={showQueueDialog} onOpenChange={setShowQueueDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reservation Queue</DialogTitle>
            <DialogDescription>
              Current reservation queue for {selectedBookForQueue?.bookTitle}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Queue Position</TableHead>
                    <TableHead>Borrower</TableHead>
                    <TableHead>Reservation Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedBookQueue.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="text-center text-muted-foreground"
                      >
                        No reservations in queue
                      </TableCell>
                    </TableRow>
                  ) : (
                    selectedBookQueue.map((item, index) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="bg-blue-100 text-blue-800"
                          >
                            #{item.queuePosition || index + 1}
                          </Badge>
                        </TableCell>
                        <TableCell>{item.borrowerName}</TableCell>
                        <TableCell>
                          {new Date(item.reservationDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell>{getStatusBadge(item.status)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowQueueDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
