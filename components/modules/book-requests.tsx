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
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Eye,
  Send,
  FileText,
  Printer,
  ShoppingCart,
  CheckSquare,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import jsPDF from "jspdf";

export function BookRequests() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    "approve" | "reject" | null
  >(null);
  const [activeTab, setActiveTab] = useState("review");

  // Approved requests cart state
  const [approvedRequests, setApprovedRequests] = useState<any[]>([]);
  const [selectedApprovedRequests, setSelectedApprovedRequests] = useState<
    string[]
  >([]);
  const [approvedRequestsLoading, setApprovedRequestsLoading] = useState(false);

  // Fetch book requests from API
  const fetchRequests = async () => {
    try {
      setLoading(true);
      console.log("Fetching requests from API...");
      const response = await fetch("/api/book-requests");
      if (response.ok) {
        const data = await response.json();
        console.log("Received requests data:", data);
        setRequests(data);
        console.log("Requests state updated, length:", data.length);
      } else {
        console.error("Failed to fetch book requests");
      }
    } catch (error) {
      console.error("Error fetching book requests:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    fetchApprovedRequests(); // Also fetch approved requests on component load
  }, []);

  // Real-time sync: auto-refresh when teacher book requests are created on mobile
  useModuleRealtimeSync("teacher-requests", () => {
    console.log(
      "🔄 Teacher Requests: Received real-time update, refreshing data..."
    );
    fetchRequests();
  });

  // Fetch approved requests for cart
  const fetchApprovedRequests = async () => {
    try {
      console.log("Fetching approved requests...");
      setApprovedRequestsLoading(true);
      const response = await fetch("/api/book-requests/cart");
      console.log("Approved requests API response status:", response.status);

      if (response.ok) {
        const data = await response.json();
        console.log("Approved requests data:", data);
        setApprovedRequests(data);
      } else {
        console.error("Failed to fetch approved requests");
      }
    } catch (error) {
      console.error("Error fetching approved requests:", error);
    } finally {
      setApprovedRequestsLoading(false);
    }
  };

  const filteredRequests = requests.filter((request) => {
    const matchesSearch =
      searchTerm === "" ||
      request.requesterName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.bookTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.requesterDepartment
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      request.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      request.status.toLowerCase().includes(statusFilter.toLowerCase());

    return matchesSearch && matchesStatus;
  });

  // Filter for pending requests only (for review tab)
  const pendingRequests = requests.filter((request) => {
    const matchesSearch =
      searchTerm === "" ||
      request.requesterName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.bookTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.requesterDepartment
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      request.id.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch && request.status === "PENDING";
  });

  // Debug logging
  console.log("Current requests state:", requests.length, "requests");
  console.log("Pending requests:", pendingRequests.length, "requests");
  console.log("Approved requests:", approvedRequests.length, "requests");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="secondary">Pending Review</Badge>;
      case "APPROVED":
        return <Badge className="bg-blue-500">Approved by Librarian</Badge>;
      case "REJECTED":
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "High":
        return <Badge variant="destructive">High</Badge>;
      case "Medium":
        return <Badge className="bg-orange-500">Medium</Badge>;
      case "Low":
        return <Badge variant="secondary">Low</Badge>;
      default:
        return <Badge variant="outline">{priority}</Badge>;
    }
  };

  const handleApprove = async () => {
    console.log("handleApprove called with selectedRequest:", selectedRequest);
    console.log("reviewNotes:", reviewNotes);

    if (!reviewNotes.trim()) {
      toast({
        title: "Missing Information",
        description: "Please add review notes before approving the request.",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log("Making API call to approve request:", selectedRequest.id);
      const requestBody = {
        status: "APPROVED",
        reviewedBy: "current_librarian", // This should come from auth context
        notes: reviewNotes,
        adminStatus: "FORWARDED_TO_ADMIN",
      };
      console.log("Request body:", requestBody);

      const response = await fetch(`/api/book-requests/${selectedRequest.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      console.log("API response status:", response.status);
      console.log(
        "API response headers:",
        Object.fromEntries(response.headers.entries())
      );

      if (response.ok) {
        const result = await response.json();
        console.log("API response data:", result);

        toast({
          title: "Request Approved Successfully",
          description: `Book request has been approved and added to the approved requests cart.`,
        });
        setSelectedRequest(null);
        setReviewNotes("");

        // Force refresh with delay to ensure data is updated
        setTimeout(async () => {
          try {
            console.log("Starting data refresh...");
            setLoading(true); // Force re-render
            await fetchRequests();
            console.log("fetchRequests completed, current requests:", requests);
          } catch (error) {
            console.error("Error in fetchRequests:", error);
          } finally {
            setLoading(false);
          }

          try {
            setApprovedRequestsLoading(true); // Force re-render
            await fetchApprovedRequests();
            console.log(
              "fetchApprovedRequests completed, current approved:",
              approvedRequests
            );
          } catch (error) {
            console.error("Error in fetchApprovedRequests:", error);
          } finally {
            setApprovedRequestsLoading(false);
          }

          console.log("Switching to approved tab...");
          setActiveTab("approved"); // Switch to approved tab
        }, 1000);
      } else {
        const errorData = await response.json();
        console.error("API error response:", errorData);
        throw new Error(errorData.error || "Failed to approve request");
      }
    } catch (error) {
      console.error("Error approving request:", error);
      toast({
        title: "Error",
        description: "Failed to approve request. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleReject = async () => {
    if (!reviewNotes.trim()) {
      toast({
        title: "Missing Information",
        description: "Please add review notes explaining the rejection reason.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/book-requests/${selectedRequest.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "REJECTED",
          reviewedBy: "current_librarian", // This should come from auth context
          notes: reviewNotes,
          adminStatus: "REJECTED",
        }),
      });

      if (response.ok) {
        toast({
          title: "Request Rejected",
          description: `Book request has been rejected. The teacher will be notified with your feedback.`,
        });
        setSelectedRequest(null);
        setReviewNotes("");
        fetchRequests(); // Refresh the list
      } else {
        throw new Error("Failed to reject request");
      }
    } catch (error) {
      console.error("Error rejecting request:", error);
      toast({
        title: "Error",
        description: "Failed to reject request. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handlePrintRequest = async (requestId: string) => {
    try {
      const response = await fetch(`/api/book-requests/${requestId}/print`);
      if (response.ok) {
        const printData = await response.json();

        // Create a new window for printing
        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
              <title>Book Request Form</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .header { text-align: center; margin-bottom: 30px; }
                .section { margin-bottom: 20px; }
                .field { margin-bottom: 10px; }
                .label { font-weight: bold; }
                .value { margin-left: 10px; }
                .footer { margin-top: 50px; text-align: center; }
                @media print { body { margin: 0; } }
              </style>
            </head>
            <body>
              <div class="header">
                <h1>BOOK REQUEST FORM</h1>
                <p>School Library Management System</p>
              </div>
              
              <div class="section">
                <div class="field">
                  <span class="label">Request ID:</span>
                  <span class="value">${printData.requestId}</span>
                </div>
                <div class="field">
                  <span class="label">Date Requested:</span>
                  <span class="value">${new Date(
                    printData.dateRequested
                  ).toLocaleDateString()}</span>
                </div>
                <div class="field">
                  <span class="label">Date Reviewed:</span>
                  <span class="value">${new Date(
                    printData.dateReviewed
                  ).toLocaleDateString()}</span>
                </div>
                <div class="field">
                  <span class="label">Reviewed By:</span>
                  <span class="value">${printData.reviewedBy}</span>
                </div>
              </div>
              
              <div class="section">
                <h3>Requester Information</h3>
                <div class="field">
                  <span class="label">Name:</span>
                  <span class="value">${printData.requester.name}</span>
                </div>
                <div class="field">
                  <span class="label">Email:</span>
                  <span class="value">${printData.requester.email}</span>
                </div>
                <div class="field">
                  <span class="label">Role:</span>
                  <span class="value">${printData.requester.role}</span>
                </div>
                <div class="field">
                  <span class="label">Department:</span>
                  <span class="value">${printData.requester.department}</span>
                </div>
              </div>
              
              <div class="section">
                <h3>Book Information</h3>
                <div class="field">
                  <span class="label">Title:</span>
                  <span class="value">${printData.book.title}</span>
                </div>
                <div class="field">
                  <span class="label">Author:</span>
                  <span class="value">${printData.book.author}</span>
                </div>
                <div class="field">
                  <span class="label">ISBN:</span>
                  <span class="value">${printData.book.isbn || "N/A"}</span>
                </div>
                <div class="field">
                  <span class="label">Publisher:</span>
                  <span class="value">${printData.book.publisher}</span>
                </div>
                <div class="field">
                  <span class="label">Edition:</span>
                  <span class="value">${printData.book.edition || "N/A"}</span>
                </div>
                <div class="field">
                  <span class="label">Estimated Price:</span>
                  <span class="value">₱${printData.book.estimatedPrice.toFixed(
                    2
                  )}</span>
                </div>
              </div>
              
              <div class="section">
                <h3>Request Details</h3>
                <div class="field">
                  <span class="label">Priority:</span>
                  <span class="value">${printData.priority}</span>
                </div>
                <div class="field">
                  <span class="label">Justification:</span>
                  <span class="value">${printData.justification}</span>
                </div>
                <div class="field">
                  <span class="label">Librarian Notes:</span>
                  <span class="value">${printData.notes || "N/A"}</span>
                </div>
              </div>
              
              <div class="footer">
                <p><strong>Status: APPROVED</strong></p>
                <p>This request has been approved by the librarian and forwarded to the school administration for final approval and procurement.</p>
                <br><br>
                <p>_________________________</p>
                <p>Librarian Signature</p>
                <br><br>
                <p>_________________________</p>
                <p>School Head Signature</p>
              </div>
            </body>
            </html>
          `);
          printWindow.document.close();
          printWindow.print();
        }
      } else {
        throw new Error("Failed to generate print data");
      }
    } catch (error) {
      console.error("Error printing request:", error);
      toast({
        title: "Error",
        description: "Failed to generate print form. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleConfirmAction = () => {
    console.log("Confirm action called:", confirmAction);
    if (confirmAction === "approve") {
      console.log("Calling handleApprove...");
      handleApprove();
    } else if (confirmAction === "reject") {
      console.log("Calling handleReject...");
      handleReject();
    }
    setShowConfirmDialog(false);
    setConfirmAction(null);
  };

  // Approved requests cart functions
  const handleSelectAllApproved = (checked: boolean) => {
    if (checked) {
      setSelectedApprovedRequests(approvedRequests.map((req) => req.id));
    } else {
      setSelectedApprovedRequests([]);
    }
  };

  const handleSelectApprovedRequest = (requestId: string, checked: boolean) => {
    if (checked) {
      setSelectedApprovedRequests((prev) => [...prev, requestId]);
    } else {
      setSelectedApprovedRequests((prev) =>
        prev.filter((id) => id !== requestId)
      );
    }
  };

  const handlePrintSelectedApproved = async () => {
    if (selectedApprovedRequests.length === 0) {
      toast({
        title: "No Requests Selected",
        description: "Please select at least one request to print",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch("/api/book-requests/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requestIds: selectedApprovedRequests,
        }),
      });

      if (response.ok) {
        const requests = await response.json();
        generatePrintDocument(requests);
      } else {
        throw new Error("Failed to get requests for printing");
      }
    } catch (error) {
      console.error("Error printing requests:", error);
      toast({
        title: "Error",
        description: "Failed to generate print document",
        variant: "destructive",
      });
    }
  };

  const generatePrintDocument = (requests: any[]) => {
    // Import jsPDF dynamically
    import("jspdf")
      .then(({ default: jsPDF }) => {
        const doc = new jsPDF();

        // Set font to Times New Roman
        doc.setFont("helvetica");

        // Header - More compact
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("SCHOOL LIBRARY MANAGEMENT SYSTEM", 105, 15, {
          align: "center",
        });

        doc.setFontSize(18);
        doc.text("APPROVED BOOK REQUESTS", 105, 28, { align: "center" });

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Official Document", 105, 38, { align: "center" });

        doc.setFontSize(9);
        doc.text(
          `Generated on: ${new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })} at ${new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          })}`,
          105,
          48,
          { align: "center" }
        );

        // Line separator
        doc.line(20, 55, 190, 55);

        // Document Summary - Much more compact
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.text("Document Summary", 20, 65);

        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.text(`Total Requests: ${requests.length}`, 20, 72);
        doc.text(
          `Total Value: ₱${requests
            .reduce((sum, req) => sum + req.estimatedPrice, 0)
            .toFixed(2)}`,
          20,
          79
        );
        doc.text(
          `Departments: ${[
            ...new Set(requests.map((req) => req.requesterDepartment)),
          ].join(", ")}`,
          20,
          86
        );
        doc.text("Status: APPROVED", 20, 93);

        // Add border around summary - much smaller
        doc.rect(15, 60, 180, 40);

        let yPosition = 110;

        // Process each request
        requests.forEach((request, index) => {
          // Check if we need a new page - better page break handling
          if (yPosition > 240) {
            doc.addPage();
            yPosition = 20;
          }

          // Request header
          doc.setFillColor(0, 0, 0);
          doc.rect(15, yPosition - 5, 180, 8, "F");
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(10);
          doc.setFont("helvetica", "bold");
          doc.text(`REQUEST #${index + 1} - ${request.id}`, 20, yPosition);
          doc.setTextColor(0, 0, 0);

          yPosition += 10; // Reduced spacing after header

          // Book Information (Left Column) - Start immediately after header
          doc.setFontSize(10);
          doc.setFont("helvetica", "bold");
          doc.text("Book Information:", 20, yPosition);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9); // Increased font size

          yPosition += 5; // Reduced spacing
          doc.text(`Title: ${request.bookTitle}`, 20, yPosition);
          yPosition += 4; // Slightly increased spacing
          doc.text(`Author: ${request.author}`, 20, yPosition);
          yPosition += 4;
          doc.text(`ISBN: ${request.isbn || "N/A"}`, 20, yPosition);
          yPosition += 4;
          doc.text(`Publisher: ${request.publisher}`, 20, yPosition);
          yPosition += 4;
          doc.text(`Edition: ${request.edition || "N/A"}`, 20, yPosition);
          yPosition += 4;
          doc.text(
            `Price: ₱${request.estimatedPrice.toFixed(2)}`,
            20,
            yPosition
          );
          yPosition += 4;
          doc.text(`Priority: ${request.priority}`, 20, yPosition);
          yPosition += 4;
          doc.text(
            `Date Requested: ${new Date(
              request.dateRequested
            ).toLocaleDateString()}`,
            20,
            yPosition
          );

          // Requester Information (Right Column) - Start at same level as book info
          const rightColumnX = 110;
          const requesterStartY = yPosition - 24; // Adjusted to match book info start

          doc.setFontSize(10);
          doc.setFont("helvetica", "bold");
          doc.text("Requester Information:", rightColumnX, requesterStartY);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);

          let requesterY = requesterStartY + 5;
          doc.setFont("helvetica", "bold");
          doc.text(request.requesterName, rightColumnX, requesterY);
          doc.setFont("helvetica", "normal");
          requesterY += 3;
          doc.text(
            `Department: ${request.requesterDepartment}`,
            rightColumnX,
            requesterY
          );
          requesterY += 3;
          doc.text(`Role: ${request.requesterRole}`, rightColumnX, requesterY);
          requesterY += 3;
          doc.text(
            `Email: ${request.requesterEmail}`,
            rightColumnX,
            requesterY
          );

          yPosition += 8; // Reduced spacing before justification

          // Justification
          doc.setFontSize(10);
          doc.setFont("helvetica", "bold");
          doc.text("Justification:", 20, yPosition);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9); // Increased font size

          yPosition += 5;
          const justificationLines = doc.splitTextToSize(
            request.justification,
            170
          );

          // Check if justification fits on current page
          if (yPosition + justificationLines.length * 3 > 270) {
            doc.addPage();
            yPosition = 20;
          }

          doc.text(justificationLines, 20, yPosition);
          yPosition += justificationLines.length * 3;

          // Librarian Notes (if exists)
          if (request.notes) {
            yPosition += 8; // Increased spacing between justification and notes

            // Check if notes fit on current page
            const notesLines = doc.splitTextToSize(request.notes, 170);
            if (yPosition + notesLines.length * 3 + 10 > 270) {
              doc.addPage();
              yPosition = 20;
            }

            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.text("Librarian Notes:", 20, yPosition);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9); // Increased font size

            yPosition += 5;
            doc.text(notesLines, 20, yPosition);
            yPosition += notesLines.length * 3;
          }

          yPosition += 6; // Reduced spacing between requests

          // Add border around request - only if it fits on one page
          const requestHeight = yPosition - (yPosition - 10) + 6;
          if (requestHeight < 250) {
            // Only add border if request is reasonably sized
            doc.rect(15, yPosition - requestHeight - 5, 180, requestHeight);
          }
        });

        // Footer with signatures - check if we need a new page
        if (yPosition > 200) {
          doc.addPage();
          yPosition = 20;
        }

        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text("Document Summary:", 20, yPosition);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(
          `${
            requests.length
          } approved book requests with total estimated value of ₱${requests
            .reduce((sum, req) => sum + req.estimatedPrice, 0)
            .toFixed(2)}`,
          20,
          yPosition + 6
        );

        yPosition += 25;

        // Signature lines
        doc.line(30, yPosition, 80, yPosition);
        doc.line(120, yPosition, 170, yPosition);

        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("Librarian Signature", 35, yPosition + 8);
        doc.text("School Head Signature", 125, yPosition + 8);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.text(
          `Date: ${new Date().toLocaleDateString()}`,
          35,
          yPosition + 16
        );
        doc.text(
          `Date: ${new Date().toLocaleDateString()}`,
          125,
          yPosition + 16
        );

        // Page number
        doc.setFontSize(7);
        doc.text("Page 1 of 1 | School Library Management System", 105, 280, {
          align: "center",
        });

        // Generate PDF blob and open in new tab
        const pdfBlob = doc.output("blob");
        const pdfUrl = URL.createObjectURL(pdfBlob);

        // Open PDF in new tab
        const newWindow = window.open(pdfUrl, "_blank");

        // Clean up the URL object after a delay
        setTimeout(() => {
          URL.revokeObjectURL(pdfUrl);
        }, 1000);
      })
      .catch((error) => {
        console.error("Error generating PDF:", error);
        // Fallback to HTML if jsPDF fails
        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
              <title>Approved Book Requests - School Library</title>
              <style>
                @page { size: A4; margin: 0.75in; }
                body { 
                  font-family: 'Times New Roman', serif; 
                  margin: 0; padding: 0; line-height: 1.5; color: #000; 
                  background-color: white; font-size: 12px; 
                }
                .header { text-align: center; margin-bottom: 25px; border-bottom: 2px solid #000; padding-bottom: 15px; }
                .school-name { font-size: 18px; font-weight: bold; margin-bottom: 8px; }
                .document-title { font-size: 22px; font-weight: bold; text-transform: uppercase; margin: 10px 0; letter-spacing: 1px; }
                .subtitle { font-size: 14px; margin-bottom: 8px; }
                .date-info { font-size: 12px; margin-top: 10px; }
                .summary { margin-bottom: 25px; padding: 15px; border: 1px solid #000; background-color: #f9f9f9; }
                .summary h3 { margin: 0 0 10px 0; font-size: 14px; text-decoration: underline; }
                .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
                .summary-item { font-weight: bold; font-size: 11px; }
                .request-item { margin-bottom: 20px; border: 1px solid #000; page-break-inside: avoid; }
                .request-header { background-color: #000; color: white; padding: 8px 12px; font-weight: bold; font-size: 12px; }
                .request-content { padding: 15px; }
                .request-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 12px; }
                .book-info h4, .requester-info h4 { margin: 0 0 8px 0; font-size: 13px; text-decoration: underline; }
                .book-details, .requester-details { font-size: 11px; }
                .book-detail, .requester-detail { margin-bottom: 4px; }
                .book-detail strong, .requester-detail strong { font-weight: bold; }
                .requester-name { font-weight: bold; font-size: 12px; margin-bottom: 4px; }
                .justification { margin-top: 12px; padding: 10px; background-color: #f9f9f9; border-left: 3px solid #000; font-size: 12px; }
                .justification h4 { margin: 0 0 8px 0; font-size: 13px; text-decoration: underline; }
                .librarian-notes { margin-top: 15px; padding: 10px; background-color: #f0f8f0; border-left: 3px solid #28a745; font-size: 12px; }
                .librarian-notes h4 { margin: 0 0 8px 0; font-size: 13px; text-decoration: underline; color: #28a745; }
                .footer { margin-top: 30px; text-align: center; border-top: 1px solid #000; padding-top: 20px; }
                .signature-section { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 20px; }
                .signature-box { text-align: center; }
                .signature-line { border-bottom: 1px solid #000; width: 150px; height: 20px; margin: 0 auto 8px auto; }
                .signature-title { font-weight: bold; font-size: 11px; }
                .signature-date { font-size: 10px; margin-top: 4px; }
                .document-summary { margin-top: 20px; font-size: 11px; font-weight: bold; }
                .page-number { text-align: center; margin-top: 15px; font-size: 10px; }
                @media print { body { margin: 0; } .request-item { page-break-inside: avoid; } .header { page-break-after: avoid; } .summary { page-break-after: avoid; } }
              </style>
            </head>
            <body>
              <div class="header">
                <div class="school-name">SCHOOL LIBRARY MANAGEMENT SYSTEM</div>
                <div class="document-title">Approved Book Requests</div>
                <div class="subtitle">Official Document</div>
                <div class="date-info">
                  Generated on: ${new Date().toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })} at ${new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          })}
                </div>
              </div>

              <div class="summary">
                <h3>Document Summary</h3>
                <div class="summary-grid">
                  <div class="summary-item">Total Requests: ${
                    requests.length
                  }</div>
                  <div class="summary-item">Total Value: ₱${requests
                    .reduce((sum, req) => sum + req.estimatedPrice, 0)
                    .toFixed(2)}</div>
                  <div class="summary-item">Departments: ${[
                    ...new Set(requests.map((req) => req.requesterDepartment)),
                  ].join(", ")}</div>
                  <div class="summary-item">Status: APPROVED</div>
                </div>
              </div>

              ${requests
                .map(
                  (request, index) => `
                <div class="request-item">
                  <div class="request-header">
                    REQUEST #${index + 1} - ${request.id}
                  </div>
                  <div class="request-content">
                    <div class="request-grid">
                      <div class="book-info">
                        <h4>Book Information</h4>
                        <div class="book-details">
                          <div class="book-detail"><strong>Title:</strong> ${
                            request.bookTitle
                          }</div>
                          <div class="book-detail"><strong>Author:</strong> ${
                            request.author
                          }</div>
                          <div class="book-detail"><strong>ISBN:</strong> ${
                            request.isbn || "N/A"
                          }</div>
                          <div class="book-detail"><strong>Publisher:</strong> ${
                            request.publisher
                          }</div>
                          <div class="book-detail"><strong>Edition:</strong> ${
                            request.edition || "N/A"
                          }</div>
                          <div class="book-detail"><strong>Price:</strong> ₱${request.estimatedPrice.toFixed(
                            2
                          )}</div>
                          <div class="book-detail"><strong>Priority:</strong> ${
                            request.priority
                          }</div>
                          <div class="book-detail"><strong>Date Requested:</strong> ${new Date(
                            request.dateRequested
                          ).toLocaleDateString()}</div>
                        </div>
                      </div>
                      <div class="requester-info">
                        <h4>Requester Information</h4>
                        <div class="requester-details">
                          <div class="requester-name">${
                            request.requesterName
                          }</div>
                          <div class="requester-detail"><strong>Department:</strong> ${
                            request.requesterDepartment
                          }</div>
                          <div class="requester-detail"><strong>Role:</strong> ${
                            request.requesterRole
                          }</div>
                          <div class="requester-detail"><strong>Email:</strong> ${
                            request.requesterEmail
                          }</div>
                        </div>
                      </div>
                    </div>
                    
                    <div class="justification">
                      <h4>Justification</h4>
                      <div>${request.justification}</div>
                    </div>
                    
                    ${
                      request.notes
                        ? `
                    <div class="librarian-notes">
                      <h4>Librarian Notes</h4>
                      <div>${request.notes}</div>
                    </div>
                    `
                        : ""
                    }
                  </div>
                </div>
              `
                )
                .join("")}

              <div class="footer">
                <div class="signature-section">
                  <div class="signature-box">
                    <div class="signature-line"></div>
                    <div class="signature-title">Librarian Signature</div>
                    <div class="signature-date">Date: ${new Date().toLocaleDateString()}</div>
                  </div>
                  <div class="signature-box">
                    <div class="signature-line"></div>
                    <div class="signature-title">School Head Signature</div>
                    <div class="signature-date">Date: ${new Date().toLocaleDateString()}</div>
                  </div>
                </div>
                
                <div class="document-summary">
                  Document Summary: ${
                    requests.length
                  } approved book requests with total estimated value of ₱${requests
            .reduce((sum, req) => sum + req.estimatedPrice, 0)
            .toFixed(2)}
                </div>
              </div>
              
              <div class="page-number">
                Page 1 of 1 | School Library Management System
              </div>
            </body>
            </html>
          `);
          printWindow.document.close();
        }
      });
  };

  const handleClearApprovedCart = () => {
    setSelectedApprovedRequests([]);
    toast({
      title: "Cart Cleared",
      description: "All selected requests have been cleared",
    });
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Book Requests</h1>
        <p className="text-gray-600">
          Review and manage book acquisition requests from teachers
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="review">Review Requests</TabsTrigger>
          <TabsTrigger value="approved">
            Approved Requests ({approvedRequests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="review" className="mt-0">
          {/* Filters and Search */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Filter className="w-5 h-5 mr-2" />
                Filter Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Input
                    placeholder="Search by requester, book title, or department..."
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
                    <SelectItem value="pending">Pending Review</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>

                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priority</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>

                <Button>
                  <Search className="w-4 h-4 mr-2" />
                  Search
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Requests Table */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Pending Book Requests</h3>
                <p className="text-sm text-gray-600">
                  {pendingRequests.length} pending requests found
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request ID</TableHead>
                  <TableHead>Requester</TableHead>
                  <TableHead>Book Details</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date Requested</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingRequests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">{request.id}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {request.requesterName}
                        </div>
                        <div className="text-sm text-gray-600">
                          {request.requesterEmail}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{request.bookTitle}</div>
                        <div className="text-sm text-gray-600">
                          {request.author}
                        </div>
                        <div className="text-xs text-gray-500">
                          ₱{request.estimatedPrice.toFixed(2)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{request.requesterDepartment}</TableCell>
                    <TableCell>{getPriorityBadge(request.priority)}</TableCell>
                    <TableCell>{getStatusBadge(request.status)}</TableCell>
                    <TableCell>{request.dateRequested}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedRequest(request)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Review Book Request</DialogTitle>
                              <DialogDescription>
                                Request ID: {request.id}
                              </DialogDescription>
                            </DialogHeader>

                            {selectedRequest && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <Label className="text-sm font-medium">
                                      Requester
                                    </Label>
                                    <div className="text-sm">
                                      {selectedRequest.requesterName}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {selectedRequest.requesterEmail}
                                    </div>
                                  </div>
                                  <div>
                                    <Label className="text-sm font-medium">
                                      Department
                                    </Label>
                                    <div className="text-sm">
                                      {selectedRequest.requesterDepartment}
                                    </div>
                                  </div>
                                </div>

                                <div>
                                  <Label className="text-sm font-medium">
                                    Book Information
                                  </Label>
                                  <div className="text-sm space-y-1 mt-1">
                                    <div>
                                      <strong>Title:</strong>{" "}
                                      {selectedRequest.bookTitle}
                                    </div>
                                    <div>
                                      <strong>Author:</strong>{" "}
                                      {selectedRequest.author}
                                    </div>
                                    <div>
                                      <strong>ISBN:</strong>{" "}
                                      {selectedRequest.isbn}
                                    </div>
                                    <div>
                                      <strong>Publisher:</strong>{" "}
                                      {selectedRequest.publisher}
                                    </div>
                                    <div>
                                      <strong>Edition:</strong>{" "}
                                      {selectedRequest.edition}
                                    </div>
                                    <div>
                                      <strong>Estimated Price:</strong> ₱
                                      {selectedRequest.estimatedPrice.toFixed(
                                        2
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div>
                                  <Label className="text-sm font-medium">
                                    Justification
                                  </Label>
                                  <div className="text-sm mt-1 p-3 bg-gray-50 rounded">
                                    {selectedRequest.justification}
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <Label className="text-sm font-medium">
                                      Priority
                                    </Label>
                                    <div className="mt-1">
                                      {getPriorityBadge(
                                        selectedRequest.priority
                                      )}
                                    </div>
                                  </div>
                                  <div>
                                    <Label className="text-sm font-medium">
                                      Current Status
                                    </Label>
                                    <div className="mt-1">
                                      {getStatusBadge(selectedRequest.status)}
                                    </div>
                                  </div>
                                </div>

                                {selectedRequest.status === "PENDING" && (
                                  <div>
                                    <Label htmlFor="reviewNotes">
                                      Review Notes *
                                    </Label>
                                    <Textarea
                                      id="reviewNotes"
                                      placeholder="Add your review comments (required)..."
                                      value={reviewNotes}
                                      onChange={(e) =>
                                        setReviewNotes(e.target.value)
                                      }
                                      required
                                    />
                                  </div>
                                )}
                              </div>
                            )}

                            <DialogFooter>
                              {selectedRequest?.status === "PENDING" && (
                                <div className="flex space-x-2">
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
                                      console.log("Approve button clicked");
                                      setConfirmAction("approve");
                                      setShowConfirmDialog(true);
                                    }}
                                  >
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Approve & Forward
                                  </Button>
                                </div>
                              )}
                              {selectedRequest?.status === "APPROVED" && (
                                <div className="flex space-x-2">
                                  <Button
                                    onClick={() =>
                                      handlePrintRequest(selectedRequest.id)
                                    }
                                  >
                                    <Printer className="w-4 h-4 mr-2" />
                                    Print Request Form
                                  </Button>
                                  <Button variant="outline">
                                    <Send className="w-4 h-4 mr-2" />
                                    Send Reminder to Admin
                                  </Button>
                                </div>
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

            {pendingRequests.length === 0 && (
              <div className="p-8 text-center">
                <FileText className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No pending requests found
                </h3>
                <p className="text-gray-600">
                  No pending book requests match your search criteria.
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="approved" className="mt-6">
          {/* Approved Requests Cart */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Approved Requests Cart
              </h2>
              <p className="text-gray-600">
                Select and print approved book requests
              </p>
              <p className="text-xs text-gray-500">
                Debug: {approvedRequests.length} approved requests loaded
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={fetchApprovedRequests}
                disabled={approvedRequestsLoading}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
              <Badge variant="outline">
                {selectedApprovedRequests.length} selected
              </Badge>
              <Button
                variant="outline"
                onClick={handleClearApprovedCart}
                disabled={selectedApprovedRequests.length === 0}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear Selection
              </Button>
              <Button
                onClick={handlePrintSelectedApproved}
                disabled={selectedApprovedRequests.length === 0}
              >
                <Printer className="w-4 h-4 mr-2" />
                Print Selected ({selectedApprovedRequests.length})
              </Button>
            </div>
          </div>

          {/* Approved Requests Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Approved Book Requests</CardTitle>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={
                      selectedApprovedRequests.length ===
                        approvedRequests.length && approvedRequests.length > 0
                    }
                    onCheckedChange={handleSelectAllApproved}
                  />
                  <span className="text-sm text-gray-600">Select All</span>
                </div>
              </div>
            </CardHeader>
            {approvedRequestsLoading && (
              <div className="p-4 text-center">
                <RefreshCw className="w-6 h-6 mx-auto animate-spin text-gray-400" />
                <p className="text-sm text-gray-600 mt-2">
                  Loading approved requests...
                </p>
              </div>
            )}
            <CardContent>
              {approvedRequestsLoading ? (
                <div className="flex justify-center items-center h-32">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
                    <p className="mt-2 text-gray-600">
                      Loading approved requests...
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Select</TableHead>
                        <TableHead>Requester</TableHead>
                        <TableHead>Book Details</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Estimated Price</TableHead>
                        <TableHead>Date Approved</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {approvedRequests.map((request) => (
                        <TableRow key={request.id}>
                          <TableCell>
                            <Checkbox
                              checked={selectedApprovedRequests.includes(
                                request.id
                              )}
                              onCheckedChange={(checked) =>
                                handleSelectApprovedRequest(
                                  request.id,
                                  checked as boolean
                                )
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">
                                {request.requesterName}
                              </div>
                              <div className="text-sm text-gray-600">
                                {request.requesterEmail}
                              </div>
                              <div className="text-xs text-gray-500">
                                {request.requesterRole}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">
                                {request.bookTitle}
                              </div>
                              <div className="text-sm text-gray-600">
                                {request.author}
                              </div>
                              <div className="text-xs text-gray-500">
                                {request.isbn || "No ISBN"}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{request.requesterDepartment}</TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                request.priority === "HIGH"
                                  ? "destructive"
                                  : request.priority === "MEDIUM"
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {request.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            ₱{request.estimatedPrice.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            {new Date(
                              request.dateReviewed
                            ).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {approvedRequests.length === 0 && (
                    <div className="p-8 text-center">
                      <FileText className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        No approved requests found
                      </h3>
                      <p className="text-gray-600">
                        There are no approved book requests yet.
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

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
    </div>
  );
}
