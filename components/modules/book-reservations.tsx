"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
} from "lucide-react";

export function BookReservations() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReservation, setSelectedReservation] = useState<any>(null);
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [selectedBookQueue, setSelectedBookQueue] = useState<any[]>([]);
  const [showQueueDialog, setShowQueueDialog] = useState(false);
  const [selectedBookForQueue, setSelectedBookForQueue] = useState<any>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    "approve" | "reject" | "fulfill" | null
  >(null);

  // Fetch reservations from API
  const fetchReservations = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/book-reservations");
      if (!response.ok) {
        throw new Error("Failed to fetch reservations");
      }
      const data = await response.json();
      setReservations(data);
    } catch (error) {
      console.error("Error fetching reservations:", error);
      setError(
        error instanceof Error ? error.message : "Failed to fetch reservations"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const filteredReservations = reservations.filter((reservation) => {
    const matchesSearch =
      searchTerm === "" ||
      reservation.borrowerName
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      reservation.bookTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reservation.bookId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reservation.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      reservation.status.toLowerCase().includes(statusFilter.toLowerCase());

    return matchesSearch && matchesStatus;
  });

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

  const handleApproveReservation = async () => {
    if (!reviewNotes.trim()) {
      alert("Please add review notes before approving the reservation.");
      return;
    }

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
            notes: reviewNotes,
            librarianId: "current_librarian", // This should come from auth context
          }),
        }
      );

      if (response.ok) {
        alert(
          "Reservation approved successfully! The book is now ready for pickup."
        );
        setSelectedReservation(null);
        setReviewNotes("");
        fetchReservations(); // Refresh the list
      } else {
        throw new Error("Failed to approve reservation");
      }
    } catch (error) {
      console.error("Error approving reservation:", error);
      alert("Failed to approve reservation. Please try again.");
    }
  };

  const handleConfirmAction = () => {
    if (confirmAction === "approve") {
      handleApproveReservation();
    } else if (confirmAction === "reject") {
      handleRejectReservation();
    } else if (confirmAction === "fulfill") {
      handleFulfillReservation();
    }
    setShowConfirmDialog(false);
    setConfirmAction(null);
  };

  const handleRejectReservation = async () => {
    if (!reviewNotes.trim()) {
      alert("Please add review notes explaining the rejection reason.");
      return;
    }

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
            librarianId: "current_librarian", // This should come from auth context
          }),
        }
      );

      if (response.ok) {
        alert("Reservation rejected successfully!");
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

  const handleFulfillReservation = () => {
    if (!selectedReservation) return;

    console.log("🚀 Fulfilling reservation:", selectedReservation);

    // Store reservation data in sessionStorage for pre-filling borrow form
    const reservationData = {
      borrowerId: selectedReservation.borrowerId,
      borrowerName: selectedReservation.borrowerName,
      bookId: selectedReservation.bookId,
      bookTitle: selectedReservation.bookTitle,
      author: selectedReservation.bookAuthor,
      isbn: selectedReservation.bookIsbn,
      reservationId: selectedReservation.id,
      fromReservation: true,
    };

    console.log(
      "💾 Storing reservation data in sessionStorage:",
      reservationData
    );
    sessionStorage.setItem("reservationData", JSON.stringify(reservationData));

    // Navigate to dashboard with borrow-books module active
    console.log("🧭 Navigating to /dashboard?module=borrow-books");
    router.push("/dashboard?module=borrow-books");

    // Close the dialog
    setSelectedReservation(null);
  };

  const handleCancelReservation = () => {
    alert("Reservation cancelled!");
    setSelectedReservation(null);
  };

  const handleViewQueue = async (bookId: string, bookTitle: string) => {
    try {
      const response = await fetch(`/api/book-reservations/queue/${bookId}`);
      if (response.ok) {
        const queueData = await response.json();
        setSelectedBookQueue(queueData);
        setSelectedBookForQueue({ id: bookId, title: bookTitle });
        setShowQueueDialog(true);
      } else {
        throw new Error("Failed to fetch queue data");
      }
    } catch (error) {
      console.error("Error fetching queue:", error);
      alert("Failed to fetch reservation queue. Please try again.");
    }
  };

  const handleNotifyBorrower = (reservationId: string) => {
    alert("Notification sent to borrower!");
  };

  const getDaysUntilExpiry = (expiryDate: string) => {
    const expiry = new Date(expiryDate);
    const today = new Date();
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return `Expired ${Math.abs(diffDays)} days ago`;
    } else if (diffDays === 0) {
      return "Expires today";
    } else {
      return `${diffDays} days remaining`;
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading reservations...</p>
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
            <Button onClick={fetchReservations}>Retry</Button>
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
            Book Reservations
          </h1>
          <p className="text-gray-600">
            Manage book reservations and pickup notifications
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Total Reservations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">28</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Active Reservations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">12</div>
            <p className="text-xs text-muted-foreground">Currently waiting</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Ready for Pickup
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">3</div>
            <p className="text-xs text-muted-foreground">Need notification</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Expiring Soon</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">2</div>
            <p className="text-xs text-muted-foreground">Within 2 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filter Reservations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Input
                placeholder="Search by borrower, book, or reservation ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="ready">Ready for Pickup</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
                <SelectItem value="fulfilled">Fulfilled</SelectItem>
              </SelectContent>
            </Select>

            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Borrower type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="student">Students</SelectItem>
                <SelectItem value="teacher">Teachers</SelectItem>
                <SelectItem value="librarian">Librarians</SelectItem>
              </SelectContent>
            </Select>

            <Button>
              <Search className="w-4 h-4 mr-2" />
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Reservations Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Book Reservations</h3>
            <p className="text-sm text-gray-600">
              {filteredReservations.length} reservations found
            </p>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reservation ID</TableHead>
              <TableHead>Book</TableHead>
              <TableHead>Borrower</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Reservation Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredReservations.map((reservation) => (
              <TableRow key={reservation.id}>
                <TableCell className="font-medium">{reservation.id}</TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{reservation.bookTitle}</div>
                    <div className="text-sm text-gray-600">
                      {reservation.bookAuthor}
                    </div>
                    <div className="text-xs text-gray-500">
                      {reservation.bookId}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">
                      {reservation.borrowerName}
                    </div>
                    <div className="text-sm text-gray-600">
                      {reservation.borrowerId}
                    </div>
                    <div className="text-xs text-gray-500">
                      {reservation.borrowerRole}
                    </div>
                  </div>
                </TableCell>
                <TableCell>{getPriorityBadge(reservation.priority)}</TableCell>
                <TableCell>{reservation.reservationDate}</TableCell>
                <TableCell>{getStatusBadge(reservation.status)}</TableCell>
                <TableCell>
                  <div className="text-sm">
                    <div>{reservation.expiryDate}</div>
                    <div
                      className={`text-xs ${
                        reservation.status === "Expired"
                          ? "text-red-600"
                          : getDaysUntilExpiry(reservation.expiryDate).includes(
                              "today"
                            )
                          ? "text-orange-600"
                          : "text-gray-500"
                      }`}
                    >
                      {getDaysUntilExpiry(reservation.expiryDate)}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedReservation(reservation)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                          <DialogTitle>Reservation Details</DialogTitle>
                          <DialogDescription>
                            Reservation ID: {reservation.id}
                          </DialogDescription>
                        </DialogHeader>

                        {selectedReservation && (
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-medium mb-2">
                                  Book Information
                                </h4>
                                <div className="text-sm space-y-1">
                                  <div>
                                    <strong>Title:</strong>{" "}
                                    {selectedReservation.bookTitle}
                                  </div>
                                  <div>
                                    <strong>Author:</strong>{" "}
                                    {selectedReservation.bookAuthor}
                                  </div>
                                  <div>
                                    <strong>Book ID:</strong>{" "}
                                    {selectedReservation.bookId}
                                  </div>
                                  <div>
                                    <strong>ISBN:</strong>{" "}
                                    {selectedReservation.bookIsbn}
                                  </div>
                                </div>
                              </div>
                              <div>
                                <h4 className="font-medium mb-2">
                                  Borrower Information
                                </h4>
                                <div className="text-sm space-y-1">
                                  <div>
                                    <strong>Name:</strong>{" "}
                                    {selectedReservation.borrowerName}
                                  </div>
                                  <div>
                                    <strong>ID:</strong>{" "}
                                    {selectedReservation.borrowerId}
                                  </div>
                                  <div>
                                    <strong>Type:</strong>{" "}
                                    {selectedReservation.borrowerRole}
                                  </div>
                                  <div>
                                    <strong>Email:</strong>{" "}
                                    {selectedReservation.borrowerEmail}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div>
                              <h4 className="font-medium mb-2">
                                Reservation Details
                              </h4>
                              <div className="text-sm space-y-1">
                                <div>
                                  <strong>Status:</strong>{" "}
                                  {getStatusBadge(selectedReservation.status)}
                                </div>
                                <div>
                                  <strong>Priority:</strong>{" "}
                                  {getPriorityBadge(
                                    selectedReservation.priority
                                  )}
                                </div>
                                <div>
                                  <strong>Reservation Date:</strong>{" "}
                                  {selectedReservation.reservationDate}
                                </div>
                                <div>
                                  <strong>Expiry Date:</strong>{" "}
                                  {selectedReservation.expiryDate}
                                </div>
                                <div>
                                  <strong>Notifications Sent:</strong>{" "}
                                  {selectedReservation.notificationsSent}
                                </div>
                              </div>
                            </div>

                            {selectedReservation.currentBorrowerId && (
                              <div>
                                <h4 className="font-medium mb-2">
                                  Current Borrower
                                </h4>
                                <div className="text-sm space-y-1">
                                  <div>
                                    <strong>Name:</strong>{" "}
                                    {selectedReservation.currentBorrowerName}
                                  </div>
                                  <div>
                                    <strong>ID:</strong>{" "}
                                    {selectedReservation.currentBorrowerId}
                                  </div>
                                  <div>
                                    <strong>Expected Return:</strong>{" "}
                                    {selectedReservation.expectedReturnDate}
                                  </div>
                                </div>
                              </div>
                            )}

                            {selectedReservation.notes && (
                              <div>
                                <h4 className="font-medium mb-2">Notes</h4>
                                <div className="text-sm p-3 bg-gray-50 rounded">
                                  {selectedReservation.notes}
                                </div>
                              </div>
                            )}

                            {selectedReservation?.status === "ACTIVE" && (
                              <div>
                                <h4 className="font-medium mb-2">
                                  Review Notes *
                                </h4>
                                <textarea
                                  className="w-full p-2 border border-gray-300 rounded-md text-sm"
                                  placeholder="Add your review comments (required)..."
                                  value={reviewNotes}
                                  onChange={(e) =>
                                    setReviewNotes(e.target.value)
                                  }
                                  rows={3}
                                  required
                                />
                              </div>
                            )}
                          </div>
                        )}

                        <DialogFooter>
                          <div className="flex space-x-2">
                            {selectedReservation?.status === "ACTIVE" && (
                              <>
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setConfirmAction("reject");
                                    setShowConfirmDialog(true);
                                  }}
                                >
                                  <XCircle className="w-4 h-4 mr-2" />
                                  Reject
                                </Button>
                                <Button
                                  onClick={() => {
                                    setConfirmAction("approve");
                                    setShowConfirmDialog(true);
                                  }}
                                >
                                  <CheckCircle className="w-4 h-4" />
                                  Approve
                                </Button>
                              </>
                            )}
                            {selectedReservation?.status === "READY" && (
                              <>
                                <Button
                                  variant="outline"
                                  onClick={() =>
                                    handleNotifyBorrower(selectedReservation.id)
                                  }
                                >
                                  <Bell className="w-4 h-4 mr-2" />
                                  Notify
                                </Button>
                                <Button
                                  onClick={() => {
                                    setConfirmAction("fulfill");
                                    setShowConfirmDialog(true);
                                  }}
                                >
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  Fulfill
                                </Button>
                              </>
                            )}
                            {(selectedReservation?.status === "EXPIRED" ||
                              selectedReservation?.status === "CANCELLED") && (
                              <Button
                                variant="outline"
                                onClick={handleCancelReservation}
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Cancel
                              </Button>
                            )}
                          </div>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    {reservation.status === "READY" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedReservation(reservation);
                          setConfirmAction("fulfill");
                          setShowConfirmDialog(true);
                        }}
                        className="text-green-600 hover:text-green-700"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </Button>
                    )}

                    {reservation.status === "Ready for Pickup" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleNotifyBorrower(reservation.id)}
                      >
                        <Bell className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleViewQueue(
                          reservation.bookId,
                          reservation.bookTitle
                        )
                      }
                    >
                      <Users className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filteredReservations.length === 0 && (
          <div className="p-8 text-center">
            <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No reservations found
            </h3>
            <p className="text-gray-600">
              No book reservations match your search criteria.
            </p>
          </div>
        )}
      </div>

      {/* Queue Dialog */}
      <Dialog open={showQueueDialog} onOpenChange={setShowQueueDialog}>
        <DialogContent className="sm:max-w-[800px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Reservation Queue Management
            </DialogTitle>
            <DialogDescription className="text-base">
              <div className="flex items-center gap-2">
                <span className="font-medium">Book:</span>
                <span className="text-blue-600">
                  {selectedBookForQueue?.title}
                </span>
              </div>
            </DialogDescription>
          </DialogHeader>

          {selectedBookQueue.length > 0 ? (
            <div className="space-y-6">
              {/* Queue Summary */}
              <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-full">
                        <Users className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-blue-900">
                          Queue Summary
                        </h3>
                        <p className="text-sm text-blue-700">
                          {selectedBookQueue.length} active reservation
                          {selectedBookQueue.length !== 1 ? "s" : ""} in queue
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-blue-600">
                        {selectedBookQueue.length}
                      </div>
                      <div className="text-xs text-blue-600">
                        Total in Queue
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Queue Table */}
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader className="bg-gray-50">
                    <TableRow>
                      <TableHead className="font-semibold text-gray-700">
                        Queue Position
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Borrower Information
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Role
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Priority Level
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Status
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Reservation Date
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedBookQueue.map((queueItem, index) => (
                      <TableRow
                        key={queueItem.id}
                        className={`${
                          index === 0
                            ? "bg-green-50 border-l-4 border-green-500"
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <TableCell className="font-bold">
                          <div className="flex items-center gap-2">
                            {index === 0 && (
                              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                            )}
                            <span
                              className={
                                index === 0 ? "text-green-700" : "text-gray-700"
                              }
                            >
                              #{queueItem.queuePosition}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-medium text-gray-900">
                              {queueItem.borrowerName}
                            </div>
                            <div className="text-sm text-gray-600 flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {queueItem.borrowerEmail}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {queueItem.borrowerRole}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {getPriorityBadge(queueItem.priority)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(queueItem.status)}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div className="font-medium">
                              {new Date(
                                queueItem.reservationDate
                              ).toLocaleDateString()}
                            </div>
                            <div className="text-gray-500">
                              {new Date(
                                queueItem.reservationDate
                              ).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {index === 0 &&
                            queueItem.status === "Ready for Pickup" && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedReservation(queueItem);
                                  setShowQueueDialog(false);
                                  setConfirmAction("fulfill");
                                  setShowConfirmDialog(true);
                                }}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Fulfill
                              </Button>
                            )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Queue Legend */}
              <Card className="bg-gray-50">
                <CardContent className="p-4">
                  <h4 className="font-medium text-gray-700 mb-3">
                    Queue Legend
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span>First in queue (Ready for pickup)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <span>Waiting in queue</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span>Pending approval</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                      <span>Expired or cancelled</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="p-4 bg-gray-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <Users className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No Active Reservations
              </h3>
              <p className="text-gray-600 max-w-md mx-auto">
                There are currently no active reservations for this book. The
                queue is empty.
              </p>
            </div>
          )}

          <DialogFooter className="border-t pt-4">
            <Button variant="outline" onClick={() => setShowQueueDialog(false)}>
              Close Queue View
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirm Action</DialogTitle>
            <DialogDescription>
              Are you sure you want to proceed with this action?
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
    </div>
  );
}
