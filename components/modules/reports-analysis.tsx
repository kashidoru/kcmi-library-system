"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Download,
  BarChart3,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  BookOpen,
  Users,
  Calendar,
  RefreshCw,
  Clock,
  PieChart,
  Filter,
} from "lucide-react";

import { Chart } from "@/components/ui/chart";
import { generateReportsAnalysisPDF } from "@/lib/pdf-utils";
import { useAuth } from "@/components/auth/auth-context";

export function ReportsAnalysis({
  initialReport,
}: { initialReport?: string } = {}) {
  const { user } = useAuth();
  const [selectedReport, setSelectedReport] = useState("total-borrowed");
  const [dateRange, setDateRange] = useState("current-semester");
  // New: inclusive year range filtering for all reports
  const currentYear = new Date().getFullYear();
  const [fromYear, setFromYear] = useState<number | undefined>(undefined);
  const [toYear, setToYear] = useState<number | undefined>(undefined);
  const [fromMonth, setFromMonth] = useState<number | undefined>(undefined);
  const [toMonth, setToMonth] = useState<number | undefined>(undefined);
  const [filtersApplied, setFiltersApplied] = useState(false);
  const [selectedLostDamagedReport, setSelectedLostDamagedReport] =
    useState<any>(null);
  const [fineAmount, setFineAmount] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [errorDialog, setErrorDialog] = useState<{
    open: boolean;
    message: string;
  }>({ open: false, message: "" });
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [analyticsData, setAnalyticsData] = useState<any>(null);

  // Sync selected report with sidebar selection via session storage
  useEffect(() => {
    try {
      const fromSidebar = sessionStorage.getItem("reports:selected");
      if (fromSidebar) {
        setSelectedReport(fromSidebar);
        return;
      }
    } catch {}
    // Fallback: derive from URL hash or initial load via sidebar active key
    const hash =
      typeof window !== "undefined"
        ? window.location.hash.replace("#", "")
        : "";
    if (hash) setSelectedReport(hash);
  }, []);

  useEffect(() => {
    if (initialReport && initialReport !== selectedReport) {
      setSelectedReport(initialReport);
      try {
        sessionStorage.setItem("reports:selected", initialReport);
      } catch {}
    }
  }, [initialReport]);

  useEffect(() => {
    try {
      sessionStorage.setItem("reports:selected", selectedReport);
    } catch {}
  }, [selectedReport]);

  // Ensure reportData is always an array to prevent map/filter errors
  const safeReportData = Array.isArray(reportData) ? reportData : [];

  // Extract a usable Date from common record fields
  const extractDate = (item: any): Date | null => {
    if (!item || typeof item !== "object") return null;
    const keys = [
      "borrowDate",
      "returnDate",
      "dueDate",
      "reservationDate",
      "reportDate",
      "dateIssued",
      "changeDate",
      "created_at",
      "createdAt",
      "updated_at",
      "updatedAt",
      "date",
    ];
    for (const k of keys) {
      const v = item[k];
      if (!v) continue;
      const d = new Date(v);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  // Apply client-side year and month range filtering (only when filters are applied)
  const filteredReportData = safeReportData.filter((row: any) => {
    if (!filtersApplied) return true; // Don't filter if filters haven't been applied

    const d = extractDate(row);
    if (!d) return true;

    const y = d.getFullYear();
    const m = d.getMonth() + 1; // JavaScript months are 0-based

    // Year filtering
    if (fromYear && y < fromYear) return false;
    if (toYear && y > toYear) return false;

    // Month filtering (only if year range is specified or if we're filtering within the same year)
    if (fromMonth && toMonth) {
      if (fromYear && toYear && fromYear === toYear) {
        // Same year, check month range
        if (y === fromYear && (m < fromMonth || m > toMonth)) return false;
      } else if (!fromYear && !toYear) {
        // No year specified, check if current year and month range
        if (y === currentYear && (m < fromMonth || m > toMonth)) return false;
      }
    }

    return true;
  });

  // Debug logging for overdue fines
  if (selectedReport === "overdue-fines") {
    console.log("Safe report data length:", safeReportData.length);
    console.log("Filtered report data length:", filteredReportData.length);
    console.log("Year filters:", { fromYear, toYear });
  }

  const reportTypes = [
    {
      value: "total-borrowed",
      label: "Total Borrowed Books",
      icon: BookOpen,
      description: "Complete borrowing statistics",
    },
    {
      value: "most-borrowed",
      label: "Most Borrowed Books",
      icon: TrendingUp,
      description: "Popular book analysis",
    },
    {
      value: "unreturned",
      label: "Unreturned Books",
      icon: Clock,
      description: "Books not yet returned",
    },
    {
      value: "lost-damaged",
      label: "Lost & Damaged Books",
      icon: AlertTriangle,
      description: "Book loss and damage reports",
    },
    {
      value: "overdue-fines",
      label: "Overdue & Fine Collection",
      icon: DollarSign,
      description: "Overdue books and fines",
    },
    {
      value: "book-condition",
      label: "Book Condition History",
      icon: BarChart3,
      description: "Book condition tracking",
    },
  ];

  const dateRanges = [
    { value: "last-7-days", label: "Last 7 Days" },
    { value: "last-30-days", label: "Last 30 Days" },
    { value: "current-semester", label: "Current Semester" },
    { value: "current-year", label: "Current Year" },
  ];

  // Fetch real data based on selected report type
  const fetchReportData = async () => {
    setLoading(true);
    setReportData([]); // Clear previous data immediately
    try {
      let endpoint = "";
      let params = new URLSearchParams();

      // Add date range filter if needed
      if (dateRange && dateRange !== "current-semester") {
        params.append("dateRange", dateRange);
      }

      switch (selectedReport) {
        case "total-borrowed":
          endpoint = "/api/borrow-transactions";
          break;
        case "most-borrowed":
          endpoint = "/api/books";
          // Add borrow count calculation
          params.append("includeBorrowCount", "true");
          break;
        case "unreturned":
          endpoint = "/api/borrow-transactions";
          params.append("status", "active");
          break;
        case "lost-damaged":
          endpoint = "/api/lost-damaged-reports";
          break;
        case "overdue-fines":
          endpoint = "/api/overdue-fines";
          break;
        case "book-condition":
          endpoint = "/api/book-condition-history";
          break;
        default:
          endpoint = "/api/borrow-transactions";
      }

      const url = params.toString()
        ? `${endpoint}?${params.toString()}`
        : endpoint;
      console.log(`Fetching data from: ${url}`);
      console.log(`Selected report type: ${selectedReport}`);

      const response = await fetch(url);

      if (response.ok) {
        const data = await response.json();

        // Handle different response structures based on endpoint
        let normalized = [];
        if (endpoint.includes("borrow-transactions")) {
          // Handle borrow transactions response
          if (data?.transactions && Array.isArray(data.transactions)) {
            normalized = data.transactions;
          } else if (Array.isArray(data)) {
            normalized = data;
          } else {
            console.warn(
              "Unexpected borrow transactions data structure:",
              data
            );
            normalized = [];
          }
        } else if (endpoint.includes("books")) {
          // Handle books response
          if (data?.data?.books && Array.isArray(data.data.books)) {
            normalized = data.data.books;
          } else if (data?.books && Array.isArray(data.books)) {
            normalized = data.books;
          } else if (Array.isArray(data)) {
            normalized = data;
          } else {
            console.warn("Unexpected books data structure:", data);
            normalized = [];
          }
        } else {
          // Handle other endpoints (fines, lost-damaged, etc.)
          if (data?.data && Array.isArray(data.data)) {
            normalized = data.data;
          } else if (Array.isArray(data)) {
            normalized = data;
          } else {
            console.warn("Unexpected data structure:", data);
            normalized = [];
          }
        }

        console.log(`Received data for ${selectedReport}:`, normalized);
        console.log(`Data length: ${normalized.length}`);
        if (selectedReport === "overdue-fines") {
          console.log("Overdue fines data details:", normalized);
          console.log("First fine record:", normalized[0]);
          console.log(
            "Fine record keys:",
            normalized[0] ? Object.keys(normalized[0]) : "No records"
          );
        }
        setReportData(normalized);
      } else {
        const errorText = await response.text();
        console.error(
          `Failed to fetch data from ${endpoint}:`,
          response.status,
          errorText
        );
        setReportData([]);
        setAnalyticsData(null);
      }
    } catch (error) {
      console.error("Error fetching report data:", error);
      setReportData([]);
      setAnalyticsData(null);
    } finally {
      setLoading(false);
    }
  };

  // Recompute analytics whenever data or year range changes
  useEffect(() => {
    if (!Array.isArray(safeReportData)) return;
    generateAnalytics(filteredReportData, selectedReport);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReport, fromYear, toYear, reportData]);

  // Generate analytics from the data
  const generateAnalytics = (data: any, reportType: string) => {
    if (!data || data.length === 0) {
      setAnalyticsData(null);
      return;
    }

    let analytics: any = {};

    switch (reportType) {
      case "total-borrowed":
        analytics = {
          totalBorrows: data.length,
          activeBorrows: data.filter((item: any) => item.status === "ACTIVE")
            .length,
          returnedBooks: data.filter((item: any) => item.status === "RETURNED")
            .length,
          overdueBooks: data.filter((item: any) => {
            if (item.status !== "ACTIVE") return false;
            const dueDate = new Date(item.dueDate);
            const today = new Date();
            return dueDate < today;
          }).length,
          monthlyTrend: getMonthlyTrend(data, "borrowDate"),
        };
        break;

      case "most-borrowed":
        // Calculate borrow count using provided aggregate or per-copy counts
        const bookBorrowCounts = data
          .map((book: any) => {
            const aggregated = Number(book.borrowCount) || 0;
            const fromCopies =
              book.copies?.reduce((total: number, copy: any) => {
                const countFromCopy =
                  copy._count?.borrowtransaction ??
                  (Array.isArray(copy.borrowtransaction)
                    ? copy.borrowtransaction.length
                    : 0);
                return total + countFromCopy;
              }, 0) || 0;
            const borrowCount = aggregated || fromCopies;
            return { ...book, borrowCount };
          })
          .sort((a: any, b: any) => b.borrowCount - a.borrowCount);

        analytics = {
          totalBooks: data.length,
          averageBorrowsPerBook: Math.round(
            bookBorrowCounts.reduce(
              (acc: number, book: any) => acc + book.borrowCount,
              0
            ) / data.length
          ),
          topBook: bookBorrowCounts[0] || null,
          categoryDistribution: getCategoryDistribution(data),
          monthlyTrend: getMonthlyTrend(data, "dateAdded"),
        };
        break;

      case "unreturned":
        const activeItems = data.filter(
          (item: any) => item.status === "ACTIVE"
        );
        const overdueItems = activeItems.filter((item: any) => {
          const dueDate = new Date(item.dueDate);
          const today = new Date();
          return dueDate < today;
        });
        const recentlyBorrowedItems = activeItems.filter((item: any) => {
          const dueDate = new Date(item.dueDate);
          const today = new Date();
          return dueDate >= today;
        });

        // Calculate total fine amount for overdue items
        const totalFineAmount = overdueItems.reduce(
          (acc: number, item: any) => {
            const dueDate = new Date(item.dueDate);
            const today = new Date();
            const daysOverdue = Math.ceil(
              (today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)
            );

            // Calculate fine amount according to KCMI rules
            let fineAmount = 0;
            if (daysOverdue > 0) {
              if (daysOverdue <= 25) {
                // Days 1-25: ₱2 first day, ₱1 each additional day
                fineAmount = 2 + (daysOverdue - 1);
              } else {
                // Day 26 onwards: ₱25 per day (accumulating)
                const baseFine = 2 + 24; // ₱2 + 24 days × ₱1 = ₱26
                const additionalDays = daysOverdue - 25;
                const additionalFine = additionalDays * 25; // ₱25 per additional day
                fineAmount = baseFine + additionalFine;
              }
            }

            return acc + fineAmount;
          },
          0
        );

        analytics = {
          totalUnreturned: activeItems.length,
          overdueBooks: overdueItems.length,
          recentlyBorrowed: recentlyBorrowedItems.length,
          totalFineAmount: totalFineAmount,
          monthlyTrend: getMonthlyTrend(data, "borrowDate"),
        };
        break;

      case "lost-damaged":
        analytics = {
          totalReports: data.length,
          pendingReports: data.filter(
            (report: any) => report.status === "PENDING"
          ).length,
          onProcessReports: data.filter(
            (report: any) =>
              report.status === "RESOLVED" &&
              report.resolutionType === "FINE_PAID"
          ).length,
          resolvedReports: data.filter(
            (report: any) =>
              report.status === "RESOLVED" &&
              report.resolutionType !== "FINE_PAID"
          ).length,
          totalReplacementCost: data.reduce(
            (acc: number, report: any) =>
              acc + (Number(report.replacementCost || report.fineAmount) || 0),
            0
          ),
          monthlyTrend: getMonthlyTrend(data, "reportDate"),
        };
        break;

      case "overdue-fines":
        analytics = {
          totalFines: data.length,
          totalAmount: data.reduce(
            (acc: number, fine: any) =>
              acc + (Number(fine.amount || fine.amountDue) || 0),
            0
          ),
          paidFines: data.filter((fine: any) => fine.status === "PAID").length,
          unpaidFines: data.filter((fine: any) => fine.status === "UNPAID")
            .length,
          monthlyTrend: getMonthlyTrend(data, "dateIssued"),
        };
        break;

      case "book-condition":
        analytics = {
          totalRecords: data.length,
          excellentCondition: data.filter(
            (record: any) => record.newCondition === "EXCELLENT"
          ).length,
          goodCondition: data.filter(
            (record: any) => record.newCondition === "GOOD"
          ).length,
          fairCondition: data.filter(
            (record: any) => record.newCondition === "FAIR"
          ).length,
          poorCondition: data.filter(
            (record: any) => record.newCondition === "POOR"
          ).length,
          monthlyTrend: getMonthlyTrend(data, "changeDate"),
        };
        break;
    }

    setAnalyticsData(analytics);
  };

  // Analytics calculation functions
  const getMonthlyTrend = (data: any[], dateField: string) => {
    const monthlyData: { [key: string]: number } = {};

    data.forEach((item: any) => {
      const date = new Date(item[dateField]);
      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;
      monthlyData[monthKey] = (monthlyData[monthKey] || 0) + 1;
    });

    return Object.entries(monthlyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6); // Last 6 months
  };

  const getCategoryDistribution = (data: any[]) => {
    const distribution: { [key: string]: number } = {};

    data.forEach((book: any) => {
      const category = book.category || "Uncategorized";
      distribution[category] = (distribution[category] || 0) + 1;
    });

    return distribution;
  };

  const isOverdue = (borrowDate: string) => {
    const borrow = new Date(borrowDate);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - borrow.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 14; // Assuming 14 days loan period
  };

  // Auto-fetch data when report type changes
  useEffect(() => {
    fetchReportData();
  }, [selectedReport, dateRange]);

  // Manual filter application
  const applyFilters = () => {
    setFiltersApplied(true);
    fetchReportData();
  };

  const clearFilters = () => {
    setFiltersApplied(false);
    setFromYear(undefined);
    setToYear(undefined);
    setFromMonth(undefined);
    setToMonth(undefined);
    setDateRange("current-semester");
    setReportData([]);
    setAnalyticsData(null);
  };

  const handleProcessPayment = async () => {
    if (!fineAmount.trim()) {
      alert("Please enter a fine amount.");
      return;
    }

    try {
      const response = await fetch(
        `/api/lost-damaged-reports/${selectedLostDamagedReport.id}/process-payment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fineAmount: parseFloat(fineAmount),
            librarianId: "current_librarian",
            notes: paymentNotes,
          }),
        }
      );

      if (response.ok) {
        alert("Fine has been set successfully!");
        setShowPaymentDialog(false);
        setSelectedLostDamagedReport(null);
        setFineAmount("");
        setPaymentNotes("");
        fetchReportData();
      } else {
        throw new Error("Failed to process payment");
      }
    } catch (error) {
      console.error("Error processing payment:", error);
      alert("Failed to process payment. Please try again.");
    }
  };

  const exportReport = () => {
    try {
      const dataArray = Array.isArray(reportData)
        ? reportData
        : reportData?.data || [];
      const generatedBy = user
        ? `${user.firstName} ${user.lastName}`
        : "System";

      // Create a more descriptive date range string
      let dateRangeString = "";
      if (filtersApplied) {
        if (fromYear || toYear) {
          const fromYearStr = fromYear ? fromYear.toString() : "All";
          const toYearStr = toYear ? toYear.toString() : "All";
          dateRangeString = `Years: ${fromYearStr} - ${toYearStr}`;

          if (fromMonth && toMonth) {
            const fromMonthStr = new Date(0, fromMonth - 1).toLocaleString(
              "default",
              { month: "long" }
            );
            const toMonthStr = new Date(0, toMonth - 1).toLocaleString(
              "default",
              { month: "long" }
            );
            if (fromYear === toYear) {
              dateRangeString = `Year ${fromYearStr}: ${fromMonthStr} - ${toMonthStr}`;
            } else {
              dateRangeString += ` (Months: ${fromMonthStr} - ${toMonthStr})`;
            }
          }
        } else {
          dateRangeString = `Quick Range: ${dateRange}`;
        }
      } else {
        dateRangeString = "All Data (No filters applied)";
      }

      generateReportsAnalysisPDF(selectedReport, {
        data: filteredReportData,
        analytics: analyticsData,
        dateRange: dateRangeString,
        generatedBy,
      });
    } catch (err) {
      console.error("Failed to export report:", err);
      setErrorDialog({
        open: true,
        message:
          err instanceof Error
            ? err.message
            : "Failed to export report. Please try again.",
      });
    }
  };

  const renderAnalytics = () => {
    if (!analyticsData) return null;

    switch (selectedReport) {
      case "total-borrowed":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Borrows
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.totalBorrows}
                </div>
                <p className="text-xs text-gray-500">All time</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Active Borrows
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.activeBorrows}
                </div>
                <p className="text-xs text-gray-500">Currently borrowed</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Returned Books
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.returnedBooks}
                </div>
                <p className="text-xs text-gray-500">Successfully returned</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Overdue Books
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.overdueBooks}
                </div>
                <p className="text-xs text-gray-500">Past due date</p>
              </CardContent>
            </Card>
          </div>
        );

      case "most-borrowed":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Books
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.totalBooks}
                </div>
                <p className="text-xs text-gray-500">In collection</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Average Borrows
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.averageBorrowsPerBook}
                </div>
                <p className="text-xs text-gray-500">Per book</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Top Book
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.topBook?.borrowCount || 0}
                </div>
                <p className="text-xs text-gray-500">
                  {analyticsData.topBook?.title || "No data"}
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Categories
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {Object.keys(analyticsData.categoryDistribution || {}).length}
                </div>
                <p className="text-xs text-gray-500">Different categories</p>
              </CardContent>
            </Card>
          </div>
        );

      case "unreturned":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Unreturned
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.totalUnreturned}
                </div>
                <p className="text-xs text-gray-500">Currently borrowed</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Overdue Books
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.overdueBooks}
                </div>
                <p className="text-xs text-gray-500">Past due date</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Recently Borrowed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.recentlyBorrowed}
                </div>
                <p className="text-xs text-gray-500">Not yet due</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Fine Amount
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  ₱{analyticsData.totalFineAmount?.toFixed(2)}
                </div>
                <p className="text-xs text-gray-500">From overdue books</p>
              </CardContent>
            </Card>
          </div>
        );

      case "overdue-fines":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Fines
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.totalFines}
                </div>
                <p className="text-xs text-gray-500">All time</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-red-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Amount
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  ₱{analyticsData.totalAmount?.toFixed(2)}
                </div>
                <p className="text-xs text-gray-500">Total fine amount</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-green-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Paid Fines
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.paidFines}
                </div>
                <p className="text-xs text-gray-500">Successfully collected</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Unpaid Fines
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.unpaidFines}
                </div>
                <p className="text-xs text-gray-500">Pending collection</p>
              </CardContent>
            </Card>
          </div>
        );

      case "lost-damaged":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Reports
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.totalReports}
                </div>
                <p className="text-xs text-gray-500">All time</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-orange-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Pending Reports
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.pendingReports}
                </div>
                <p className="text-xs text-gray-500">Awaiting resolution</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  On Process
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.onProcessReports}
                </div>
                <p className="text-xs text-gray-500">
                  Fine set, waiting payment
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-red-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Cost
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  ₱{analyticsData.totalReplacementCost?.toFixed(2)}
                </div>
                <p className="text-xs text-gray-500">Replacement cost</p>
              </CardContent>
            </Card>
          </div>
        );

      case "book-condition":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Records
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.totalRecords}
                </div>
                <p className="text-xs text-gray-500">Condition changes</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Excellent
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.excellentCondition}
                </div>
                <p className="text-xs text-gray-500">
                  Books in excellent condition
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-yellow-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Good
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.goodCondition}
                </div>
                <p className="text-xs text-gray-500">Books in good condition</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-red-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Fair/Poor
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.fairCondition + analyticsData.poorCondition}
                </div>
                <p className="text-xs text-gray-500">Books needing attention</p>
              </CardContent>
            </Card>
          </div>
        );

      case "user-activity":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Total Users
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.totalUsers}
                </div>
                <p className="text-xs text-gray-500">Registered users</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-green-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Active Users
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.activeUsers}
                </div>
                <p className="text-xs text-gray-500">Currently active</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Students
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.studentUsers}
                </div>
                <p className="text-xs text-gray-500">Student accounts</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gray-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Teachers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.teacherUsers}
                </div>
                <p className="text-xs text-gray-500">Teacher accounts</p>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return null;
    }
  };

  const renderTrendChart = () => {
    if (!analyticsData || !analyticsData.monthlyTrend) return null;

    const chartData = analyticsData.monthlyTrend;
    if (chartData.length === 0) return null;

    const labels = chartData.map(([month]: [string, any]) => month);
    const values = chartData.map(([, value]: [string, any]) => value);

    return (
      <Card className="mb-6 border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-800">
            <TrendingUp className="w-5 h-5 text-gray-700" />
            Monthly Trend Analysis
          </CardTitle>
          <CardDescription className="text-gray-600">
            Data trends over the last 6 months
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Chart
            type="bar"
            className="h-64"
            data={{
              labels,
              datasets: [
                {
                  label: "Count",
                  data: values,
                  borderColor: "#111827",
                  backgroundColor: "rgba(17,24,39,0.75)",
                  borderWidth: 1,
                  barThickness: 24,
                  hoverBackgroundColor: "rgba(17,24,39,0.9)",
                },
              ],
            }}
            options={{
              plugins: {
                legend: { display: false },
                tooltip: { enabled: true },
              },
              scales: {
                x: {
                  grid: { color: "#e5e7eb" },
                  ticks: { color: "#374151" },
                },
                y: {
                  grid: { color: "#e5e7eb" },
                  ticks: { color: "#374151" },
                  beginAtZero: true,
                  precision: 0,
                },
              },
            }}
          />
        </CardContent>
      </Card>
    );
  };

  // New chart components
  const renderCategoryDistributionChart = () => {
    if (!analyticsData?.categoryDistribution) return null;

    const categories = Object.entries(
      (analyticsData.categoryDistribution || {}) as Record<string, number>
    ).map(([key, value]) => [key, Number(value)]) as [string, number][];
    if (categories.length === 0) return null;

    // Muted but distinct palette for category clarity
    const colors = [
      "bg-blue-600",
      "bg-emerald-600",
      "bg-amber-600",
      "bg-rose-600",
      "bg-violet-600",
      "bg-sky-600",
      "bg-teal-600",
      "bg-stone-600",
    ];

    return (
      <Card className="mb-6 border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-800">
            <PieChart className="w-5 h-5 text-gray-700" />
            Category Distribution
          </CardTitle>
          <CardDescription className="text-gray-600">
            Books by category
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pie Chart Visualization */}
            <div className="flex items-center justify-center">
              <div className="relative w-48 h-48">
                <svg className="w-full h-full" viewBox="0 0 100 100">
                  {categories.map(
                    ([category, count]: [string, number], index) => {
                      const total = categories.reduce(
                        (sum, [, c]) => sum + (c as number),
                        0
                      );
                      const percentage = (count / total) * 100;
                      const startAngle = categories
                        .slice(0, index)
                        .reduce((sum, [, c]) => sum + (c / total) * 360, 0);
                      const endAngle = startAngle + (count / total) * 360;

                      const x1 =
                        50 + 40 * Math.cos((startAngle * Math.PI) / 180);
                      const y1 =
                        50 + 40 * Math.sin((startAngle * Math.PI) / 180);
                      const x2 = 50 + 40 * Math.cos((endAngle * Math.PI) / 180);
                      const y2 = 50 + 40 * Math.sin((endAngle * Math.PI) / 180);

                      const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

                      const colorMap: { [key: string]: string } = {
                        "bg-blue-600": "#2563eb",
                        "bg-emerald-600": "#059669",
                        "bg-amber-600": "#d97706",
                        "bg-rose-600": "#e11d48",
                        "bg-violet-600": "#7c3aed",
                        "bg-sky-600": "#0284c7",
                        "bg-teal-600": "#0d9488",
                        "bg-stone-600": "#57534e",
                      };

                      return (
                        <path
                          key={category}
                          d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                          fill={colorMap[colors[index % colors.length]]}
                          className="opacity-80 hover:opacity-100 transition-opacity"
                        />
                      );
                    }
                  )}
                </svg>
              </div>
            </div>

            {/* Legend */}
            <div className="space-y-2">
              {categories.map(([category, count]: [string, number], index) => (
                <div key={category} className="flex items-center gap-3">
                  <div
                    className={`w-4 h-4 rounded-full ${
                      colors[index % colors.length]
                    }`}
                  ></div>
                  <span className="text-sm font-medium text-gray-700">
                    {category}
                  </span>
                  <span className="text-sm text-gray-500 ml-auto">
                    {count} books
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderStatusDistributionChart = () => {
    if (!safeReportData || safeReportData.length === 0) return null;

    let statusData: { [key: string]: number } = {};

    switch (selectedReport) {
      case "total-borrowed":
        statusData = {
          Active: safeReportData.filter((item: any) => item.status === "ACTIVE")
            .length,
          Returned: safeReportData.filter(
            (item: any) => item.status === "RETURNED"
          ).length,
          Overdue: safeReportData.filter((item: any) => {
            if (item.status !== "ACTIVE") return false;
            const dueDate = new Date(item.dueDate);
            const today = new Date();
            return dueDate < today;
          }).length,
        };
        break;
      case "overdue-fines":
        statusData = {
          Paid: safeReportData.filter((fine: any) => fine.status === "PAID")
            .length,
          Unpaid: safeReportData.filter((fine: any) => fine.status === "UNPAID")
            .length,
        };
        break;
      case "lost-damaged":
        statusData = {
          Pending: safeReportData.filter(
            (report: any) => report.status === "PENDING"
          ).length,
          "On Process": safeReportData.filter(
            (report: any) =>
              report.status === "RESOLVED" &&
              report.resolutionType === "FINE_PAID"
          ).length,
          Resolved: safeReportData.filter(
            (report: any) =>
              report.status === "RESOLVED" &&
              report.resolutionType !== "FINE_PAID"
          ).length,
        };
        break;
      default:
        return null;
    }

    const statusEntries = Object.entries(statusData);
    if (statusEntries.length === 0) return null;

    const colors = ["bg-gray-800", "bg-gray-600", "bg-gray-500", "bg-gray-300"];

    return (
      <Card className="mb-6 border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-800">
            <BarChart3 className="w-5 h-5" />
            Status Distribution
          </CardTitle>
          <CardDescription className="text-gray-600">
            Current status breakdown
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {statusEntries.map(([status, count], index) => {
              const total = statusEntries.reduce((sum, [, c]) => sum + c, 0);
              const percentage = total > 0 ? (count / total) * 100 : 0;

              return (
                <div key={status} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-700">{status}</span>
                    <span className="text-gray-500">
                      {count} ({percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`${
                        colors[index % colors.length]
                      } h-2 rounded-full transition-all duration-300`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderDataTable = () => {
    if (loading) {
      return (
        <Card>
          <CardContent className="p-8 text-center">
            <RefreshCw className="w-8 h-8 mx-auto text-gray-400 mb-4 animate-spin" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Loading data...
            </h3>
            <p className="text-gray-600">
              Please wait while we fetch the latest information.
            </p>
          </CardContent>
        </Card>
      );
    }

    if (!safeReportData || safeReportData.length === 0) {
      return (
        <Card>
          <CardContent className="p-8 text-center">
            <BarChart3 className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No data available
            </h3>
            <p className="text-gray-600">
              No data found for the selected report type and date range.
            </p>
          </CardContent>
        </Card>
      );
    }

    switch (selectedReport) {
      case "total-borrowed":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-800">
                Total Borrowed Books Data
              </CardTitle>
              <CardDescription className="text-gray-600">
                Complete view of all borrowing transactions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-gray-700">Book Title</TableHead>
                    <TableHead className="text-gray-700">Borrower</TableHead>
                    <TableHead className="text-gray-700">Borrow Date</TableHead>
                    <TableHead className="text-gray-700">Due Date</TableHead>
                    <TableHead className="text-gray-700">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {safeReportData.slice(0, 10).map((item: any) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-gray-900">
                        {item.book?.title || "Unknown"}
                      </TableCell>
                      <TableCell className="text-gray-900">
                        {item.user
                          ? `${item.user.firstName} ${item.user.lastName}`
                          : "Unknown"}
                      </TableCell>
                      <TableCell className="text-gray-600">
                        {new Date(item.borrowDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-gray-600">
                        {new Date(item.dueDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.status === "ACTIVE" ? "default" : "secondary"
                          }
                          className="text-xs"
                        >
                          {item.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );

      case "most-borrowed":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-800">
                Most Borrowed Books
              </CardTitle>
              <CardDescription className="text-gray-600">
                Books ranked by borrowing frequency
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-gray-700">Book Title</TableHead>
                    <TableHead className="text-gray-700">Author</TableHead>
                    <TableHead className="text-gray-700">Category</TableHead>
                    <TableHead className="text-gray-700">
                      Borrow Count
                    </TableHead>
                    <TableHead className="text-gray-700">
                      Total Copies
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {safeReportData.slice(0, 10).map((book: any) => {
                    const borrowCount =
                      Number(book.borrowCount) ||
                      book.copies?.reduce((total: number, copy: any) => {
                        const countFromCopy =
                          copy._count?.borrowtransaction ??
                          (Array.isArray(copy.borrowtransaction)
                            ? copy.borrowtransaction.length
                            : 0);
                        return total + countFromCopy;
                      }, 0) ||
                      0;

                    return (
                      <TableRow key={book.id}>
                        <TableCell className="text-gray-900">
                          {book.title || "Unknown"}
                        </TableCell>
                        <TableCell className="text-gray-900">
                          {book.author || "Unknown"}
                        </TableCell>
                        <TableCell className="text-gray-600">
                          {book.category || "Uncategorized"}
                        </TableCell>
                        <TableCell className="text-gray-900 font-medium">
                          {borrowCount}
                        </TableCell>
                        <TableCell className="text-gray-600">
                          {book.totalCopies ?? book.copies?.length ?? 0}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );

      case "unreturned":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-800">Unreturned Books</CardTitle>
              <CardDescription className="text-gray-600">
                Books currently borrowed and overdue items
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-gray-700">Book Title</TableHead>
                    <TableHead className="text-gray-700">Borrower</TableHead>
                    <TableHead className="text-gray-700">Borrow Date</TableHead>
                    <TableHead className="text-gray-700">Due Date</TableHead>
                    <TableHead className="text-gray-700">Status</TableHead>
                    <TableHead className="text-gray-700">Fine Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData
                    .filter((item: any) => item.status === "ACTIVE")
                    .slice(0, 10)
                    .map((item: any) => {
                      const isOverdue = new Date(item.dueDate) < new Date();

                      // Calculate fine amount for overdue items
                      let fineAmount = 0;
                      if (isOverdue) {
                        const dueDate = new Date(item.dueDate);
                        const today = new Date();
                        const daysOverdue = Math.ceil(
                          (today.getTime() - dueDate.getTime()) /
                            (1000 * 60 * 60 * 24)
                        );

                        if (daysOverdue > 0) {
                          if (daysOverdue <= 25) {
                            // Days 1-25: ₱2 first day, ₱1 each additional day
                            fineAmount = 2 + (daysOverdue - 1);
                          } else {
                            // Day 26 onwards: ₱25 per day (accumulating)
                            const baseFine = 2 + 24; // ₱2 + 24 days × ₱1 = ₱26
                            const additionalDays = daysOverdue - 25;
                            const additionalFine = additionalDays * 25; // ₱25 per additional day
                            fineAmount = baseFine + additionalFine;
                          }
                        }
                      }

                      return (
                        <TableRow key={item.id}>
                          <TableCell className="text-gray-900">
                            {item.book?.title || "Unknown"}
                          </TableCell>
                          <TableCell className="text-gray-900">
                            {item.user
                              ? `${item.user.firstName} ${item.user.lastName}`
                              : "Unknown"}
                          </TableCell>
                          <TableCell className="text-gray-600">
                            {new Date(item.borrowDate).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-gray-600">
                            {new Date(item.dueDate).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={isOverdue ? "destructive" : "default"}
                              className="text-xs"
                            >
                              {isOverdue ? "OVERDUE" : "ACTIVE"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-gray-900 font-medium">
                            {isOverdue ? `₱${fineAmount.toFixed(2)}` : "-"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );

      case "overdue-fines":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-800">
                Fine Collection Data
              </CardTitle>
              <CardDescription className="text-gray-600">
                Detailed view of all fines and their status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-gray-700">Fine Type</TableHead>
                    <TableHead className="text-gray-700">Borrower</TableHead>
                    <TableHead className="text-gray-700">Book Title</TableHead>
                    <TableHead className="text-gray-700">
                      Days Overdue
                    </TableHead>
                    <TableHead className="text-gray-700">Amount Due</TableHead>
                    <TableHead className="text-gray-700">Date Issued</TableHead>
                    <TableHead className="text-gray-700">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReportData.slice(0, 10).map((fine: any) => {
                    console.log("Rendering fine record:", fine);
                    return (
                      <TableRow key={fine.id}>
                        <TableCell className="text-gray-900">
                          {fine.fineType || "Overdue fine"}
                        </TableCell>
                        <TableCell className="text-gray-900">
                          {fine.user
                            ? `${fine.user.firstName} ${fine.user.lastName}`
                            : "Unknown"}
                        </TableCell>
                        <TableCell className="text-gray-900">
                          {fine.book?.title || "Unknown Book"}
                        </TableCell>
                        <TableCell className="text-gray-900 font-medium">
                          {fine.daysOverdue || 0} days
                        </TableCell>
                        <TableCell className="text-gray-900 font-medium">
                          ₱
                          {(() => {
                            const amount = fine.amount || fine.amountDue || 0;
                            const numAmount = Number(amount);
                            return isNaN(numAmount)
                              ? "0.00"
                              : numAmount.toFixed(2);
                          })()}
                        </TableCell>
                        <TableCell className="text-gray-600">
                          {new Date(fine.dateIssued).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {fine.status === "UNPAID" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedLostDamagedReport(fine);
                                setShowPaymentDialog(true);
                              }}
                              className="text-xs"
                            >
                              <DollarSign className="w-3 h-3 mr-1" />
                              Mark Paid
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );

      case "lost-damaged":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-800">
                Lost & Damaged Books Report
              </CardTitle>
              <CardDescription className="text-gray-600">
                Detailed view of all lost and damaged book reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-gray-700">Report Type</TableHead>
                    <TableHead className="text-gray-700">Book Title</TableHead>
                    <TableHead className="text-gray-700">Borrower</TableHead>
                    <TableHead className="text-gray-700">Status</TableHead>
                    <TableHead className="text-gray-700">
                      Replacement Cost
                    </TableHead>
                    <TableHead className="text-gray-700">Fine Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {safeReportData.slice(0, 10).map((report: any) => (
                    <TableRow key={report.id}>
                      <TableCell>
                        <Badge
                          variant={
                            report.reportType === "LOST"
                              ? "destructive"
                              : "default"
                          }
                          className="text-xs"
                        >
                          {report.reportType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-900">
                        {report.bookTitle}
                      </TableCell>
                      <TableCell className="text-gray-900">
                        {report.borrowerName}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            report.status === "PENDING"
                              ? "secondary"
                              : report.status === "RESOLVED" &&
                                report.resolutionType === "FINE_PAID"
                              ? "default"
                              : "outline"
                          }
                          className="text-xs"
                        >
                          {report.status === "RESOLVED" &&
                          report.resolutionType === "FINE_PAID"
                            ? "On Process"
                            : report.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-900 font-medium">
                        ₱
                        {Number(
                          report.replacementCost || report.fineAmount || 0
                        ).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-gray-900 font-medium">
                        ₱{Number(report.fineAmount || 0).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );

      case "book-condition":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-800">
                Book Condition History
              </CardTitle>
              <CardDescription className="text-gray-600">
                Tracking changes in book conditions over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-gray-700">Book Title</TableHead>
                    <TableHead className="text-gray-700">
                      Previous Condition
                    </TableHead>
                    <TableHead className="text-gray-700">
                      New Condition
                    </TableHead>
                    <TableHead className="text-gray-700">Change Date</TableHead>
                    <TableHead className="text-gray-700">Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {safeReportData.slice(0, 10).map((record: any) => (
                    <TableRow key={record.id}>
                      <TableCell className="text-gray-900">
                        {record.bookTitle || "Unknown"}
                      </TableCell>
                      <TableCell>
                        {getConditionBadge(
                          record.previousCondition || "Unknown"
                        )}
                      </TableCell>
                      <TableCell>
                        {getConditionBadge(record.newCondition || "Unknown")}
                      </TableCell>
                      <TableCell className="text-gray-600">
                        {new Date(record.changeDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-gray-600">
                        {record.reason || "No notes"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );

      default:
        return (
          <Card>
            <CardContent className="p-8 text-center">
              <BarChart3 className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Report Data
              </h3>
              <p className="text-gray-600">
                Data for {selectedReport} will be displayed here.
              </p>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Reports & Analysis
            </h1>
            <p className="text-gray-600 mt-2">
              Comprehensive library analytics and insights for data-driven
              decision making
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={fetchReportData}
              disabled={loading}
              className="border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw
                className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              onClick={exportReport}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Report type is now selected via sidebar submodules */}

        {/* Date Range Selection */}
        <Card className="mb-6 border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <Calendar className="w-5 h-5" />
              Filter & Date Range
            </CardTitle>
            <p className="text-sm text-gray-600">
              Select your filters and click "Apply Filter" to load data
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Basic Date Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quick Date Range
                </label>
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="w-64 border-gray-300">
                    <SelectValue placeholder="Select date range" />
                  </SelectTrigger>
                  <SelectContent>
                    {dateRanges.map((range) => (
                      <SelectItem key={range.value} value={range.value}>
                        {range.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Year Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Year Range (Optional)
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      From Year
                    </label>
                    <Select
                      value={fromYear?.toString() ?? ""}
                      onValueChange={(value) =>
                        setFromYear(value ? Number(value) : undefined)
                      }
                    >
                      <SelectTrigger className="w-40 border-gray-300">
                        <SelectValue placeholder="Select year" />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: currentYear - 2019 }, (_, i) => {
                          const year = currentYear - i;
                          return (
                            <SelectItem key={year} value={year.toString()}>
                              {year}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      To Year
                    </label>
                    <Select
                      value={toYear?.toString() ?? ""}
                      onValueChange={(value) =>
                        setToYear(value ? Number(value) : undefined)
                      }
                    >
                      <SelectTrigger className="w-40 border-gray-300">
                        <SelectValue placeholder="Select year" />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: currentYear - 2019 }, (_, i) => {
                          const year = currentYear - i;
                          return (
                            <SelectItem key={year} value={year.toString()}>
                              {year}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Month Range (only if year range is specified) */}
              {(fromYear || toYear) && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Month Range (Optional)
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        From Month
                      </label>
                      <Select
                        value={fromMonth?.toString() ?? ""}
                        onValueChange={(value) =>
                          setFromMonth(value ? Number(value) : undefined)
                        }
                      >
                        <SelectTrigger className="w-40 border-gray-300">
                          <SelectValue placeholder="Select month" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 12 }, (_, i) => (
                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                              {new Date(0, i).toLocaleString("default", {
                                month: "long",
                              })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        To Month
                      </label>
                      <Select
                        value={toMonth?.toString() ?? ""}
                        onValueChange={(value) =>
                          setToMonth(value ? Number(value) : undefined)
                        }
                      >
                        <SelectTrigger className="w-40 border-gray-300">
                          <SelectValue placeholder="Select month" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 12 }, (_, i) => (
                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                              {new Date(0, i).toLocaleString("default", {
                                month: "long",
                              })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
                <Button
                  onClick={applyFilters}
                  disabled={loading}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  {loading ? "Loading..." : "Apply Filter"}
                </Button>
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  disabled={loading}
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Clear All Filters
                </Button>
                {filtersApplied && (
                  <div className="flex items-center text-sm text-green-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Filters Applied
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Analytics Dashboard */}
        {renderAnalytics()}

        {/* Trend Charts */}
        {renderTrendChart()}

        {/* Additional Charts */}
        {selectedReport === "most-borrowed" &&
          renderCategoryDistributionChart()}
        {renderStatusDistributionChart()}

        {/* Data Tables */}
        {(() => {
          // Temporarily override safeReportData usage by shadowing variable
          const safeReportData = filteredReportData;
          return renderDataTable();
        })()}

        {/* Payment Dialog */}
        <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Set Fine for Lost/Damaged Book</DialogTitle>
              <DialogDescription>
                {selectedLostDamagedReport?.bookTitle}
              </DialogDescription>
            </DialogHeader>

            {selectedLostDamagedReport && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Book Title
                    </label>
                    <div className="text-sm text-gray-900">
                      {selectedLostDamagedReport.bookTitle}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Borrower
                    </label>
                    <div className="text-sm text-gray-900">
                      {selectedLostDamagedReport.borrowerName}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Report Type
                    </label>
                    <div className="text-sm text-gray-900">
                      {selectedLostDamagedReport.reportType}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Replacement Cost
                    </label>
                    <div className="text-sm text-gray-900">
                      ₱{selectedLostDamagedReport.replacementCost?.toFixed(2)}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Fine Amount *
                  </label>
                  <Input
                    type="number"
                    value={fineAmount}
                    onChange={(e) => setFineAmount(e.target.value)}
                    placeholder="Enter fine amount"
                    className="mt-1 border-gray-300"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Notes
                  </label>
                  <Input
                    className="w-full p-2 border border-gray-300 rounded-md text-sm mt-1"
                    placeholder="Add notes about the fine..."
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                  />
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowPaymentDialog(false)}
                className="border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </Button>
              <Button
                onClick={handleProcessPayment}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <DollarSign className="w-4 h-4 mr-2" />
                Process Fine
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Error Dialog */}
        <Dialog
          open={errorDialog.open}
          onOpenChange={(o) => setErrorDialog({ open: o, message: "" })}
        >
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Export Error</DialogTitle>
              <DialogDescription>
                {errorDialog.message ||
                  "An error occurred while exporting the report."}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                onClick={() => setErrorDialog({ open: false, message: "" })}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Close
              </Button>
            </DialogFooter>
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
    <Badge className={`${style.bg} ${style.text} border-0 text-xs`}>
      {style.label}
    </Badge>
  );
}
