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
  AlertTriangle,
  Search,
  Filter,
  DollarSign,
  XCircle,
  Edit,
  Receipt,
  FileText,
  CheckCircle,
  Clock,
  History,
  Printer,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";

interface Fine {
  id: string;
  borrowerId: string;
  borrowerName: string;
  bookId: string;
  bookTitle: string;
  transactionId: string;
  fineType: string;
  daysOverdue: number;
  fineAmount: number;
  amountPaid: number;
  amountDue: number;
  status: string;
  dateIssued: string;
  datePaid: string | null;
  paymentMethod: string | null;
  notes: string;
  conditionNotes?: string;
  initialCondition?: string;
  waiveReason?: string;
  waiveDate?: string;
}

export function FineManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fineTypeFilter, setFineTypeFilter] = useState("all");
  const [selectedFine, setSelectedFine] = useState<Fine | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [waiveReason, setWaiveReason] = useState("");
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isWaiveDialogOpen, setIsWaiveDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editFineAmount, setEditFineAmount] = useState("");
  const [editFineNotes, setEditFineNotes] = useState("");
  const [fines, setFines] = useState<Fine[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConfirmWaiveOpen, setIsConfirmWaiveOpen] = useState(false);
  const [isConfirmEditOpen, setIsConfirmEditOpen] = useState(false);

  // Function to update lost/damaged report status when fine is paid or waived
  const updateLostDamagedReportStatus = async (
    transactionId: string,
    action: "FINE_PAID_COMPLETE" | "WAIVED" = "FINE_PAID_COMPLETE"
  ) => {
    try {
      const status = action === "WAIVED" ? "WAIVED" : "FINE_PAID_COMPLETE";
      const notes =
        action === "WAIVED"
          ? "Fine waived - report fully resolved"
          : "Fine payment completed - report fully resolved";

      const response = await fetch("/api/lost-damaged-reports/update-status", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          transactionId,
          status,
          notes,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update lost/damaged report status");
      }
    } catch (error) {
      console.error("Error updating lost/damaged report status:", error);
      throw error;
    }
  };
  const [overdueBooks, setOverdueBooks] = useState<any[]>([]);
  const [overdueLoading, setOverdueLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("active");
  const [isStatementDialogOpen, setIsStatementDialogOpen] = useState(false);
  const [isConfirmPaymentDialogOpen, setIsConfirmPaymentDialogOpen] =
    useState(false);
  const [receiptNumber, setReceiptNumber] = useState("");
  const [statementFine, setStatementFine] = useState<Fine | null>(null);

  // Fetch fines from API
  const fetchFines = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/fines");
      if (response.ok) {
        const data = await response.json();
        // Transform API data to match our Fine interface
        const transformedFines = data.map((fine: any) => ({
          id: fine.id,
          borrowerId: fine.user?.id || fine.userId,
          borrowerName: fine.user
            ? `${fine.user.firstName} ${fine.user.lastName}`
            : "Unknown",
          bookId: fine.borrowtransaction?.book?.id || fine.bookId,
          bookTitle: fine.borrowtransaction?.book?.title || "Unknown Book",
          transactionId: fine.transactionId,
          fineType: fine.fineType || fine.reason || "Overdue fine",
          daysOverdue: fine.daysOverdue ?? 0,
          fineAmount: fine.amount,
          amountPaid: fine.amountPaid ?? 0,
          amountDue: fine.amountDue ?? fine.amount,
          status: fine.status,
          dateIssued: fine.dateIssued
            ? new Date(fine.dateIssued).toLocaleDateString()
            : "Unknown",
          datePaid: fine.datePaid
            ? new Date(fine.datePaid).toLocaleDateString()
            : null,
          paymentMethod: fine.paymentMethod,
          notes: fine.notes,
          conditionNotes: fine.notes,
          initialCondition: "Unknown",
          waiveReason: fine.notes?.includes("Waived:")
            ? fine.notes.split("Waived:")[1]
            : undefined,
          waiveDate: fine.notes?.includes("Waived:")
            ? fine.dateIssued
            : undefined,
        }));
        setFines(transformedFines);
      } else {
        throw new Error("Failed to fetch fines");
      }
    } catch (error) {
      console.error("Error fetching fines:", error);
      toast({
        title: "Error",
        description: "Failed to fetch fines. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Load fines on component mount
  useEffect(() => {
    fetchFines();
    checkPendingFines();
    fetchOverdueBooks();
  }, []);

  // Check for pending fines from overdue tracking
  const checkPendingFines = () => {
    try {
      const pendingFine = sessionStorage.getItem("pendingFine");
      if (pendingFine) {
        const fineData = JSON.parse(pendingFine);

        // Show notification about pending fine
        toast({
          title: "📚 Pending Fine from Overdue Tracking",
          description: `Found overdue book "${fineData.book.title}" for ${fineData.user.firstName} ${fineData.user.lastName}`,
        });

        // Automatically open the fine creation dialog
        setSelectedFine({
          id: `pending_${fineData.id}`,
          borrowerId: fineData.userId,
          borrowerName: `${fineData.user.firstName} ${fineData.user.lastName}`,
          bookId: fineData.bookId,
          bookTitle: fineData.book.title,
          transactionId: fineData.id,
          fineType: "Overdue fine",
          daysOverdue: fineData.daysLate,
          fineAmount: fineData.fineAmount,
          amountPaid: 0,
          amountDue: fineData.fineAmount,
          status: "UNPAID",
          dateIssued: new Date().toISOString(),
          datePaid: null,
          paymentMethod: null,
          notes: `Fine for overdue book: ${fineData.book.title}`,
          conditionNotes: `Initial condition: ${
            fineData.condition || "Unknown"
          }`,
          initialCondition: fineData.condition || "Unknown",
        });

        // Open the fine creation dialog (not payment dialog)
        setIsEditDialogOpen(true);

        // Clear the pending fine from session storage
        sessionStorage.removeItem("pendingFine");
      }
    } catch (error) {
      console.error("Error checking pending fines:", error);
      // Clear any corrupted data
      sessionStorage.removeItem("pendingFine");
    }
  };

  // Fetch overdue books that need fines
  const fetchOverdueBooks = async () => {
    try {
      setOverdueLoading(true);
      const response = await fetch("/api/borrow-transactions");
      if (response.ok) {
        const data = await response.json();

        // Filter for overdue transactions
        const overdue = data.filter((txn: any) => {
          const dueDate = new Date(txn.dueDate);
          const today = new Date();
          const isActive = txn.status === "ACTIVE" || txn.status === "OVERDUE";
          const notReturned = !txn.returnDate;
          const hasFine = Boolean(txn.fine && txn.fine.id);
          return isActive && notReturned && dueDate < today && !hasFine;
        });

        // Transform to match our needs
        const transformedOverdue = overdue.map((txn: any) => ({
          id: txn.id,
          userId: txn.userId,
          bookId: txn.bookId,
          bookCopyId: txn.bookCopyId,
          user: txn.user,
          book: txn.book,
          bookcopy: txn.bookcopy,
          borrowDate: txn.borrowDate,
          dueDate: txn.dueDate,
          daysLate: Math.max(
            0,
            Math.ceil(
              (new Date().getTime() - new Date(txn.dueDate).getTime()) /
                (1000 * 60 * 60 * 24)
            )
          ),
          fineAmount: calculateFineAmount(txn.dueDate),
        }));

        setOverdueBooks(transformedOverdue);
      }
    } catch (error) {
      console.error("Error fetching overdue books:", error);
    } finally {
      setOverdueLoading(false);
    }
  };

  // Calculate fine amount for overdue books
  const calculateFineAmount = (dueDate: string) => {
    const due = new Date(dueDate);
    const today = new Date();
    const daysLate = Math.max(
      0,
      Math.ceil((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
    );

    if (daysLate === 0) return 0;

    let fineAmount = 0;
    if (daysLate === 1) {
      fineAmount = 2; // First day: ₱2
    } else if (daysLate <= 25) {
      fineAmount = 2 + (daysLate - 1); // ₱2 for first day + ₱1 for each additional day
    } else {
      // After ₱25 (day 25), double to ₱50, then add ₱25 per day
      const baseAmount = 25; // Amount at day 25
      const doubledAmount = baseAmount * 2; // ₱50
      const additionalDays = daysLate - 25;
      const additionalAmount = additionalDays * 25; // ₱25 per day after doubling
      fineAmount = doubledAmount + additionalAmount;
    }

    return fineAmount;
  };

  // Generate statement of account
  const generateStatement = (fine: Fine) => {
    setStatementFine(fine);
    setIsStatementDialogOpen(true);
  };

  // Confirm payment with receipt
  const confirmPaymentWithReceipt = (fine: Fine) => {
    setSelectedFine(fine);
    setReceiptNumber("");
    setIsConfirmPaymentDialogOpen(true);
  };

  // Handle payment confirmation
  const handlePaymentConfirmation = async () => {
    if (!selectedFine || !receiptNumber.trim()) {
      toast({
        title: "Error",
        description: "Please provide the receipt number.",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log("Confirming payment for fine:", selectedFine);
      console.log("Payment data:", {
        status: "PAID",
        amountPaid: selectedFine.amountDue,
        datePaid: new Date().toISOString(),
        paymentMethod: "CASH",
        notes: `Payment confirmed with receipt: ${receiptNumber}`,
      });

      // Prepare payment data - only send fields that exist in current database
      const paymentData = {
        status: "PAID",
        datePaid: new Date().toISOString(),
        paymentMethod: "CASH",
        notes: `Payment confirmed with receipt: ${receiptNumber}. Amount paid: ₱${selectedFine.amountDue.toFixed(
          2
        )}`,
      };

      console.log("Sending payment data:", paymentData);

      const response = await fetch(`/api/fines/${selectedFine.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(paymentData),
      });

      console.log("Response status:", response.status);
      console.log("Response headers:", response.headers);

      if (response.ok) {
        const responseData = await response.json();
        console.log("Payment confirmed successfully:", responseData);

        toast({
          title: "Payment Confirmed",
          description: `Fine payment confirmed with receipt ${receiptNumber}`,
        });

        // Refresh fines to show updated status
        await fetchFines();

        // Dispatch custom event to notify other components that a fine was processed
        window.dispatchEvent(
          new CustomEvent("fineProcessed", {
            detail: { fineId: selectedFine.id, status: "PAID" },
          })
        );

        // Close dialog and reset form
        setIsConfirmPaymentDialogOpen(false);
        setReceiptNumber("");
        setSelectedFine(null);

        console.log("✅ Payment confirmation completed successfully!");
      } else {
        const errorData = await response.json();
        console.error("API Error:", errorData);
        console.error("Response status:", response.status);
        throw new Error(errorData.error || "Failed to confirm payment");
      }
    } catch (error) {
      console.error("Error confirming payment:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to confirm payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Create a fine from an overdue book
  const createFineFromOverdue = async (overdueBook: any) => {
    try {
      // Create fine data - only include fields that exist in current database
      const fineData = {
        transactionId: overdueBook.id,
        userId: overdueBook.userId,
        amount: overdueBook.fineAmount,
        status: "UNPAID",
        reason: "Overdue fine",
        notes: `Fine created from overdue book. Days late: ${overdueBook.daysLate}`,
        dateIssued: new Date(),
      };

      // Create fine in database
      const response = await fetch("/api/fines", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(fineData),
      });

      if (response.ok) {
        toast({
          title: "Fine Created Successfully",
          description: `Fine of ₱${overdueBook.fineAmount.toFixed(
            2
          )} created for ${overdueBook.user.firstName} ${
            overdueBook.user.lastName
          }`,
        });

        // Refresh both fines and overdue books
        fetchFines();
        fetchOverdueBooks();
      } else {
        throw new Error("Failed to create fine");
      }
    } catch (error) {
      console.error("Error creating fine:", error);
      toast({
        title: "Error",
        description: "Failed to create fine. Please try again.",
        variant: "destructive",
      });
    }
  };

  const filteredFines = fines.filter((fine) => {
    const matchesSearch =
      searchTerm === "" ||
      fine.borrowerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fine.bookTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fine.borrowerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fine.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      fine.status.toLowerCase() === statusFilter.toLowerCase();

    const matchesFineType =
      fineTypeFilter === "all" || fine.fineType === fineTypeFilter;

    return matchesSearch && matchesStatus && matchesFineType;
  });

  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case "PAID":
        return (
          <Badge variant="default" className="bg-green-500">
            Paid
          </Badge>
        );
      case "UNPAID":
        return <Badge variant="destructive">Unpaid</Badge>;
      case "PARTIAL":
        return <Badge className="bg-orange-500">Partial</Badge>;
      case "WAIVED":
        return <Badge variant="secondary">Waived</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getFineTypeBadge = (type: string) => {
    switch (type) {
      case "Overdue fine":
        return <Badge variant="outline">Overdue</Badge>;
      case "Damage":
        return <Badge className="bg-orange-500">Damage</Badge>;
      case "Lost Book":
        return <Badge variant="destructive">Lost Book</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  const openPaymentDialog = (fine: Fine) => {
    setSelectedFine(fine);
    setPaymentAmount(fine.amountDue.toString());
    setPaymentMethod("CASH"); // Set to CASH by default
    setPaymentNotes("");
    setIsPaymentDialogOpen(true);
  };

  const confirmPayment = () => {
    if (!paymentMethod) {
      // Set default payment method to CASH
      setPaymentMethod("CASH");
    }
    handlePayment();
  };

  const handlePayment = async () => {
    if (!selectedFine || !paymentAmount || !paymentMethod) {
      toast({
        title: "Invalid Input",
        description: "Please fill in all required payment fields.",
        variant: "destructive",
      });
      return;
    }

    const amount = Number.parseFloat(paymentAmount);
    if (amount <= 0 || amount > selectedFine.amountDue) {
      toast({
        title: "Invalid Amount",
        description: "Payment amount must be between ₱0.01 and the amount due.",
        variant: "destructive",
      });
      return;
    }

    try {
      let fineId = selectedFine.id;
      let isNewFine = false;

      // If this is a pending fine from overdue tracking, create it first
      if (selectedFine.id?.startsWith("pending_")) {
        isNewFine = true;
        const createFineResponse = await fetch("/api/fines", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: selectedFine.borrowerId,
            transactionId: selectedFine.transactionId,
            amount: selectedFine.fineAmount,
            status: "UNPAID",
            reason: "Overdue fine",
            notes: selectedFine.notes,
          }),
        });

        if (!createFineResponse.ok) {
          throw new Error("Failed to create fine");
        }

        const newFine = await createFineResponse.json();
        fineId = newFine.id;

        // For new fines, we don't need to update them - just mark as paid
        // The fine is already created with the correct amount
        if (amount >= selectedFine.fineAmount) {
          // Full payment - update status to PAID
          const updateResponse = await fetch(`/api/fines/${fineId}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              amountPaid: selectedFine.fineAmount,
              amountDue: 0,
              status: "PAID",
              datePaid: new Date(),
              paymentMethod: paymentMethod,
              notes: paymentNotes || selectedFine.notes,
            }),
          });

          if (!updateResponse.ok) {
            throw new Error("Failed to update fine status");
          }
        } else {
          // Partial payment - update with partial amount
          const updateResponse = await fetch(`/api/fines/${fineId}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              amountPaid: amount,
              amountDue: selectedFine.fineAmount - amount,
              status: "PARTIAL",
              datePaid: new Date(),
              paymentMethod: paymentMethod,
              notes: paymentNotes || selectedFine.notes,
            }),
          });

          if (!updateResponse.ok) {
            throw new Error("Failed to update fine status");
          }
        }
      } else {
        // Existing fine - update payment
        const response = await fetch(`/api/fines/${fineId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amountPaid: selectedFine.amountPaid + amount,
            amountDue: selectedFine.amountDue - amount,
            status: selectedFine.amountDue - amount === 0 ? "PAID" : "PARTIAL",
            datePaid: new Date(),
            paymentMethod: paymentMethod,
            notes: paymentNotes || selectedFine.notes,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to process payment");
        }
      }

      // Log transaction
      await logTransaction({
        type: "PAYMENT",
        fineId: fineId,
        userId: selectedFine.borrowerId,
        amount: amount,
        action: "PROCESSED",
        notes: `Payment processed: ${paymentNotes || "No additional notes"}`,
        librarianId: "current_librarian", // This should come from auth context
      });

      // Refresh fines data
      fetchFines();

      // Dispatch custom event to notify other components that a fine was processed
      window.dispatchEvent(
        new CustomEvent("fineProcessed", {
          detail: {
            fineId: fineId,
            status: amount >= selectedFine.fineAmount ? "PAID" : "PARTIAL",
          },
        })
      );

      // If fine is fully paid, update the corresponding lost/damaged report
      if (amount >= selectedFine.fineAmount) {
        try {
          await updateLostDamagedReportStatus(selectedFine.transactionId);
        } catch (error) {
          console.error("Failed to update lost/damaged report status:", error);
        }
      }

      // Close dialog and reset state
      setIsPaymentDialogOpen(false);
      setSelectedFine(null);
      setPaymentAmount("");
      setPaymentMethod("");
      setPaymentNotes("");

      toast({
        title: isNewFine
          ? "Fine Created & Payment Processed"
          : "Payment Processed",
        description: isNewFine
          ? `Fine has been created and payment of ₱${amount.toFixed(
              2
            )} has been processed successfully.`
          : `Payment of ₱${amount.toFixed(2)} has been processed successfully.`,
      });
    } catch (error) {
      console.error("Error processing payment:", error);
      toast({
        title: "Error",
        description: "Failed to process payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const openWaiveDialog = (fine: Fine) => {
    setSelectedFine(fine);
    setWaiveReason("");
    setIsWaiveDialogOpen(true);
  };

  const confirmWaive = () => {
    if (!waiveReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for waiving the fine.",
        variant: "destructive",
      });
      return;
    }
    setIsWaiveDialogOpen(false);
    setIsConfirmWaiveOpen(true);
  };

  const handleWaiveFine = async () => {
    if (!selectedFine || !waiveReason.trim()) {
      toast({
        title: "Invalid Input",
        description: "Please provide a reason for waiving the fine.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Update fine in database
      const response = await fetch(`/api/fines/${selectedFine.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "WAIVED",
          amountDue: 0,
          notes: `Waived: ${waiveReason}`,
        }),
      });

      if (response.ok) {
        // Log transaction
        await logTransaction({
          type: "WAIVER",
          fineId: selectedFine.id!,
          userId: selectedFine.borrowerId,
          amount: 0,
          action: "WAIVED",
          notes: `Fine waived: ${waiveReason}`,
          librarianId: "current_librarian", // This should come from auth context
        });

        // Refresh fines data
        fetchFines();

        // Dispatch custom event to notify other components that a fine was processed
        window.dispatchEvent(
          new CustomEvent("fineProcessed", {
            detail: { fineId: selectedFine.id, status: "WAIVED" },
          })
        );

        // Update the corresponding lost/damaged report status when fine is waived
        try {
          await updateLostDamagedReportStatus(
            selectedFine.transactionId,
            "WAIVED"
          );
        } catch (error) {
          console.error("Failed to update lost/damaged report status:", error);
        }

        setIsWaiveDialogOpen(false);
        setSelectedFine(null);
        setWaiveReason("");

        toast({
          title: "Fine Waived Successfully",
          description: `Fine for ${selectedFine.borrowerName} has been waived.`,
        });
      } else {
        throw new Error("Failed to waive fine");
      }
    } catch (error) {
      console.error("Error waiving fine:", error);
      toast({
        title: "Error",
        description: "Failed to waive fine. Please try again.",
        variant: "destructive",
      });
    }
  };

  const openEditFine = (fine: Fine) => {
    setSelectedFine(fine);
    setEditFineAmount(fine.fineAmount.toString());
    setEditFineNotes(fine.notes);
    setIsEditDialogOpen(true);
  };

  const confirmEdit = () => {
    if (!editFineAmount) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    setIsEditDialogOpen(false);
    setIsConfirmEditOpen(true);
  };

  const logTransaction = async (transactionData: {
    type: string;
    fineId: string;
    userId: string;
    amount: number;
    action: string;
    notes?: string;
    librarianId?: string;
  }) => {
    try {
      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(transactionData),
      });

      if (!response.ok) {
        console.error("Failed to log transaction");
      }
    } catch (error) {
      console.error("Error logging transaction:", error);
    }
  };

  const handleEditFine = async () => {
    if (!selectedFine || !editFineAmount) {
      toast({
        title: "Invalid Input",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    const amount = Number.parseFloat(editFineAmount);
    if (amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Fine amount must be greater than ₱0.00.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Update fine in database
      const response = await fetch(`/api/fines/${selectedFine.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amount,
          amountDue: amount - selectedFine.amountPaid,
          notes: editFineNotes,
        }),
      });

      if (response.ok) {
        // Log transaction
        await logTransaction({
          type: "ADJUSTMENT",
          fineId: selectedFine.id!,
          userId: selectedFine.borrowerId,
          amount: amount,
          action: "ADJUSTED",
          notes: `Fine adjusted: ${editFineNotes || "No additional notes"}`,
          librarianId: "current_librarian", // This should come from auth context
        });

        // Refresh fines data
        fetchFines();

        // Dispatch custom event to notify other components that a fine was processed
        window.dispatchEvent(
          new CustomEvent("fineProcessed", {
            detail: { fineId: selectedFine.id, status: "ADJUSTED" },
          })
        );

        setIsEditDialogOpen(false);
        setSelectedFine(null);
        setEditFineAmount("");
        setEditFineNotes("");

        toast({
          title: "Fine Updated Successfully",
          description: `Fine for ${selectedFine.borrowerName} has been updated.`,
        });
      } else {
        throw new Error("Failed to update fine");
      }
    } catch (error) {
      console.error("Error updating fine:", error);
      toast({
        title: "Error",
        description: "Failed to update fine. Please try again.",
        variant: "destructive",
      });
    }
  };

  const generateReceipt = (fine: Fine) => {
    // Show confirmation dialog first
    if (
      window.confirm(
        `Generate PDF receipt for fine "${fine.bookTitle}"?\n\nThis will create a payment receipt that can be printed.`
      )
    ) {
      generatePDFReceipt(fine);
    }
  };

  const generatePDFReceipt = (fine: Fine) => {
    try {
      // Import and use the PDF utility
      import("@/lib/pdf-utils").then(({ generatePaymentReceipt }) => {
        generatePaymentReceipt(fine);
        toast({
          title: "Receipt Generated",
          description: `PDF receipt for ${fine.borrowerName} has been generated and can be printed.`,
        });
      });
    } catch (error) {
      console.error("Error generating PDF receipt:", error);
      toast({
        title: "Error",
        description: "Failed to generate PDF receipt.",
        variant: "destructive",
      });
    }
  };

  const generateReport = (fine: Fine) => {
    // Show confirmation dialog first
    if (
      window.confirm(
        `Generate PDF report for fine "${fine.bookTitle}"?\n\nThis will create a detailed fine report that can be printed.`
      )
    ) {
      generatePDFReport(fine);
    }
  };

  const generatePDFReport = (fine: Fine) => {
    try {
      // Import and use the PDF utility
      import("@/lib/pdf-utils").then(({ generateFineReport }) => {
        generateFineReport(fine);
        toast({
          title: "Report Generated",
          description: `PDF report for ${fine.borrowerName} has been generated.`,
        });
      });
    } catch (error) {
      console.error("Error generating PDF report:", error);
      toast({
        title: "Error",
        description: "Failed to generate PDF report.",
        variant: "destructive",
      });
    }
  };

  // Handle fine creation from overdue tracking
  const handleCreateFine = async () => {
    if (!selectedFine || !selectedFine.id?.startsWith("pending_")) {
      toast({
        title: "Error",
        description: "Invalid fine data for creation.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Create the fine in the database
      const createFineResponse = await fetch("/api/fines", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: selectedFine.borrowerId,
          transactionId: selectedFine.transactionId,
          amount: selectedFine.fineAmount,
          status: "UNPAID",
          reason: "Overdue fine",
          notes: selectedFine.notes,
        }),
      });

      if (!createFineResponse.ok) {
        throw new Error("Failed to create fine");
      }

      const newFine = await createFineResponse.json();

      // Show success message
      toast({
        title: "Fine Created Successfully",
        description: `Fine of ₱${selectedFine.fineAmount.toFixed(
          2
        )} has been created for ${
          selectedFine.borrowerName
        }. You can now process the payment using the "Process Payment" button in the fines table.`,
      });

      // Close the dialog
      setIsEditDialogOpen(false);

      // Reset the selected fine
      setSelectedFine(null);

      // Refresh fines data
      fetchFines();

      // Dispatch custom event to notify other components
      window.dispatchEvent(
        new CustomEvent("fineProcessed", {
          detail: {
            fineId: newFine.id,
            status: "UNPAID",
            action: "CREATED",
          },
        })
      );
    } catch (error) {
      console.error("Error creating fine:", error);
      toast({
        title: "Error",
        description: "Failed to create fine. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Set default payment method when dialog opens
  useEffect(() => {
    if (isPaymentDialogOpen) {
      setPaymentMethod("CASH");
    }
  }, [isPaymentDialogOpen]);

  // Reset payment dialog state
  const resetPaymentDialog = () => {
    setSelectedFine(null);
    setPaymentAmount("");
    setPaymentMethod("");
    setPaymentNotes("");
  };

  // Reset edit dialog state
  const resetEditDialog = () => {
    setSelectedFine(null);
    setEditFineAmount("");
    setEditFineNotes("");
  };

  // Handle payment dialog close
  const handlePaymentDialogClose = () => {
    setIsPaymentDialogOpen(false);
    resetPaymentDialog();
  };

  // Handle edit dialog close
  const handleEditDialogClose = () => {
    setIsEditDialogOpen(false);
    resetEditDialog();
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fine Management</h1>
          <p className="text-gray-600">Manage fines, payments, and waivers</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Fines</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₱
              {fines
                .reduce((total, fine) => total + fine.fineAmount, 0)
                .toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Outstanding</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              ₱
              {fines
                .reduce((total, fine) => total + fine.amountDue, 0)
                .toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">Unpaid fines</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Collected Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ₱
              {fines
                .filter(
                  (fine) => fine.datePaid === new Date().toLocaleDateString()
                )
                .reduce((total, fine) => total + fine.amountPaid, 0)
                .toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">Payments received</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Collection Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {fines.length > 0
                ? Math.round(
                    (fines.filter((fine) => fine.status === "PAID").length /
                      fines.length) *
                      100
                  )
                : 0}
              %
            </div>
            <p className="text-xs text-muted-foreground">
              Payment success rate
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Overdue Books Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            Overdue Books Requiring Fines
          </CardTitle>
        </CardHeader>
        <CardContent>
          {overdueLoading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto mb-2"></div>
              <p className="text-sm text-gray-600">Loading overdue books...</p>
            </div>
          ) : overdueBooks.length > 0 ? (
            <div className="space-y-3">
              {overdueBooks.map((book) => (
                <div
                  key={book.id}
                  className="border rounded-lg p-4 bg-orange-50"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">
                        {book.book.title}
                      </h4>
                      <p className="text-sm text-gray-600">
                        Borrower: {book.user.firstName} {book.user.lastName} (
                        {book.user.role})
                      </p>
                      <p className="text-sm text-gray-600">
                        Due Date: {new Date(book.dueDate).toLocaleDateString()}
                        <span className="ml-2 text-red-600 font-medium">
                          ({book.daysLate} days late)
                        </span>
                      </p>
                      <p className="text-sm text-gray-600">
                        Fine Amount:{" "}
                        <span className="font-medium text-red-600">
                          ₱{book.fineAmount.toFixed(2)}
                        </span>
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Create a fine for this overdue book
                        createFineFromOverdue(book);
                      }}
                      className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                    >
                      Create Fine
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-gray-500">
              <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-gray-400" />
              <p>No overdue books found</p>
            </div>
          )}

          {/* Add bottom spacing for better scrolling */}
          <div className="h-4"></div>
        </CardContent>
      </Card>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filter Fines
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Input
                placeholder="Search by borrower, book, or fine ID..."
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
                <SelectItem value="UNPAID">Unpaid</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="PARTIAL">Partial</SelectItem>
                <SelectItem value="WAIVED">Waived</SelectItem>
              </SelectContent>
            </Select>

            <Select value={fineTypeFilter} onValueChange={setFineTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Fine type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="Overdue fine">Overdue</SelectItem>
                <SelectItem value="Damage">Damage</SelectItem>
                <SelectItem value="Lost Book">Lost Book</SelectItem>
              </SelectContent>
            </Select>

            <Button>
              <Search className="w-4 h-4 mr-2" />
              Search
            </Button>
          </div>

          {/* Add bottom spacing for better scrolling */}
          <div className="h-4 mt-4"></div>
        </CardContent>
      </Card>

      {/* Fines Management with Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="active" className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Active Fines
          </TabsTrigger>
          <TabsTrigger value="completed" className="flex items-center gap-2">
            <History className="w-4 h-4" />
            Completed History
          </TabsTrigger>
        </TabsList>

        {/* Active Fines Tab */}
        <TabsContent value="active" className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Active Fine Records</h3>
                <p className="text-sm text-gray-600">
                  {
                    filteredFines.filter(
                      (fine) =>
                        fine.status !== "PAID" && fine.status !== "WAIVED"
                    ).length
                  }{" "}
                  active fines
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fine ID</TableHead>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Book</TableHead>
                  <TableHead>Fine Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Amount Due</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date Issued</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredFines
                  .filter(
                    (fine) => fine.status !== "PAID" && fine.status !== "WAIVED"
                  )
                  .map((fine) => (
                    <TableRow key={fine.id}>
                      <TableCell className="font-medium">{fine.id}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{fine.borrowerName}</div>
                          <div className="text-sm text-gray-600">
                            {fine.borrowerId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{fine.bookTitle}</div>
                          <div className="text-sm text-gray-600">
                            {fine.bookId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getFineTypeBadge(fine.fineType)}</TableCell>
                      <TableCell>₱{fine.fineAmount.toFixed(2)}</TableCell>
                      <TableCell>
                        <span className="text-red-600 font-medium">
                          ₱{fine.amountDue.toFixed(2)}
                        </span>
                      </TableCell>
                      <TableCell>{getStatusBadge(fine.status)}</TableCell>
                      <TableCell>{fine.dateIssued}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => generateStatement(fine)}
                            title="Generate Statement"
                          >
                            <Printer className="w-4 h-4" />
                          </Button>
                          {fine.status === "UNPAID" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openPaymentDialog(fine)}
                              title="Process Payment"
                              className="text-blue-600 hover:text-blue-700"
                            >
                              <DollarSign className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => confirmPaymentWithReceipt(fine)}
                            title="Confirm Payment"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openWaiveDialog(fine)}
                            title="Waive Fine"
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditFine(fine)}
                            title="Edit Fine"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {loading && (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading fines...</p>
              </div>
            )}

            {!loading &&
              filteredFines.filter(
                (fine) => fine.status !== "PAID" && fine.status !== "WAIVED"
              ).length === 0 && (
                <div className="p-8 text-center">
                  <CheckCircle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No active fines
                  </h3>
                  <p className="text-gray-600">
                    All fines have been processed.
                  </p>
                </div>
              )}

            {/* Add bottom spacing for better scrolling */}
            <div className="h-8"></div>
          </div>
        </TabsContent>

        {/* Completed Fines Tab */}
        <TabsContent value="completed" className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">
                  Completed Fine Records
                </h3>
                <p className="text-sm text-gray-600">
                  {
                    filteredFines.filter(
                      (fine) =>
                        fine.status === "PAID" || fine.status === "WAIVED"
                    ).length
                  }{" "}
                  completed fines
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fine ID</TableHead>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Book</TableHead>
                  <TableHead>Fine Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date Issued</TableHead>
                  <TableHead>Date Completed</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredFines
                  .filter(
                    (fine) => fine.status === "PAID" || fine.status === "WAIVED"
                  )
                  .map((fine) => (
                    <TableRow key={fine.id}>
                      <TableCell className="font-medium">{fine.id}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{fine.borrowerName}</div>
                          <div className="text-sm text-gray-600">
                            {fine.borrowerId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{fine.bookTitle}</div>
                          <div className="text-sm text-gray-600">
                            {fine.bookId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getFineTypeBadge(fine.fineType)}</TableCell>
                      <TableCell>₱{fine.fineAmount.toFixed(2)}</TableCell>
                      <TableCell>{getStatusBadge(fine.status)}</TableCell>
                      <TableCell>{fine.dateIssued}</TableCell>
                      <TableCell>
                        {fine.datePaid
                          ? new Date(fine.datePaid).toLocaleDateString()
                          : "N/A"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {fine.status === "PAID" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => generateReceipt(fine)}
                              title="View Receipt"
                            >
                              <Receipt className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => generateReport(fine)}
                            title="Generate Report"
                          >
                            <FileText className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {!loading &&
              filteredFines.filter(
                (fine) => fine.status === "PAID" || fine.status === "WAIVED"
              ).length === 0 && (
                <div className="p-8 text-center">
                  <History className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No completed fines
                  </h3>
                  <p className="text-gray-600">
                    No fines have been completed yet.
                  </p>
                </div>
              )}

            {/* Add bottom spacing for better scrolling */}
            <div className="h-8"></div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Payment Dialog */}
      <Dialog
        open={isPaymentDialogOpen}
        onOpenChange={handlePaymentDialogClose}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {selectedFine?.id?.startsWith("pending_")
                ? "Create and Process Fine"
                : "Process Payment"}
            </DialogTitle>
            <DialogDescription>
              {selectedFine?.id?.startsWith("pending_")
                ? `Create fine for overdue book "${selectedFine?.bookTitle}" and process payment`
                : `Record payment for fine ${selectedFine?.id}`}
            </DialogDescription>
          </DialogHeader>

          {selectedFine && (
            <div className="space-y-4">
              <div className="grid gap-2">
                <Label>Fine Details</Label>
                <div className="text-sm space-y-1 p-3 bg-gray-50 rounded">
                  <div>
                    <strong>Borrower:</strong> {selectedFine.borrowerName}
                  </div>
                  <div>
                    <strong>Book:</strong> {selectedFine.bookTitle}
                  </div>
                  <div>
                    <strong>Fine Type:</strong> {selectedFine.fineType}
                  </div>
                  <div>
                    <strong>Total Amount:</strong> ₱
                    {selectedFine.fineAmount.toFixed(2)}
                  </div>
                  <div>
                    <strong>Amount Paid:</strong> ₱
                    {selectedFine.amountPaid.toFixed(2)}
                  </div>
                  <div>
                    <strong>Amount Due:</strong> ₱
                    {selectedFine.amountDue.toFixed(2)}
                  </div>
                  {selectedFine.daysOverdue && (
                    <div>
                      <strong>Days Overdue:</strong> {selectedFine.daysOverdue}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="paymentAmount">Payment Amount</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  placeholder="0.00"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  max={selectedFine.amountDue}
                  step="0.01"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value="CASH"
                    disabled
                    className="flex-1 px-3 py-2 bg-gray-100 border border-gray-300 rounded-md text-gray-600"
                  />
                  <span className="text-sm text-gray-500">
                    Cash payments only
                  </span>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="paymentNotes">Payment Notes (Optional)</Label>
                <Textarea
                  id="paymentNotes"
                  placeholder="Additional notes about the payment..."
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={handlePaymentDialogClose}>
              Cancel
            </Button>
            <Button onClick={confirmPayment} disabled={!paymentAmount}>
              {selectedFine?.id?.startsWith("pending_")
                ? "Create Fine & Process Payment"
                : "Process Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Waive Fine Dialog */}
      <AlertDialog open={isWaiveDialogOpen} onOpenChange={setIsWaiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Waive Fine</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to waive this fine? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="waiveReason">Reason for Waiving Fine</Label>
            <Select value={waiveReason} onValueChange={setWaiveReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select reason" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Medical Emergency">
                  Medical Emergency
                </SelectItem>
                <SelectItem value="Family Emergency">
                  Family Emergency
                </SelectItem>
                <SelectItem value="Financial Hardship">
                  Financial Hardship
                </SelectItem>
                <SelectItem value="Transportation Issues">
                  Transportation Issues
                </SelectItem>
                <SelectItem value="Academic Pressure">
                  Academic Pressure
                </SelectItem>
                <SelectItem value="Library System Error">
                  Library System Error
                </SelectItem>
                <SelectItem value="Administrative Error">
                  Administrative Error
                </SelectItem>
                <SelectItem value="First Time Offense">
                  First Time Offense
                </SelectItem>
                <SelectItem value="Good Academic Standing">
                  Good Academic Standing
                </SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setWaiveReason("")}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmWaive}>
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Waive Dialog */}
      <AlertDialog
        open={isConfirmWaiveOpen}
        onOpenChange={setIsConfirmWaiveOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Fine Waiver</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to waive this fine? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsConfirmWaiveOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                handleWaiveFine();
                setIsConfirmWaiveOpen(false);
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Confirm Waiver
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Fine Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={handleEditDialogClose}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {selectedFine?.id?.startsWith("pending_")
                ? "Create Fine"
                : "Edit Fine"}
            </DialogTitle>
            <DialogDescription>
              {selectedFine?.id?.startsWith("pending_")
                ? `Create fine for overdue book "${selectedFine?.bookTitle}"`
                : `Update fine information for ${selectedFine?.borrowerName}`}
            </DialogDescription>
          </DialogHeader>

          {selectedFine && (
            <div className="space-y-4">
              {selectedFine.id?.startsWith("pending_") ? (
                // Fine Creation View
                <div className="grid gap-2">
                  <Label>Fine Details</Label>
                  <div className="text-sm space-y-1 p-3 bg-gray-50 rounded">
                    <div>
                      <strong>Borrower:</strong> {selectedFine.borrowerName}
                    </div>
                    <div>
                      <strong>Book:</strong> {selectedFine.bookTitle}
                    </div>
                    <div>
                      <strong>Fine Type:</strong> {selectedFine.fineType}
                    </div>
                    <div>
                      <strong>Days Overdue:</strong> {selectedFine.daysOverdue}
                    </div>
                    <div>
                      <strong>Fine Amount:</strong> ₱
                      {selectedFine.fineAmount.toFixed(2)}
                    </div>
                    <div>
                      <strong>Initial Condition:</strong>{" "}
                      {selectedFine.initialCondition}
                    </div>
                  </div>
                </div>
              ) : (
                // Fine Edit View
                <div className="grid gap-2">
                  <Label>Fine Details</Label>
                  <div className="text-sm space-y-1 p-3 bg-gray-50 rounded">
                    <div>
                      <strong>Fine ID:</strong> {selectedFine.id}
                    </div>
                    <div>
                      <strong>Book:</strong> {selectedFine.bookTitle}
                    </div>
                    <div>
                      <strong>Type:</strong> {selectedFine.fineType}
                    </div>
                  </div>
                </div>
              )}

              {!selectedFine.id?.startsWith("pending_") && (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="editFineAmount">Fine Amount</Label>
                    <Input
                      id="editFineAmount"
                      type="number"
                      placeholder="0.00"
                      value={editFineAmount}
                      onChange={(e) => setEditFineAmount(e.target.value)}
                      step="0.01"
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="editFineNotes">Notes</Label>
                    <Textarea
                      id="editFineNotes"
                      placeholder="Additional notes about the fine..."
                      value={editFineNotes}
                      onChange={(e) => setEditFineNotes(e.target.value)}
                      rows={3}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={handleEditDialogClose}>
              Cancel
            </Button>
            <Button
              onClick={
                selectedFine?.id?.startsWith("pending_")
                  ? handleCreateFine
                  : confirmEdit
              }
              className={
                selectedFine?.id?.startsWith("pending_")
                  ? "bg-green-600 hover:bg-green-700"
                  : ""
              }
            >
              {selectedFine?.id?.startsWith("pending_")
                ? "Create Fine"
                : "Continue"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Edit Dialog */}
      <AlertDialog open={isConfirmEditOpen} onOpenChange={setIsConfirmEditOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Fine Update</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to update this fine? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsConfirmEditOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                handleEditFine();
                setIsConfirmEditOpen(false);
              }}
            >
              Confirm Update
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Statement of Account Dialog */}
      <Dialog
        open={isStatementDialogOpen}
        onOpenChange={setIsStatementDialogOpen}
      >
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              Statement of Account
            </DialogTitle>
            <DialogDescription>
              Generate statement for borrower to pay at cashier
            </DialogDescription>
          </DialogHeader>

          {statementFine && (
            <div className="space-y-6 py-4">
              {/* Header */}
              <div className="text-center border-b pb-4">
                <h2 className="text-2xl font-bold text-gray-900">
                  LIBRARY FINE STATEMENT
                </h2>
                <p className="text-gray-600">
                  Please pay this amount to the cashier
                </p>
                <p className="text-sm text-gray-500">
                  Date: {new Date().toLocaleDateString()}
                </p>
              </div>

              {/* Borrower Information */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">
                  Borrower Information
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-blue-700">Name:</span>
                    <span className="ml-2 font-medium">
                      {statementFine.borrowerName}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">ID:</span>
                    <span className="ml-2 font-medium">
                      {statementFine.borrowerId}
                    </span>
                  </div>
                </div>
              </div>

              {/* Fine Details */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Fine Details
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Fine ID:</span>
                    <span className="font-medium">{statementFine.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Book Title:</span>
                    <span className="font-medium">
                      {statementFine.bookTitle}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Fine Type:</span>
                    <span className="font-medium">
                      {statementFine.fineType}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Date Issued:</span>
                    <span className="font-medium">
                      {statementFine.dateIssued}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Amount */}
              <div className="bg-red-50 p-4 rounded-lg border-2 border-red-200">
                <h3 className="font-bold text-red-900 mb-2 text-center">
                  AMOUNT TO PAY
                </h3>
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-600">
                    ₱{statementFine.amountDue.toFixed(2)}
                  </div>
                  <p className="text-sm text-red-700 mt-1">
                    Please pay this amount to the cashier
                  </p>
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <h3 className="font-semibold text-yellow-900 mb-2">
                  Payment Instructions
                </h3>
                <ol className="text-sm text-yellow-800 space-y-1">
                  <li>1. Take this statement to the cashier</li>
                  <li>2. Pay the amount shown above</li>
                  <li>3. Get a receipt from the cashier</li>
                  <li>4. Return to the library with the receipt</li>
                  <li>5. Show the receipt to the librarian for confirmation</li>
                </ol>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsStatementDialogOpen(false)}
            >
              Close
            </Button>
            <Button
              onClick={() => {
                window.print();
                setIsStatementDialogOpen(false);
              }}
            >
              <Printer className="w-4 h-4 mr-2" />
              Print Statement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Confirmation Dialog */}
      <Dialog
        open={isConfirmPaymentDialogOpen}
        onOpenChange={setIsConfirmPaymentDialogOpen}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Confirm Payment</DialogTitle>
            <DialogDescription>
              Confirm payment with cashier receipt
            </DialogDescription>
          </DialogHeader>

          {selectedFine && (
            <div className="space-y-4">
              <div className="grid gap-2">
                <Label>Fine Details</Label>
                <div className="text-sm space-y-1 p-3 bg-gray-50 rounded">
                  <div>
                    <strong>Borrower:</strong> {selectedFine.borrowerName}
                  </div>
                  <div>
                    <strong>Book:</strong> {selectedFine.bookTitle}
                  </div>
                  <div>
                    <strong>Amount Due:</strong> ₱
                    {selectedFine.amountDue.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="receiptNumber">Cashier Receipt Number</Label>
                <Input
                  id="receiptNumber"
                  placeholder="Enter receipt number from cashier"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                />
                <p className="text-xs text-gray-500">
                  Enter the receipt number provided by the cashier after payment
                </p>
              </div>

              <div className="bg-green-50 p-3 rounded border border-green-200">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-green-800 font-medium">
                    Payment will be marked as completed once confirmed
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsConfirmPaymentDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handlePaymentConfirmation}
              disabled={!receiptNumber.trim()}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Confirm Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
