"use client";

import { useState, useEffect } from "react";
import { useModuleRealtimeSync } from "@/hooks/use-module-realtime-sync";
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
  Search,
  Filter,
  AlertTriangle,
  CheckCircle,
  Eye,
  CreditCard,
  Clock,
  FileCheck,
  BookOpen,
  RefreshCw,
} from "lucide-react";

export function LostDamagedBooks() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [resolution, setResolution] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fineAmount, setFineAmount] = useState("");
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showResolutionChoiceDialog, setShowResolutionChoiceDialog] =
    useState(false);
  const [showReplacementDialog, setShowReplacementDialog] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    "resolve" | "resolution-choice" | "replacement" | null
  >(null);
  const [activeTab, setActiveTab] = useState("pending");
  const [resolutionChoice, setResolutionChoice] = useState("");
  const [settingResolution, setSettingResolution] = useState(false);
  const [replacementBookDetails, setReplacementBookDetails] = useState({
    isbn: "",
    title: "",
    author: "",
    publisher: "",
    year: "",
    edition: "",
    condition: "",
    copyNumber: "",
  });

  // Fetch lost/damaged reports from API
  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/lost-damaged-reports");
      if (response.ok) {
        const data = await response.json();
        setReports(data);
      } else {
        console.error("Failed to fetch lost/damaged reports");
      }
    } catch (error) {
      console.error("Error fetching lost/damaged reports:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // Real-time sync: auto-refresh when lost/damaged reports are created on mobile
  useModuleRealtimeSync("lost-damaged", () => {
    console.log(
      "🔄 Lost/Damaged: Received real-time update, refreshing data..."
    );
    fetchReports();
  });

  // Listen for fine processing events to refresh reports
  useEffect(() => {
    const handleFineProcessed = () => {
      fetchReports();
    };

    window.addEventListener("fineProcessed", handleFineProcessed);

    return () => {
      window.removeEventListener("fineProcessed", handleFineProcessed);
    };
  }, []);

  // Derived view states
  const isOnProcess = (r: any) =>
    (r.status === "ON_PROCESS" && r.resolutionType === "FINE_PAID") || // Fine set, waiting for payment
    (r.status === "ON_PROCESS" && r.resolutionChoice === "PAY" && !r.resolutionType) || // Payment choice set but fine not yet set
    (r.status === "RESOLVED" && r.resolutionType === "FINE_PAID"); // Legacy: fine set but not yet paid (should be ON_PROCESS)
  const isPendingReplacement = (r: any) =>
    r.replacementStatus === "PENDING_REPLACEMENT" &&
    (r.status === "PENDING" || r.status === "ON_PROCESS") &&
    r.resolutionChoice === "REPLACE";
  const isReplacementBrought = (r: any) =>
    r.replacementStatus === "REPLACEMENT_BROUGHT" &&
    (r.status === "PENDING" || r.status === "ON_PROCESS") &&
    r.resolutionChoice === "REPLACE";
  const isResolvedFinal = (r: any) =>
    r.status === "RESOLVED" &&
    (r.resolutionType === "REPLACEMENT" ||
      r.resolutionType === "WAIVED" ||
      r.resolutionType === "FINE_PAID_COMPLETE"); // Only show as resolved when fine is completely paid

  const filteredReports = reports.filter((report) => {
    const matchesSearch =
      searchTerm === "" ||
      report.borrowerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.bookTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.bookId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.id.toLowerCase().includes(searchTerm.toLowerCase());

    let effectiveStatus = report.status;
    if (isOnProcess(report)) {
      effectiveStatus = "ON_PROCESS";
    } else if (isPendingReplacement(report)) {
      effectiveStatus = "PENDING_REPLACEMENT";
    } else if (isReplacementBrought(report)) {
      effectiveStatus = "REPLACEMENT_BROUGHT";
    }

    const matchesStatus =
      statusFilter === "all" || effectiveStatus === statusFilter;
    const matchesType =
      typeFilter === "all" || report.reportType.toLowerCase() === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusBadge = (status: string, report: any) => {
    // For RESOLVED reports with unpaid fines, show as "ON_PROCESS"
    if (status === "RESOLVED" && report.resolutionType === "FINE_PAID") {
      return <Badge className="bg-orange-500">On Process</Badge>;
    }

    // For RESOLVED reports with completed fine payments, show as "Resolved"
    if (
      status === "RESOLVED" &&
      report.resolutionType === "FINE_PAID_COMPLETE"
    ) {
      return <Badge className="bg-green-500">Resolved - Fine Paid</Badge>;
    }

    // For PENDING_REPLACEMENT status
    if (status === "PENDING_REPLACEMENT") {
      return <Badge className="bg-yellow-500">Pending Replacement</Badge>;
    }

    // For REPLACEMENT_BROUGHT status
    if (status === "REPLACEMENT_BROUGHT") {
      return <Badge className="bg-blue-500">Replacement Brought</Badge>;
    }

    switch (status) {
      case "PENDING":
        return <Badge variant="secondary">Pending Resolution</Badge>;
      case "ON_PROCESS":
        return <Badge className="bg-orange-500">On Process</Badge>;
      case "RESOLVED":
        if (report.resolutionType === "REPLACEMENT") {
          return <Badge className="bg-green-500">Resolved - Replacement</Badge>;
        }
        return <Badge className="bg-green-500">Resolved</Badge>;
      case "Resolved - Replacement":
        return <Badge variant="default">Resolved - Replacement</Badge>;
      case "Resolved - Fine Paid":
        return <Badge className="bg-green-500">Resolved - Fine Paid</Badge>;
      case "Resolved - Waived":
        return <Badge className="bg-blue-500">Resolved - Waived</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "Lost":
        return <Badge variant="destructive">Lost</Badge>;
      case "Damaged":
        return <Badge className="bg-orange-500">Damaged</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  const handleProcessPayment = async () => {
    if (!fineAmount.trim()) {
      alert("Please enter a fine amount.");
      return;
    }

    try {
      const response = await fetch(
        `/api/lost-damaged-reports/${selectedReport.id}/process-payment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fineAmount: parseFloat(fineAmount),
            librarianId: "current_librarian", // This should come from auth context
            notes: resolutionNotes,
          }),
        }
      );

      if (response.ok) {
        const result = await response.json();
        alert(
          "Fine has been set successfully! The report is now in 'On Process' status. Please process the payment in the Fine Management module. The report will be marked as resolved once the fine is fully paid."
        );
        setShowPaymentDialog(false);
        setSelectedReport(null);
        setFineAmount("");
        setResolutionNotes("");
        fetchReports(); // Refresh the list
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to process payment");
      }
    } catch (error) {
      console.error("Error processing payment:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to process payment. Please try again."
      );
    }
  };

  const handleResolve = async () => {
    if (!selectedReport) return;

    try {
      const response = await fetch(
        `/api/lost-damaged-reports/${selectedReport.id}/resolve`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            librarianId: "current_librarian", // This should come from auth context
            notes: resolutionNotes,
          }),
        }
      );

      if (response.ok) {
        const result = await response.json();
        alert("Report resolved successfully after fine payment!");
        setShowConfirmDialog(false);
        setSelectedReport(null);
        setResolution("");
        setResolutionNotes("");
        fetchReports(); // Refresh the list
      } else {
        const errorData = await response.json();
        const errorMessage = errorData.error || "Failed to resolve report";
        // Show specific message for FINE_PENDING error
        if (errorData.code === "FINE_PENDING") {
          alert(errorMessage);
        } else {
          throw new Error(errorMessage);
        }
      }
    } catch (error) {
      console.error("Error resolving report:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to resolve report. Please try again."
      );
    }
  };

  const handleSetResolutionChoice = async () => {
    if (!selectedReport || !resolutionChoice) {
      alert("Please select a resolution choice.");
      return;
    }

    // Validate fine amount for PAY resolution
    if (resolutionChoice === "PAY") {
      const amountToUse = fineAmount || selectedReport.replacementCost?.toString() || "";
      const parsedAmount = parseFloat(amountToUse);
      
      if (!amountToUse || isNaN(parsedAmount) || parsedAmount <= 0) {
        alert("Please enter a valid fine amount greater than 0.");
        return;
      }
    }

    try {
      setSettingResolution(true);
      
      // Determine the fine amount to send - use state value or fallback to replacement cost
      const amountToSend = resolutionChoice === "PAY" 
        ? parseFloat(fineAmount || selectedReport.replacementCost?.toString() || "0")
        : undefined;

      const response = await fetch(
        `/api/lost-damaged-reports/${selectedReport.id}/set-resolution-choice`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            resolutionChoice,
            fineAmount: amountToSend,
            librarianId: "current_librarian", // This should come from auth context
            notes: resolutionNotes,
          }),
        }
      );

      if (response.ok) {
        const result = await response.json();
        alert(result.message);
        setShowResolutionChoiceDialog(false);
        setSelectedReport(null);
        setResolutionChoice("");
        setResolutionNotes("");
        setFineAmount(""); // Clear fine amount
        fetchReports(); // Refresh the list
      } else {
        const errorData = await response.json();
        const errorMessage = errorData.error || "Failed to set resolution choice";
        
        // Check if the error is about report status
        if (errorMessage.includes("Only PENDING reports")) {
          alert(
            `Cannot set resolution choice: ${errorMessage}. The report status may have changed. Please refresh the page and try again.`
          );
          fetchReports(); // Refresh to get latest status
        } else {
          throw new Error(errorMessage);
        }
      }
    } catch (error) {
      console.error("Error setting resolution choice:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to set resolution choice. Please try again."
      );
    } finally {
      setSettingResolution(false);
    }
  };

  const handleRecordReplacement = async () => {
    if (!selectedReport) return;

    // Validate required fields
    const requiredFields = [
      "isbn",
      "title",
      "author",
      "condition",
      "copyNumber",
    ];
    const missingFields = requiredFields.filter(
      (field) =>
        !replacementBookDetails[field as keyof typeof replacementBookDetails]
    );

    if (missingFields.length > 0) {
      alert(`Please fill in all required fields: ${missingFields.join(", ")}`);
      return;
    }

    try {
      const response = await fetch(
        `/api/lost-damaged-reports/${selectedReport.id}/record-replacement`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            replacementBookDetails,
            librarianId: "current_librarian", // This should come from auth context
            notes: resolutionNotes,
          }),
        }
      );

      if (response.ok) {
        const result = await response.json();
        alert(result.message);
        setShowReplacementDialog(false);
        setSelectedReport(null);
        setReplacementBookDetails({
          isbn: "",
          title: "",
          author: "",
          publisher: "",
          year: "",
          edition: "",
          condition: "",
          copyNumber: "",
        });
        setResolutionNotes("");
        fetchReports(); // Refresh the list
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to record replacement");
      }
    } catch (error) {
      console.error("Error recording replacement:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to record replacement. Please try again."
      );
    }
  };

  const handleConfirmAction = () => {
    if (confirmAction === "resolve") {
      handleResolve();
    } else if (confirmAction === "resolution-choice") {
      // Ensure fineAmount is initialized when opening resolution choice dialog
      if (selectedReport && !fineAmount) {
        setFineAmount(selectedReport.replacementCost?.toString() || "");
      }
      setShowResolutionChoiceDialog(true);
    } else if (confirmAction === "replacement") {
      // Prefill replacement details with original book info
      if (selectedReport) {
        setReplacementBookDetails({
          isbn:
            (selectedReport as any).isbn ||
            (selectedReport as any).bookIsbn ||
            "",
          title: (selectedReport as any).bookTitle || "",
          author:
            (selectedReport as any).author ||
            (selectedReport as any).bookAuthor ||
            "",
          publisher: "",
          year: "",
          edition: "",
          condition: (selectedReport as any).bookCopyCondition || "",
          copyNumber: ((selectedReport as any).bookCopyNumber ?? "").toString(),
        });
      }
      setShowReplacementDialog(true);
    }
    setShowConfirmDialog(false);
    setConfirmAction(null);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Lost & Damaged Books
          </h1>
          <p className="text-gray-600">
            Track and manage reports of lost or damaged books
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredReports.length}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Resolution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {filteredReports.filter((r) => r.status === "PENDING").length}
            </div>
            <p className="text-xs text-muted-foreground">Need attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">On Process</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {filteredReports.filter((r) => isOnProcess(r)).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Fine set, waiting payment
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Replacement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {filteredReports.filter((r) => isPendingReplacement(r)).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Waiting for replacement book
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Resolved Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {filteredReports.filter((r) => isResolvedFinal(r)).length}
            </div>
            <p className="text-xs text-muted-foreground">Completed cases</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filter Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Input
                placeholder="Search by borrower, book, or report ID..."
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
                <SelectItem value="PENDING">Pending Resolution</SelectItem>
                <SelectItem value="ON_PROCESS">On Process</SelectItem>
                <SelectItem value="PENDING_REPLACEMENT">
                  Pending Replacement
                </SelectItem>
                <SelectItem value="REPLACEMENT_BROUGHT">
                  Replacement Brought
                </SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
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

      {/* Reports Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="pending" className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Pending Resolution
          </TabsTrigger>
          <TabsTrigger value="on-process" className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            On Process
          </TabsTrigger>
          <TabsTrigger value="replacement" className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Replacement
          </TabsTrigger>
          <TabsTrigger value="resolved" className="flex items-center gap-2">
            <FileCheck className="w-4 h-4" />
            Resolved Reports
          </TabsTrigger>
        </TabsList>

        {/* Pending Resolution Tab */}
        <TabsContent value="pending" className="mt-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">
                  Pending Resolution Reports
                </h3>
                <p className="text-sm text-gray-600">
                  {filteredReports.filter((r) => r.status === "PENDING").length}{" "}
                  reports found
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Report ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Book</TableHead>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Report Date</TableHead>
                  <TableHead>Replacement Cost</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports
                  .filter((r) => r.status === "PENDING")
                  .map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">{report.id}</TableCell>
                      <TableCell>{getTypeBadge(report.reportType)}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{report.bookTitle}</div>
                          <div className="text-sm text-gray-600">
                            {report.author}
                          </div>
                          <div className="text-xs text-gray-500">
                            {report.bookId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {report.borrowerName}
                          </div>
                          <div className="text-sm text-gray-600">
                            {report.borrowerId}
                          </div>
                          <div className="text-xs text-gray-500">
                            {report.borrowerType}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{report.reportDate}</TableCell>
                      <TableCell>
                        ₱{report.replacementCost.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(report.status, report)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedReport(report)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>
                                  {selectedReport?.reportType} Book Report
                                </DialogTitle>
                                <DialogDescription>
                                  Report ID: {selectedReport?.id}
                                </DialogDescription>
                              </DialogHeader>

                              {selectedReport && (
                                <div className="space-y-4">
                                  <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg">
                                    <div>
                                      <h3 className="font-medium text-slate-900">
                                        {selectedReport.borrowerName}
                                      </h3>
                                      <p className="text-sm text-slate-600">
                                        {selectedReport.borrowerId}
                                      </p>
                                      <p className="text-xs text-slate-500">
                                        {selectedReport.borrowerType}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="p-3 bg-slate-50 rounded-lg">
                                    <h4 className="font-medium text-slate-900 mb-2">
                                      Book Details
                                    </h4>
                                    <p className="font-medium">
                                      {selectedReport.bookTitle}
                                    </p>
                                    <p className="text-sm text-slate-600">
                                      by {selectedReport.author}
                                    </p>
                                    <p className="text-sm text-slate-500">
                                      ISBN: {selectedReport.isbn}
                                    </p>
                                    <div className="mt-2">
                                      {getTypeBadge(selectedReport.reportType)}
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <label className="text-sm font-medium text-slate-700">
                                        Report Date
                                      </label>
                                      <p className="text-sm text-slate-600">
                                        {selectedReport.reportDate}
                                      </p>
                                    </div>
                                    <div>
                                      <label className="text-sm font-medium text-slate-700">
                                        Reported By
                                      </label>
                                      <p className="text-sm text-slate-600">
                                        {selectedReport.reportedBy}
                                      </p>
                                    </div>
                                    <div>
                                      <label className="text-sm font-medium text-slate-700">
                                        Replacement Cost
                                      </label>
                                      <p className="text-sm text-slate-600">
                                        ₱
                                        {selectedReport.replacementCost.toFixed(
                                          2
                                        )}
                                      </p>
                                    </div>
                                    <div>
                                      <label className="text-sm font-medium text-slate-700">
                                        Fine Amount
                                      </label>
                                      <p className="text-sm text-slate-600">
                                        ₱{selectedReport.fineAmount.toFixed(2)}
                                      </p>
                                    </div>
                                  </div>

                                  <div>
                                    <label className="text-sm font-medium text-slate-700">
                                      Description
                                    </label>
                                    <div className="text-sm mt-1 p-3 bg-slate-50 rounded">
                                      {selectedReport.description}
                                    </div>
                                  </div>

                                  {selectedReport.status.includes(
                                    "Resolved"
                                  ) && (
                                    <div>
                                      <Label className="text-sm font-medium">
                                        Resolution
                                      </Label>
                                      <div className="text-sm space-y-1 mt-1">
                                        <div>
                                          <strong>Resolution Type:</strong>{" "}
                                          {selectedReport.resolutionType}
                                        </div>
                                        <div>
                                          <strong>Resolution Date:</strong>{" "}
                                          {selectedReport.resolutionDate}
                                        </div>
                                        <div>
                                          <strong>Notes:</strong>{" "}
                                          {selectedReport.resolutionNotes}
                                        </div>
                                      </div>
                                    </div>
                                  )}

                                  {selectedReport.status ===
                                    "Pending Resolution" && (
                                    <div className="space-y-4">
                                      <div>
                                        <Label htmlFor="resolution">
                                          Resolution Type
                                        </Label>
                                        <Select
                                          value={resolution}
                                          onValueChange={setResolution}
                                        >
                                          <SelectTrigger>
                                            <SelectValue placeholder="Select resolution type" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="replacement">
                                              Book Replacement
                                            </SelectItem>
                                            <SelectItem value="fine-payment">
                                              Fine Payment
                                            </SelectItem>
                                            <SelectItem value="waived">
                                              Waive Fine
                                            </SelectItem>
                                            <SelectItem value="partial-payment">
                                              Partial Payment
                                            </SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </div>

                                      <div>
                                        <Label htmlFor="resolutionNotes">
                                          Resolution Notes
                                        </Label>
                                        <Textarea
                                          id="resolutionNotes"
                                          placeholder="Add notes about the resolution..."
                                          value={resolutionNotes}
                                          onChange={(e) =>
                                            setResolutionNotes(e.target.value)
                                          }
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              <DialogFooter>
                                {(selectedReport?.status === "PENDING" || (selectedReport?.status === "ON_PROCESS" && !selectedReport?.resolutionChoice)) &&
                                  !selectedReport?.resolutionChoice && (
                                    <Button
                                      onClick={() => {
                                        // Initialize fine amount when opening dialog
                                        if (selectedReport?.replacementCost) {
                                          setFineAmount(selectedReport.replacementCost.toString());
                                        }
                                        setResolutionChoice(""); // Reset resolution choice
                                        setResolutionNotes(""); // Reset notes
                                        setConfirmAction("resolution-choice");
                                        setShowConfirmDialog(true);
                                      }}
                                      className="bg-blue-600 hover:bg-blue-700"
                                    >
                                      <RefreshCw className="w-4 h-4 mr-2" />
                                      Set Resolution Choice
                                    </Button>
                                  )}
                                {/* "Set Payment" button removed - fine amount is now set when choosing PAY resolution */}
                                {selectedReport?.status === "PENDING" &&
                                  selectedReport?.resolutionChoice ===
                                    "REPLACE" && (
                                    <Button
                                      onClick={() => {
                                        setConfirmAction("replacement");
                                        setShowConfirmDialog(true);
                                      }}
                                      className="bg-green-600 hover:bg-green-700"
                                    >
                                      <BookOpen className="w-4 h-4 mr-2" />
                                      Record Replacement
                                    </Button>
                                  )}
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>

                          {(report.status === "PENDING" || (report.status === "ON_PROCESS" && !report.resolutionChoice)) &&
                            !report.resolutionChoice && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedReport(report);
                                  // Pre-fill fine amount with replacement cost
                                  const initialAmount = report.replacementCost?.toString() || "";
                                  setFineAmount(initialAmount);
                                  setResolutionChoice(""); // Reset resolution choice
                                  setResolutionNotes(""); // Reset notes
                                  setConfirmAction("resolution-choice");
                                  setShowConfirmDialog(true);
                                }}
                              >
                                <RefreshCw className="w-4 h-4 mr-2" />
                                Set Resolution
                              </Button>
                            )}
                          {/* "Set Payment" button removed - fine amount is now set when choosing PAY resolution */}
                          {report.status === "PENDING" &&
                            report.resolutionChoice === "REPLACE" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedReport(report);
                                  setConfirmAction("replacement");
                                  setShowConfirmDialog(true);
                                }}
                              >
                                <BookOpen className="w-4 h-4 mr-2" />
                                Record Replacement
                              </Button>
                            )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {filteredReports.filter((r) => r.status === "PENDING").length ===
              0 && (
              <div className="p-8 text-center">
                <AlertTriangle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No pending reports found
                </h3>
                <p className="text-gray-600">
                  No pending lost or damaged book reports match your criteria.
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* On Process Tab */}
        <TabsContent value="on-process" className="mt-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">On Process Reports</h3>
                <p className="text-sm text-gray-600">
                  {
                    filteredReports.filter((r) => isOnProcess(r))
                      .length
                  }{" "}
                  reports found
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Report ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Book</TableHead>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Report Date</TableHead>
                  <TableHead>Fine Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports
                  .filter((r) => isOnProcess(r))
                  .map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">{report.id}</TableCell>
                      <TableCell>{getTypeBadge(report.reportType)}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{report.bookTitle}</div>
                          <div className="text-sm text-gray-600">
                            {report.author}
                          </div>
                          <div className="text-xs text-gray-500">
                            {report.bookId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {report.borrowerName}
                          </div>
                          <div className="text-sm text-gray-600">
                            {report.borrowerId}
                          </div>
                          <div className="text-xs text-gray-500">
                            {report.borrowerType}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{report.reportDate}</TableCell>
                      <TableCell>
                        ₱{report.fineAmount?.toFixed(2) || "0.00"}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(report.status, report)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedReport(report)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>
                                  {selectedReport?.reportType} Book Report
                                </DialogTitle>
                                <DialogDescription>
                                  Report ID: {selectedReport?.id}
                                </DialogDescription>
                              </DialogHeader>

                              {selectedReport && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label className="text-sm font-medium">
                                        Book Information
                                      </Label>
                                      <div className="text-sm space-y-1 mt-1">
                                        <div>
                                          <strong>Title:</strong>{" "}
                                          {selectedReport.bookTitle}
                                        </div>
                                        <div>
                                          <strong>Author:</strong>{" "}
                                          {selectedReport.author}
                                        </div>
                                        <div>
                                          <strong>Book ID:</strong>{" "}
                                          {selectedReport.bookId}
                                        </div>
                                        <div>
                                          <strong>ISBN:</strong>{" "}
                                          {selectedReport.isbn}
                                        </div>
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium">
                                        Borrower Information
                                      </Label>
                                      <div className="text-sm space-y-1 mt-1">
                                        <div>
                                          <strong>Name:</strong>{" "}
                                          {selectedReport.borrowerName}
                                        </div>
                                        <div>
                                          <strong>ID:</strong>{" "}
                                          {selectedReport.borrowerId}
                                        </div>
                                        <div>
                                          <strong>Type:</strong>{" "}
                                          {selectedReport.borrowerType}
                                        </div>
                                        <div>
                                          <strong>Transaction:</strong>{" "}
                                          {selectedReport.transactionId}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <Label className="text-sm font-medium">
                                      Report Details
                                    </Label>
                                    <div className="text-sm space-y-1 mt-1">
                                      <div>
                                        <strong>Type:</strong>{" "}
                                        {getTypeBadge(
                                          selectedReport.reportType
                                        )}
                                      </div>
                                      <div>
                                        <strong>Report Date:</strong>{" "}
                                        {selectedReport.reportDate}
                                      </div>
                                      <div>
                                        <strong>Reported By:</strong>{" "}
                                        {selectedReport.reportedBy}
                                      </div>
                                      <div>
                                        <strong>Fine Amount:</strong> ₱
                                        {selectedReport.fineAmount?.toFixed(
                                          2
                                        ) || "0.00"}
                                      </div>
                                      <div>
                                        <strong>Status:</strong>{" "}
                                        {getStatusBadge(
                                          selectedReport.status,
                                          selectedReport
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <Label className="text-sm font-medium">
                                      Description
                                    </Label>
                                    <div className="text-sm mt-1 p-3 bg-gray-50 rounded">
                                      {selectedReport.description}
                                    </div>
                                  </div>

                                  {selectedReport.resolutionNotes && (
                                    <div>
                                      <Label className="text-sm font-medium">
                                        Resolution Notes
                                      </Label>
                                      <div className="text-sm mt-1 p-3 bg-gray-50 rounded">
                                        {selectedReport.resolutionNotes}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              <DialogFooter>
                                {selectedReport?.resolutionType === "FINE_PAID" && (
                                  <div className="text-sm text-gray-600 mb-2">
                                    <p>⚠️ This report is waiting for fine payment.</p>
                                    <p>Please process the payment in the Fine Management module.</p>
                                    <p>The report will be automatically marked as resolved once the fine is fully paid.</p>
                                  </div>
                                )}
                                {/* Only show "Mark as Resolved" for non-fine-payment cases or if fine is already paid */}
                                {selectedReport?.resolutionType !== "FINE_PAID" && (
                                  <Button
                                    onClick={() => {
                                      setConfirmAction("resolve");
                                      setShowConfirmDialog(true);
                                    }}
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Mark as Resolved
                                  </Button>
                                )}
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {filteredReports.filter((r) => isOnProcess(r)).length === 0 && (
              <div className="p-8 text-center">
                <Clock className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No on-process reports found
                </h3>
                <p className="text-gray-600">
                  No reports are currently being processed.
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Replacement Tab */}
        <TabsContent value="replacement" className="mt-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Replacement Reports</h3>
                <p className="text-sm text-gray-600">
                  {
                    filteredReports.filter(
                      (r) => isPendingReplacement(r) || isReplacementBrought(r)
                    ).length
                  }{" "}
                  reports found
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Report ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Book</TableHead>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Report Date</TableHead>
                  <TableHead>Replacement Status</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports
                  .filter(
                    (r) => isPendingReplacement(r) || isReplacementBrought(r)
                  )
                  .map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">{report.id}</TableCell>
                      <TableCell>{getTypeBadge(report.reportType)}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{report.bookTitle}</div>
                          <div className="text-sm text-gray-600">
                            {report.author}
                          </div>
                          <div className="text-xs text-gray-500">
                            {report.bookId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {report.borrowerName}
                          </div>
                          <div className="text-sm text-gray-600">
                            {report.borrowerId}
                          </div>
                          <div className="text-xs text-gray-500">
                            {report.borrowerType}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{report.reportDate}</TableCell>
                      <TableCell>
                        {report.replacementStatus === "PENDING_REPLACEMENT" && (
                          <Badge className="bg-yellow-500">
                            Waiting for Book
                          </Badge>
                        )}
                        {report.replacementStatus === "REPLACEMENT_BROUGHT" && (
                          <Badge className="bg-blue-500">Book Brought</Badge>
                        )}
                        {report.replacementStatus ===
                          "REPLACEMENT_VERIFIED" && (
                          <Badge className="bg-green-500">Verified</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(report.status, report)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedReport(report)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>
                                  {selectedReport?.reportType} Book Report -
                                  Replacement
                                </DialogTitle>
                                <DialogDescription>
                                  Report ID: {selectedReport?.id}
                                </DialogDescription>
                              </DialogHeader>

                              {selectedReport && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label className="text-sm font-medium">
                                        Book Information
                                      </Label>
                                      <div className="text-sm space-y-1 mt-1">
                                        <div>
                                          <strong>Title:</strong>{" "}
                                          {selectedReport.bookTitle}
                                        </div>
                                        <div>
                                          <strong>Author:</strong>{" "}
                                          {selectedReport.author}
                                        </div>
                                        <div>
                                          <strong>Book ID:</strong>{" "}
                                          {selectedReport.bookId}
                                        </div>
                                        <div>
                                          <strong>ISBN:</strong>{" "}
                                          {selectedReport.isbn}
                                        </div>
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium">
                                        Borrower Information
                                      </Label>
                                      <div className="text-sm space-y-1 mt-1">
                                        <div>
                                          <strong>Name:</strong>{" "}
                                          {selectedReport.borrowerName}
                                        </div>
                                        <div>
                                          <strong>ID:</strong>{" "}
                                          {selectedReport.borrowerId}
                                        </div>
                                        <div>
                                          <strong>Type:</strong>{" "}
                                          {selectedReport.borrowerType}
                                        </div>
                                        <div>
                                          <strong>Transaction:</strong>{" "}
                                          {selectedReport.transactionId}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <Label className="text-sm font-medium">
                                      Replacement Details
                                    </Label>
                                    <div className="text-sm space-y-1 mt-1">
                                      <div>
                                        <strong>Resolution Choice:</strong>{" "}
                                        {selectedReport.resolutionChoice}
                                      </div>
                                      <div>
                                        <strong>Replacement Status:</strong>{" "}
                                        {selectedReport.replacementStatus}
                                      </div>
                                      <div>
                                        <strong>Replacement Cost:</strong> ₱
                                        {selectedReport.replacementCost.toFixed(
                                          2
                                        )}
                                      </div>
                                      {selectedReport.replacementBookCopyId && (
                                        <div>
                                          <strong>Replacement Copy ID:</strong>{" "}
                                          {selectedReport.replacementBookCopyId}
                                        </div>
                                      )}
                                      {selectedReport.replacementVerifiedDate && (
                                        <div>
                                          <strong>Verified Date:</strong>{" "}
                                          {
                                            selectedReport.replacementVerifiedDate
                                          }
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div>
                                    <Label className="text-sm font-medium">
                                      Description
                                    </Label>
                                    <div className="text-sm mt-1 p-3 bg-gray-50 rounded">
                                      {selectedReport.description}
                                    </div>
                                  </div>

                                  {selectedReport.resolutionNotes && (
                                    <div>
                                      <Label className="text-sm font-medium">
                                        Resolution Notes
                                      </Label>
                                      <div className="text-sm mt-1 p-3 bg-gray-50 rounded">
                                        {selectedReport.resolutionNotes}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              <DialogFooter>
                                {selectedReport?.replacementStatus ===
                                  "PENDING_REPLACEMENT" && (
                                  <Button
                                    onClick={() => {
                                      setConfirmAction("replacement");
                                      setShowConfirmDialog(true);
                                    }}
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    <BookOpen className="w-4 h-4 mr-2" />
                                    Record Replacement
                                  </Button>
                                )}
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>

                          {report.replacementStatus ===
                            "PENDING_REPLACEMENT" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedReport(report);
                                setConfirmAction("replacement");
                                setShowConfirmDialog(true);
                              }}
                            >
                              <BookOpen className="w-4 h-4 mr-2" />
                              Record Replacement
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {filteredReports.filter(
              (r) => isPendingReplacement(r) || isReplacementBrought(r)
            ).length === 0 && (
              <div className="p-8 text-center">
                <BookOpen className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No replacement reports found
                </h3>
                <p className="text-gray-600">
                  No reports are currently waiting for book replacement.
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Resolved Reports Tab */}
        <TabsContent value="resolved" className="mt-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Resolved Reports</h3>
                <p className="text-sm text-gray-600">
                  {filteredReports.filter((r) => isResolvedFinal(r)).length}{" "}
                  reports found
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Report ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Book</TableHead>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Report Date</TableHead>
                  <TableHead>Resolution Date</TableHead>
                  <TableHead>Resolution Type</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports
                  .filter((r) => isResolvedFinal(r))
                  .map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">{report.id}</TableCell>
                      <TableCell>{getTypeBadge(report.reportType)}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{report.bookTitle}</div>
                          <div className="text-sm text-gray-600">
                            {report.author}
                          </div>
                          <div className="text-xs text-gray-500">
                            {report.bookId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {report.borrowerName}
                          </div>
                          <div className="text-sm text-gray-600">
                            {report.borrowerId}
                          </div>
                          <div className="text-xs text-gray-500">
                            {report.borrowerType}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{report.reportDate}</TableCell>
                      <TableCell>{report.resolutionDate}</TableCell>
                      <TableCell>{report.resolutionType}</TableCell>
                      <TableCell>
                        {getStatusBadge(report.status, report)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {filteredReports.filter((r) => isResolvedFinal(r)).length === 0 && (
              <div className="p-8 text-center">
                <FileCheck className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No resolved reports found
                </h3>
                <p className="text-gray-600">
                  No reports have been resolved yet.
                </p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Set Payment for Lost/Damaged Book</DialogTitle>
            <DialogDescription>{selectedReport?.bookTitle}</DialogDescription>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Book Title</label>
                  <div className="text-sm">{selectedReport.bookTitle}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">Borrower</label>
                  <div className="text-sm">{selectedReport.borrowerName}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Report Type</label>
                  <div className="text-sm">{selectedReport.reportType}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Replacement Cost
                  </label>
                  <div className="text-sm">
                    ₱{selectedReport.replacementCost.toFixed(2)}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Fine Amount *</label>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={fineAmount}
                  onChange={(e) => setFineAmount(e.target.value)}
                  placeholder="Enter fine amount"
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Notes</label>
                <Textarea
                  className="w-full p-2 border border-gray-300 rounded-md text-sm mt-1"
                  placeholder="Add notes about the payment..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowPaymentDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleProcessPayment}>
              <CreditCard className="w-4 h-4 mr-2" />
              Process Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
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

      {/* Resolution Choice Dialog */}
      <Dialog
        open={showResolutionChoiceDialog}
        onOpenChange={(open) => {
          setShowResolutionChoiceDialog(open);
          // Initialize fine amount when dialog opens
          if (open && selectedReport && !fineAmount) {
            setFineAmount(selectedReport.replacementCost?.toString() || "");
          }
          // Reset when closing
          if (!open) {
            setResolutionChoice("");
            setResolutionNotes("");
            // Don't clear fineAmount here - it might be needed if dialog is reopened
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Set Resolution Choice</DialogTitle>
            <DialogDescription>
              Choose how the borrower will resolve this lost/damaged book report
            </DialogDescription>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Book Title</label>
                  <div className="text-sm">{selectedReport.bookTitle}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">Borrower</label>
                  <div className="text-sm">{selectedReport.borrowerName}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Report Type</label>
                  <div className="text-sm">{selectedReport.reportType}</div>
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Replacement Cost
                  </label>
                  <div className="text-sm">
                    ₱{selectedReport.replacementCost.toFixed(2)}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">
                  Resolution Choice *
                </label>
                <Select
                  value={resolutionChoice}
                  onValueChange={setResolutionChoice}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select resolution method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PAY">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4" />
                        <div>
                          <div className="font-medium">Pay Fine</div>
                          <div className="text-xs text-gray-500">
                            Pay fine for lost/damaged book
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="REPLACE">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        <div>
                          <div className="font-medium">Replace Book</div>
                          <div className="text-xs text-gray-500">
                            Bring identical book for verification
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {resolutionChoice === "PAY" && (
                <div>
                  <label className="text-sm font-medium">
                    Fine Amount * <span className="text-xs text-gray-500">(Suggested: ₱{selectedReport.replacementCost.toFixed(2)})</span>
                  </label>
                  <Input
                    type="number"
                    min="0.01"
                    step="0.01"
                    className="w-full p-2 border border-gray-300 rounded-md text-sm mt-1"
                    placeholder={`Enter fine amount (e.g., ${selectedReport.replacementCost?.toFixed(2) || "0.00"})`}
                    value={fineAmount}
                    onChange={(e) => {
                      // Allow clearing the input - don't force a value
                      setFineAmount(e.target.value);
                    }}
                    onBlur={(e) => {
                      // Only set default if empty when user leaves the field
                      if (!e.target.value && selectedReport.replacementCost) {
                        setFineAmount(selectedReport.replacementCost.toString());
                      }
                    }}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    This fine will be created in the Fine Management module for payment processing.
                  </p>
                </div>
              )}

              <div>
                <label className="text-sm font-medium">Notes</label>
                <Textarea
                  className="w-full p-2 border border-gray-300 rounded-md text-sm mt-1"
                  placeholder="Add notes about the resolution choice..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowResolutionChoiceDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSetResolutionChoice}
              disabled={
                !resolutionChoice || 
                settingResolution || 
                (resolutionChoice === "PAY" && (
                  !fineAmount || 
                  parseFloat(fineAmount) <= 0 ||
                  isNaN(parseFloat(fineAmount))
                ))
              }
            >
              {settingResolution ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Setting...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Set Resolution Choice
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Replacement Verification Dialog */}
      <Dialog
        open={showReplacementDialog}
        onOpenChange={setShowReplacementDialog}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record Replacement Book</DialogTitle>
            <DialogDescription>
              Verify and record the replacement book brought by the borrower
            </DialogDescription>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Original Book</label>
                  <div className="text-sm space-y-1 mt-1">
                    <div>
                      <strong>Title:</strong> {selectedReport.bookTitle}
                    </div>
                    <div>
                      <strong>Author:</strong> {selectedReport.author}
                    </div>
                    <div>
                      <strong>ISBN:</strong> {selectedReport.isbn}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium">Borrower</label>
                  <div className="text-sm space-y-1 mt-1">
                    <div>
                      <strong>Name:</strong> {selectedReport.borrowerName}
                    </div>
                    <div>
                      <strong>ID:</strong> {selectedReport.borrowerId}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="text-lg font-semibold mb-4">
                  Replacement Book Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">ISBN *</label>
                    <Input
                      value={replacementBookDetails.isbn}
                      onChange={(e) =>
                        setReplacementBookDetails((prev) => ({
                          ...prev,
                          isbn: e.target.value,
                        }))
                      }
                      placeholder="Enter ISBN"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Title *</label>
                    <Input
                      value={replacementBookDetails.title}
                      onChange={(e) =>
                        setReplacementBookDetails((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                      placeholder="Enter book title"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Author *</label>
                    <Input
                      value={replacementBookDetails.author}
                      onChange={(e) =>
                        setReplacementBookDetails((prev) => ({
                          ...prev,
                          author: e.target.value,
                        }))
                      }
                      placeholder="Enter author name"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Publisher</label>
                    <Input
                      value={replacementBookDetails.publisher}
                      onChange={(e) =>
                        setReplacementBookDetails((prev) => ({
                          ...prev,
                          publisher: e.target.value,
                        }))
                      }
                      placeholder="Enter publisher"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Year</label>
                    <Input
                      value={replacementBookDetails.year}
                      onChange={(e) =>
                        setReplacementBookDetails((prev) => ({
                          ...prev,
                          year: e.target.value,
                        }))
                      }
                      placeholder="Enter publication year"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Edition</label>
                    <Input
                      value={replacementBookDetails.edition}
                      onChange={(e) =>
                        setReplacementBookDetails((prev) => ({
                          ...prev,
                          edition: e.target.value,
                        }))
                      }
                      placeholder="Enter edition"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Condition *</label>
                    <Select
                      value={replacementBookDetails.condition}
                      onValueChange={(value) =>
                        setReplacementBookDetails((prev) => ({
                          ...prev,
                          condition: value,
                        }))
                      }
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
                  <div>
                    <label className="text-sm font-medium">Copy Number *</label>
                    <Input
                      type="number"
                      value={replacementBookDetails.copyNumber}
                      onChange={(e) =>
                        setReplacementBookDetails((prev) => ({
                          ...prev,
                          copyNumber: e.target.value,
                        }))
                      }
                      placeholder="Enter copy number"
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">
                  Verification Notes
                </label>
                <Textarea
                  className="w-full p-2 border border-gray-300 rounded-md text-sm mt-1"
                  placeholder="Add notes about the verification process..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowReplacementDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRecordReplacement}
              className="bg-green-600 hover:bg-green-700"
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Record Replacement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
