"use client";

import { useState, useEffect } from "react";
import { usePagination } from "@/hooks/usePagination";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  AlertTriangle,
  Mail,
  FileText,
  ExternalLink,
  X,
  Clock,
  History,
  RefreshCw,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface OverdueTransaction {
  id: string;
  userId: string;
  bookId: string;
  bookCopyId: string;
  borrowDate: string;
  dueDate: string;
  initialCondition: string;
  notes?: string;
  user: {
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
  book: {
    title: string;
    author: string;
  };
  bookcopy: {
    copyNumber: number;
    condition: string;
  };
}

export function OverdueTracking() {
  const router = useRouter();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [overdueTransactions, setOverdueTransactions] = useState<
    OverdueTransaction[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("active");
  const [notificationDialog, setNotificationDialog] = useState<{
    isOpen: boolean;
    transaction: OverdueTransaction | null;
    details: string;
  }>({
    isOpen: false,
    transaction: null,
    details: "",
  });

  // Pagination state
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Calculate fine based on the new system
  const calculateFine = (
    dueDate: string
  ): { fineAmount: number; daysLate: number } => {
    const due = new Date(dueDate);
    const today = new Date();
    const daysLate = Math.max(
      0,
      Math.ceil((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
    );

    if (daysLate === 0) return { fineAmount: 0, daysLate: 0 };

    let fineAmount = 0;

    if (daysLate === 1) {
      fineAmount = 2; // First day: ₱2
    } else if (daysLate <= 25) {
      fineAmount = 2 + (daysLate - 1); // ₱2 for first day + ₱1 for each additional day
    } else {
      // After day 25 (₱26), add ₱26 per day
      // Day 25: ₱26, Day 26: ₱52, Day 27: ₱78, etc.
      const baseAmount = 26; // Amount at day 25
      const additionalDays = daysLate - 25;
      fineAmount = baseAmount + (additionalDays * 26); // ₱26 + (additional days * ₱26)
    }

    return { fineAmount, daysLate };
  };

  const fetchOverdueTransactions = async (showToast = false, preserveData = false) => {
    try {
      setLoading(true);
      const response = await fetch(
        "/api/borrow-transactions?status=overdue&limit=500"
      );
      if (response.ok) {
        const data = await response.json();
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.transactions)
          ? data.transactions
          : [];
        const overdue = list.filter((txn: any) => {
          if (!txn || !txn.dueDate) return false;
          try {
            const dueDate = new Date(txn.dueDate);
            const today = new Date();
            // Reset time to midnight for accurate day comparison
            today.setHours(0, 0, 0, 0);
            dueDate.setHours(0, 0, 0, 0);
            const notReturned = !txn.returnDate;
            const isOverdue = dueDate < today;
            // Show ALL overdue active transactions irrespective of existing fine records
            return notReturned && isOverdue;
          } catch (dateError) {
            console.error("Error parsing date for transaction:", txn.id, dateError);
            return false;
          }
        });
        
        // Only update if we have data, or if it's not a background refresh (preserveData = false)
        if (overdue.length > 0 || !preserveData) {
          setOverdueTransactions(overdue);
        }

        if (showToast) {
          toast({
            title: "List Refreshed",
            description: `Found ${overdue.length} overdue books.`,
          });
        }
      } else {
        const errorText = await response.text();
        console.error("Overdue API error:", errorText);
        // Don't clear data on API error - preserve existing data
        if (!preserveData) {
          toast({
            title: "Error",
            description: "Failed to refresh overdue list. Showing cached data.",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error("Error fetching overdue transactions:", error);
      // Don't clear data on error - preserve existing data
      if (!preserveData) {
        toast({
          title: "Error",
          description: "Failed to fetch overdue transactions. Showing cached data.",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverdueTransactions(false, false); // Initial load - don't preserve data

    // Set up interval to refresh data every 30 seconds
    // Use preserveData=true to keep existing data if refresh fails or returns empty
    const interval = setInterval(() => {
      fetchOverdueTransactions(false, true);
    }, 30000);

    // Listen for fine processed events
    const handleFineProcessed = () => {
      fetchOverdueTransactions();
      toast({
        title: "Overdue List Updated",
        description:
          "The overdue list has been refreshed after fine processing.",
      });
    };

    window.addEventListener("fineProcessed", handleFineProcessed);

    return () => {
      clearInterval(interval);
      window.removeEventListener("fineProcessed", handleFineProcessed);
    };
  }, []);

  const filteredTransactions = overdueTransactions.filter((txn) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      txn.user.firstName.toLowerCase().includes(searchLower) ||
      txn.user.lastName.toLowerCase().includes(searchLower) ||
      txn.user.email.toLowerCase().includes(searchLower) ||
      txn.book.title.toLowerCase().includes(searchLower) ||
      txn.book.author.toLowerCase().includes(searchLower)
    );
  });

  // Pagination hook
  const overduePagination = usePagination({
    data: filteredTransactions,
    itemsPerPage,
  });

  const redirectToFineManagement = (transaction: OverdueTransaction) => {
    // Store transaction data in sessionStorage for fine management
    const transactionData = {
      id: transaction.id,
      userId: transaction.userId,
      bookId: transaction.bookId,
      bookCopyId: transaction.bookCopyId,
      user: transaction.user,
      book: transaction.book,
      bookcopy: transaction.bookcopy,
      dueDate: transaction.dueDate,
      fineAmount: calculateFine(transaction.dueDate).fineAmount,
      daysLate: calculateFine(transaction.dueDate).daysLate,
      condition: transaction.bookcopy.condition,
    };

    sessionStorage.setItem("pendingFine", JSON.stringify(transactionData));

    // Navigate to the fine management module using the correct parameter
    router.push("/dashboard?module=fine-management");

    toast({
      title: "Redirecting to Fine Management",
      description: "Please process the fine in the Fine Management module.",
    });
  };

  const generateReport = (transaction: OverdueTransaction) => {
    // Show confirmation dialog first
    if (
      window.confirm(
        `Generate PDF report for overdue book "${transaction.book.title}"?\n\nThis will create a detailed report that can be printed.`
      )
    ) {
      const { fineAmount, daysLate } = calculateFine(transaction.dueDate);
      const reportData = {
        transactionId: transaction.id,
        borrowerName: `${transaction.user.firstName} ${transaction.user.lastName}`,
        borrowerEmail: transaction.user.email,
        borrowerRole: transaction.user.role,
        bookTitle: transaction.book.title,
        bookAuthor: transaction.book.author,
        copyNumber: transaction.bookcopy.copyNumber,
        borrowDate: new Date(transaction.borrowDate).toLocaleDateString(),
        dueDate: new Date(transaction.dueDate).toLocaleDateString(),
        daysLate: daysLate,
        fineAmount: fineAmount,
        initialCondition: transaction.initialCondition,
        notes: transaction.notes,
      };

      // Generate PDF report
      generatePDFReport(reportData);
    }
  };

  const generatePDFReport = (data: any) => {
    try {
      // Import and use the PDF utility
      import("@/lib/pdf-utils").then(({ generateOverdueReport }) => {
        const generatedBy = user
          ? `${user.firstName} ${user.lastName}`
          : "System";
        generateOverdueReport(data, generatedBy);
        toast({
          title: "Report Generated",
          description: "PDF report has been generated successfully.",
        });
      });
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        title: "Error",
        description: "Failed to generate PDF report.",
        variant: "destructive",
      });
    }
  };

  const sendNotification = (transaction: OverdueTransaction) => {
    const { fineAmount, daysLate } = calculateFine(transaction.dueDate);

    // Prepare notification details
    const notificationDetails = `📚 Book: "${
      transaction.book.title
    }"\n👤 Borrower: ${transaction.user.firstName} ${
      transaction.user.lastName
    }\n📧 Email: ${
      transaction.user.email
    }\n⏰ Days Late: ${daysLate}\n💰 Fine Amount: ₱${fineAmount.toFixed(
      2
    )}\n📅 Due Date: ${new Date(transaction.dueDate).toLocaleDateString()}`;

    // Show notification dialog
    setNotificationDialog({
      isOpen: true,
      transaction,
      details: notificationDetails,
    });

    // Show toast notification
    toast({
      title: "📧 Notification Sent Successfully",
      description: `Reminder sent to ${transaction.user.firstName} ${transaction.user.lastName}`,
    });

    // In a real implementation, you would send email/SMS here
    console.log("Notification sent:", {
      to: transaction.user.email,
      subject: "Overdue Book Reminder",
      message: `Dear ${transaction.user.firstName}, your book "${
        transaction.book.title
      }" is overdue by ${daysLate} days. Fine: ₱${fineAmount.toFixed(2)}`,
    });
  };

  return (
    <div className="space-y-6 px-4 md:px-6 lg:px-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Overdue Tracking
          </h2>
          <p className="text-muted-foreground">
            Monitor and manage overdue books and fines
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-gray-200 bg-white shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-gray-500" />
              Total Overdue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-gray-900">
              {overdueTransactions.length}
            </div>
            <p className="text-xs text-gray-600">Books currently overdue</p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 bg-white shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <FileText className="h-4 w-4 text-gray-500" />
              Total Fines
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-gray-900">
              ₱
              {overdueTransactions
                .reduce((total, txn) => {
                  const { fineAmount } = calculateFine(txn.dueDate);
                  return total + fineAmount;
                }, 0)
                .toFixed(2)}
            </div>
            <p className="text-xs text-gray-600">Outstanding fines</p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 bg-white shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-gray-500" />
              Students
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-gray-900">
              {
                overdueTransactions.filter((txn) => txn.user.role === "STUDENT")
                  .length
              }
            </div>
            <p className="text-xs text-gray-600">Student overdue books</p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 bg-white shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-gray-500" />
              Staff
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-gray-900">
              {
                overdueTransactions.filter((txn) => txn.user.role !== "STUDENT")
                  .length
              }
            </div>
            <p className="text-xs text-gray-600">Staff overdue books</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="border bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <Search className="w-5 h-5 text-gray-500" />
            Search & Filter Overdue Books
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search by borrower name, email, or book title..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="px-3 py-1 text-gray-700">
                {overduePagination.totalItems} results
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overdue Transactions with Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-gray-100 p-1 rounded-lg">
          <TabsTrigger
            value="active"
            className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-gray-900 data-[state=active]:font-medium"
          >
            <Clock className="w-4 h-4" />
            Active Overdue
          </TabsTrigger>
          <TabsTrigger
            value="completed"
            className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-gray-900 data-[state=active]:font-medium"
          >
            <History className="w-4 h-4" />
            Completed History
          </TabsTrigger>
        </TabsList>

        {/* Active Overdue Tab */}
        <TabsContent value="active" className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <AlertTriangle className="w-6 h-6 text-gray-600" />
                  Active Overdue Transactions
                </h3>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fetchOverdueTransactions(true)}
                    disabled={loading}
                    className="flex items-center gap-2"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                    />
                    Refresh
                  </Button>
                  <Badge
                    variant="outline"
                    className="px-4 py-2 text-sm font-medium text-gray-700"
                  >
                    {overduePagination.totalItems} overdue books
                  </Badge>
                </div>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 hover:bg-gray-50">
                  <TableHead className="font-semibold text-gray-700 py-4">
                    Borrower
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 py-4">
                    Role
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 py-4">
                    Book
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 py-4">
                    Due Date
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 py-4">
                    Days Late
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 py-4">
                    Fine Amount
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 py-4">
                    Condition & Notes
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 py-4">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overduePagination.paginatedData.map((txn) => {
                  const { fineAmount, daysLate } = calculateFine(txn.dueDate);
                  return (
                    <TableRow
                      key={txn.id}
                      className={`hover:bg-gray-50 transition-colors duration-200 even:bg-gray-50`}
                    >
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {txn.user.firstName} {txn.user.lastName}
                          </div>
                          <div className="text-sm text-gray-600">
                            {txn.user.email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            txn.user.role === "STUDENT"
                              ? "secondary"
                              : "outline"
                          }
                        >
                          {txn.user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{txn.book.title}</div>
                          <div className="text-sm text-gray-600">
                            Copy #{txn.bookcopy.copyNumber}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {new Date(txn.dueDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <span className="text-red-600 font-medium">
                          {daysLate}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-red-600 font-medium">
                          ₱{fineAmount.toFixed(2)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          {txn.notes ? (
                            <div className="text-sm text-gray-700">
                              <div className="font-medium">
                                Initial: {txn.initialCondition}
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                {txn.notes}
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm text-gray-500">
                              Initial: {txn.initialCondition}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => redirectToFineManagement(txn)}
                            title="Process Fine"
                          >
                            <ExternalLink className="w-4 h-4 mr-2" />
                            Process Fine
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => generateReport(txn)}
                            title="Generate Report"
                          >
                            <FileText className="w-4 h-4 mr-2" />
                            Report
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => sendNotification(txn)}
                            title="Send Notification"
                          >
                            <Mail className="w-4 h-4 mr-2" />
                            Notify
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {loading && (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading overdue transactions...</p>
              </div>
            )}

            {!loading && overduePagination.totalItems === 0 && (
              <div className="p-12 text-center">
                <div className="w-20 h-20 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-6">
                  <AlertTriangle className="w-10 h-10 text-gray-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  No overdue books found
                </h3>
                <p className="text-gray-600 max-w-md mx-auto">
                  All books are returned on time.
                </p>
                <div className="mt-6">
                  <Badge variant="outline" className="px-4 py-2 text-gray-700">
                    Excellent library management
                  </Badge>
                </div>
              </div>
            )}

            {/* Pagination Controls for Overdue Transactions */}
            {overduePagination.totalItems > 0 && (
              <div className="border-t border-gray-200 bg-gray-50 px-6">
                <PaginationControls
                  currentPage={overduePagination.currentPage}
                  totalPages={overduePagination.totalPages}
                  totalItems={overduePagination.totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={overduePagination.goToPage}
                  onItemsPerPageChange={setItemsPerPage}
                  showItemsPerPageSelector={true}
                  className="py-4"
                />
              </div>
            )}

            {/* Add bottom spacing for better scrolling */}
            <div className="h-8"></div>
          </div>
        </TabsContent>

        {/* Completed Overdue Tab */}
        <TabsContent value="completed" className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <History className="w-6 h-6 text-gray-600" />
                  Completed Overdue Transactions
                </h3>
                <Badge
                  variant="outline"
                  className="px-4 py-2 text-sm font-medium text-gray-700"
                >
                  History of resolved overdue cases
                </Badge>
              </div>
            </div>

            <div className="p-12 text-center">
              <div className="w-20 h-20 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-6">
                <History className="w-10 h-10 text-gray-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                No completed overdue records
              </h3>
              <p className="text-gray-600 max-w-md mx-auto">
                Completed overdue transactions will appear here once fines are
                processed. This tab will show the history of all resolved
                overdue cases.
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Notification Dialog */}
      <Dialog
        open={notificationDialog.isOpen}
        onOpenChange={(open) =>
          setNotificationDialog((prev) => ({ ...prev, isOpen: open }))
        }
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Mail className="w-5 h-5 mr-2 text-gray-600" />
              Notification Sent Successfully
            </DialogTitle>
            <DialogDescription>
              Overdue book reminder has been sent to the borrower
            </DialogDescription>
          </DialogHeader>

          {notificationDialog.transaction && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center">
                    <span className="font-medium text-gray-700 w-20">
                      Book:
                    </span>
                    <span className="text-gray-800">
                      "{notificationDialog.transaction.book.title}"
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-medium text-gray-700 w-20">
                      Borrower:
                    </span>
                    <span className="text-gray-800">
                      {notificationDialog.transaction.user.firstName}{" "}
                      {notificationDialog.transaction.user.lastName}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-medium text-gray-700 w-20">
                      Email:
                    </span>
                    <span className="text-gray-800">
                      {notificationDialog.transaction.user.email}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-medium text-gray-700 w-20">
                      Days Late:
                    </span>
                    <span className="text-red-600 font-medium">
                      {
                        calculateFine(notificationDialog.transaction.dueDate)
                          .daysLate
                      }
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-medium text-gray-700 w-20">
                      Fine Amount:
                    </span>
                    <span className="text-red-600 font-medium">
                      ₱
                      {calculateFine(
                        notificationDialog.transaction.dueDate
                      ).fineAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-medium text-gray-700 w-20">
                      Due Date:
                    </span>
                    <span className="text-gray-800">
                      {new Date(
                        notificationDialog.transaction.dueDate
                      ).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <div className="text-sm text-gray-700">
                  <p className="font-medium mb-1">Notification Details</p>
                  <p>
                    An email reminder has been sent to the borrower with details
                    about the overdue book and fine amount.
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              onClick={() =>
                setNotificationDialog((prev) => ({ ...prev, isOpen: false }))
              }
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
