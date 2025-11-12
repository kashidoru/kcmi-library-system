"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  User,
  BookOpen,
  Calendar,
  Search,
  RefreshCw,
  Eye,
  Check,
  X,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ProgressIndicator,
  BORROW_REQUEST_PROGRESS_STEPS,
} from "@/components/ui/progress-indicator";
import { useModuleRealtimeSync } from "@/hooks/use-module-realtime-sync";
import { getValidConditionOptions, getConditionDisplayInfo, type BookCondition } from "@/components/utils/condition-validation";

interface BorrowRequest {
  id: string;
  bookId: string;
  userId: string;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
    availableCopies: number;
  };
  userFirstName: string;
  userLastName: string;
  userEmail: string;
  userRole: string;
  userPhoto?: string;
  status: string;
  requestDate: string;
  expectedReturnDate?: string;
  processedDate?: string;
  initialCondition?: string;
  conditionNotes?: string;
  requestNotes?: string;
  processedBy?: string;
  processedByName?: string;
  rejectionReason?: string;
  daysSinceRequest: number;
}

interface BorrowRequestsProps {
  className?: string;
}

export function BorrowRequests({ className }: BorrowRequestsProps) {
  const [requests, setRequests] = useState<BorrowRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedRequest, setSelectedRequest] = useState<BorrowRequest | null>(
    null
  );
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [showProcessDialog, setShowProcessDialog] = useState(false);
  const [bookCondition, setBookCondition] = useState<string>("");
  const [conditionNotes, setConditionNotes] = useState<string>("");
  const [selectedCopy, setSelectedCopy] = useState<any>(null);
  const [currentCondition, setCurrentCondition] = useState<BookCondition | null>(null);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        status: statusFilter,
        search: searchTerm,
        page: "1",
        limit: "50",
      });

      const response = await fetch(`/api/borrow-requests?${params}`);
      const data = await response.json();

      if (data.success) {
        setRequests(data.data.requests);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch borrow requests",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error fetching borrow requests:", error);
      toast({
        title: "Error",
        description: "Failed to fetch borrow requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch and when filters change
  useEffect(() => {
    fetchRequests();
  }, [statusFilter, searchTerm]);

  // Real-time sync: auto-refresh when new borrow requests are created on mobile or status changes
  useModuleRealtimeSync("borrow-requests", () => {
    console.log(
      "🔄 Borrow requests: Received real-time update, refreshing data..."
    );
    // Add a small delay to ensure database is updated before fetching
    setTimeout(() => {
      fetchRequests();
    }, 300);
  });

  // Fetch available copy details when process dialog opens
  useEffect(() => {
    const fetchAvailableCopy = async () => {
      if (showProcessDialog && selectedRequest) {
        try {
          const response = await fetch(`/api/books/${selectedRequest.bookId}/copies?status=AVAILABLE`);
          const data = await response.json();
          
          if (data.success && data.data.length > 0) {
            // Get the first available copy (lowest copy number)
            const sortedCopies = data.data.sort((a: any, b: any) => a.copyNumber - b.copyNumber);
            const firstCopy = sortedCopies[0];
            setSelectedCopy(firstCopy);
            setCurrentCondition(firstCopy.condition as BookCondition);
            // Set initial condition to current condition (default - librarian can change)
            setBookCondition(firstCopy.condition);
          }
        } catch (error) {
          console.error("Error fetching available copy:", error);
        }
      } else {
        // Reset when dialog closes
        setSelectedCopy(null);
        setCurrentCondition(null);
        setBookCondition("");
      }
    };

    fetchAvailableCopy();
  }, [showProcessDialog, selectedRequest]);

  const handleProcessRequest = async (
    requestId: string,
    action: string,
    copyId?: string
  ) => {
    try {
      setProcessing(true);

      const response = await fetch(`/api/borrow-requests/${requestId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          copyId,
          librarianId: "system", // You can get this from auth context
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Server error: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: data.message,
        });
        fetchRequests();
        setShowDetailsDialog(false);
      } else {
        toast({
          title: "Error",
          description: data.error?.message || data.error?.details || "Failed to process request",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("Error processing request:", error);
      const errorMessage = error?.message || "Failed to process request. Please try again.";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleProcessBorrow = async () => {
    if (!selectedRequest) {
      toast({
        title: "Missing Information",
        description: "Request information is required.",
        variant: "destructive",
      });
      return;
    }

    try {
      setProcessing(true);

      const response = await fetch(
        `/api/borrow-requests/${selectedRequest.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "PROCESS",
            copyId: selectedCopy?.id, // Send the specific copy ID
            initialCondition: bookCondition || currentCondition, // Use selected or default to current
            conditionNotes: conditionNotes,
            expectedReturnDate: selectedRequest.expectedReturnDate || undefined, // Include expected return date if available
            librarianId: "system", // You can get this from auth context
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Server error: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Borrow Processed Successfully",
          description:
            "Book has been borrowed and the transaction is complete.",
        });

        // Reset form
        setBookCondition("");
        setConditionNotes("");
        setSelectedCopy(null);
        setCurrentCondition(null);
        setShowProcessDialog(false);
        setShowDetailsDialog(false);
        setSelectedRequest(null);

        await fetchRequests();
      } else {
        toast({
          title: "Error",
          description: data.error?.message || data.error?.details || "Failed to process borrow",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("Error processing borrow:", error);
      const errorMessage = error?.message || "Failed to process borrow. Please try again.";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      case "APPROVED":
        return (
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Approved
          </Badge>
        );
      case "REJECTED":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </Badge>
        );
      case "CANCELLED":
        return (
          <Badge variant="outline">
            <X className="w-3 h-3 mr-1" />
            Cancelled
          </Badge>
        );
      case "COMPLETED":
        return (
          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredRequests = requests.filter((request) => {
    const matchesSearch =
      request.userFirstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.userLastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.book.author.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">
            Borrow Requests
          </h2>
          <p className="text-sm text-slate-600">
            Manage student and teacher borrow requests
          </p>
        </div>
        <Button onClick={fetchRequests} variant="outline" size="sm">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search by user name, email, or book title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Requests List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredRequests.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No borrow requests found
            </h3>
            <p className="text-gray-600">
              No requests match your current filters.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => (
            <Card
              key={request.id}
              className="hover:shadow-md transition-shadow"
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={request.userPhoto} />
                        <AvatarFallback>
                          {request.userFirstName[0]}
                          {request.userLastName[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-medium text-slate-900">
                          {request.userFirstName} {request.userLastName}
                        </h3>
                        <p className="text-sm text-slate-600">
                          {request.userEmail}
                        </p>
                        <p className="text-xs text-slate-500 capitalize">
                          {request.userRole}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-slate-500" />
                        <span className="font-medium">
                          {request.book.title}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 ml-6">
                        by {request.book.author}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-slate-500 ml-6">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Requested{" "}
                          {new Date(request.requestDate).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {request.daysSinceRequest} days ago
                        </div>
                        {request.book.availableCopies > 0 && (
                          <div className="flex items-center gap-1 text-green-600">
                            <CheckCircle className="w-4 h-4" />
                            {request.book.availableCopies} copies available
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {getStatusBadge(request.status)}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedRequest(request);
                        setShowDetailsDialog(true);
                      }}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Borrow Request Details</DialogTitle>
            <DialogDescription>
              Review and process this borrow request
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-4">
              {/* User Info */}
              <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={selectedRequest.userPhoto} />
                  <AvatarFallback>
                    {selectedRequest.userFirstName[0]}
                    {selectedRequest.userLastName[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-medium text-slate-900">
                    {selectedRequest.userFirstName}{" "}
                    {selectedRequest.userLastName}
                  </h3>
                  <p className="text-sm text-slate-600">
                    {selectedRequest.userEmail}
                  </p>
                  <p className="text-xs text-slate-500 capitalize">
                    {selectedRequest.userRole}
                  </p>
                </div>
              </div>

              {/* Book Info */}
              <div className="p-3 bg-slate-50 rounded-lg">
                <h4 className="font-medium text-slate-900 mb-2">
                  Book Details
                </h4>
                <p className="font-medium">{selectedRequest.book.title}</p>
                <p className="text-sm text-slate-600">
                  by {selectedRequest.book.author}
                </p>
                <p className="text-sm text-slate-500">
                  ISBN: {selectedRequest.book.isbn}
                </p>
                <div className="mt-2">
                  {getStatusBadge(selectedRequest.status)}
                </div>
              </div>

              {/* Progress Indicator */}
              <div className="mt-4">
                <label className="text-sm font-medium text-slate-700 mb-2 block">
                  Request Progress
                </label>
                <ProgressIndicator
                  steps={
                    BORROW_REQUEST_PROGRESS_STEPS[
                      selectedRequest.status as keyof typeof BORROW_REQUEST_PROGRESS_STEPS
                    ] || BORROW_REQUEST_PROGRESS_STEPS.PENDING
                  }
                  orientation="horizontal"
                  className="mb-3"
                />
              </div>

              {/* Request Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Request Date
                  </label>
                  <p className="text-sm text-slate-600">
                    {new Date(selectedRequest.requestDate).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Days Since Request
                  </label>
                  <p className="text-sm text-slate-600">
                    {selectedRequest.daysSinceRequest} days
                  </p>
                </div>
                {selectedRequest.expectedReturnDate && (
                  <div>
                    <label className="text-sm font-medium text-slate-700">
                      Expected Return
                    </label>
                    <p className="text-sm text-slate-600">
                      {new Date(
                        selectedRequest.expectedReturnDate
                      ).toLocaleDateString()}
                    </p>
                  </div>
                )}
                {selectedRequest.processedDate && (
                  <div>
                    <label className="text-sm font-medium text-slate-700">
                      Processed Date
                    </label>
                    <p className="text-sm text-slate-600">
                      {new Date(
                        selectedRequest.processedDate
                      ).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>

              {/* Notes */}
              {(selectedRequest.requestNotes ||
                selectedRequest.conditionNotes) && (
                <div className="space-y-3">
                  {selectedRequest.requestNotes && (
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Request Notes
                      </label>
                      <p className="text-sm text-slate-600 p-2 bg-slate-50 rounded">
                        {selectedRequest.requestNotes}
                      </p>
                    </div>
                  )}
                  {selectedRequest.conditionNotes && (
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Condition Notes
                      </label>
                      <p className="text-sm text-slate-600 p-2 bg-slate-50 rounded">
                        {selectedRequest.conditionNotes}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Rejection Reason */}
              {selectedRequest.rejectionReason && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <label className="text-sm font-medium text-red-700">
                    Rejection Reason
                  </label>
                  <p className="text-sm text-red-600">
                    {selectedRequest.rejectionReason}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowDetailsDialog(false)}
            >
              Close
            </Button>
            {selectedRequest?.status === "PENDING" && (
              <>
                <Button
                  variant="destructive"
                  onClick={() =>
                    handleProcessRequest(selectedRequest.id, "REJECT")
                  }
                  disabled={processing}
                >
                  <X className="w-4 h-4 mr-2" />
                  Reject
                </Button>
                <Button
                  onClick={() =>
                    handleProcessRequest(selectedRequest.id, "APPROVE")
                  }
                  disabled={processing}
                >
                  <Check className="w-4 h-4 mr-2" />
                  Approve
                </Button>
              </>
            )}
            {selectedRequest?.status === "APPROVED" && (
              <Button
                onClick={() =>
                  handleProcessRequest(selectedRequest.id, "MARK_READY")
                }
                disabled={processing}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Check className="w-4 h-4 mr-2" />
                Mark Ready for Pickup
              </Button>
            )}
            {selectedRequest?.status === "READY_FOR_PICKUP" && (
              <Button
                onClick={() => setShowProcessDialog(true)}
                disabled={processing}
                className="bg-green-600 hover:bg-green-700"
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Process Borrow
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Process Borrow Dialog */}
      <Dialog open={showProcessDialog} onOpenChange={setShowProcessDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Process Borrow - Ready for Pickup</DialogTitle>
            <DialogDescription>
              Complete the borrowing process for{" "}
              {selectedRequest?.userFirstName} {selectedRequest?.userLastName}
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6">
              {/* Book Information */}
              <div className="p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">
                  Book Information
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-blue-700">Title:</span>
                    <span className="ml-2">{selectedRequest.book.title}</span>
                  </div>
                  <div>
                    <span className="font-medium text-blue-700">Author:</span>
                    <span className="ml-2">{selectedRequest.book.author}</span>
                  </div>
                  <div>
                    <span className="font-medium text-blue-700">ISBN:</span>
                    <span className="ml-2">{selectedRequest.book.isbn}</span>
                  </div>
                  <div>
                    <span className="font-medium text-blue-700">
                      Available Copies:
                    </span>
                    <span className="ml-2">
                      {selectedRequest.book.availableCopies}
                    </span>
                  </div>
                </div>
              </div>

              {/* Borrower Information */}
              <div className="p-4 bg-green-50 rounded-lg">
                <h3 className="font-semibold text-green-900 mb-2">
                  Borrower Information
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-green-700">Name:</span>
                    <span className="ml-2">
                      {selectedRequest.userFirstName}{" "}
                      {selectedRequest.userLastName}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-green-700">Email:</span>
                    <span className="ml-2">{selectedRequest.userEmail}</span>
                  </div>
                  <div>
                    <span className="font-medium text-green-700">Role:</span>
                    <span className="ml-2 capitalize">
                      {selectedRequest.userRole}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-green-700">
                      Request Date:
                    </span>
                    <span className="ml-2">
                      {new Date(
                        selectedRequest.requestDate
                      ).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Book Copy Information */}
              <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">
                  📖 Book Copy to be Borrowed
                </h3>
                {selectedCopy ? (
                  <div className="space-y-2">
                    <div className="text-sm">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-blue-700 font-medium">Copy Number:</p>
                          <p className="text-gray-900 font-semibold text-lg">#{selectedCopy.copyNumber}</p>
                        </div>
                        <div>
                          <p className="text-blue-700 font-medium">Current Condition:</p>
                          <p className="text-gray-900 font-semibold">
                            {currentCondition && (
                              <>
                                {getConditionDisplayInfo(currentCondition).emoji} {getConditionDisplayInfo(currentCondition).label}
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 p-2 bg-white rounded border border-blue-200">
                        <p className="text-xs text-blue-700">
                          <strong>Copy ID:</strong> {selectedCopy.id}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-gray-700">
                    <p>
                      Loading copy information...
                    </p>
                  </div>
                )}
              </div>

              {/* Book Condition Assessment */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Assess Book Condition
                </label>
                <p className="text-xs text-gray-500">
                  {currentCondition 
                    ? `Current condition: ${getConditionDisplayInfo(currentCondition).emoji} ${getConditionDisplayInfo(currentCondition).label}. Change only if different.`
                    : "Select the book's current condition"}
                </p>
                <Select value={bookCondition} onValueChange={setBookCondition}>
                  <SelectTrigger className={bookCondition === currentCondition ? "border-green-300 bg-green-50" : ""}>
                    <SelectValue placeholder="Select condition (defaults to current)" />
                  </SelectTrigger>
                  <SelectContent>
                    {currentCondition && getValidConditionOptions(currentCondition).map((condition) => {
                      const info = getConditionDisplayInfo(condition);
                      const isCurrent = condition === currentCondition;
                      return (
                        <SelectItem key={condition} value={condition}>
                          {info.emoji} {info.label}{isCurrent ? " (Current - No Change)" : ""} - {info.description}
                        </SelectItem>
                      );
                    })}
                    {!currentCondition && (
                      <>
                        <SelectItem value="EXCELLENT">
                          🟢 Excellent - Perfect condition
                        </SelectItem>
                        <SelectItem value="GOOD">
                          🟡 Good - Good condition with minor wear
                        </SelectItem>
                        <SelectItem value="FAIR">
                          🟠 Fair - Fair condition with noticeable wear
                        </SelectItem>
                        <SelectItem value="POOR">
                          🔴 Poor - Poor condition with significant wear
                        </SelectItem>
                        <SelectItem value="DAMAGED">
                          ⚫ Damaged - Damaged condition - cannot improve
                        </SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
                {bookCondition === currentCondition && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" />
                    No condition change - book remains {getConditionDisplayInfo(currentCondition!).label}
                  </p>
                )}
              </div>

              {/* Condition Notes */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Condition Notes (Optional)
                </label>
                <textarea
                  className="w-full p-3 border border-gray-300 rounded-md resize-none"
                  rows={3}
                  placeholder="Add any notes about the book's condition..."
                  value={conditionNotes}
                  onChange={(e) => setConditionNotes(e.target.value)}
                />
              </div>

              {/* Expected Return Date */}
              <div className="p-4 bg-yellow-50 rounded-lg">
                <h3 className="font-semibold text-yellow-900 mb-2">
                  Borrowing Details
                </h3>
                <div className="text-sm text-yellow-700">
                  <p>
                    <strong>Expected Return Date:</strong>{" "}
                    {selectedRequest.expectedReturnDate
                      ? new Date(
                          selectedRequest.expectedReturnDate
                        ).toLocaleDateString()
                      : "Not specified"}
                  </p>
                  <p className="mt-1">
                    <strong>Note:</strong> The book will be marked as borrowed
                    and the user will be responsible for returning it by the due
                    date.
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowProcessDialog(false);
                setBookCondition("");
                setConditionNotes("");
                setSelectedCopy(null);
                setCurrentCondition(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleProcessBorrow}
              disabled={processing || !selectedCopy}
              className="bg-green-600 hover:bg-green-700"
            >
              {processing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4 mr-2" />
                  Complete Borrow
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default BorrowRequests;
