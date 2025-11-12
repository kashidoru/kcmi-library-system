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
import { Calendar } from "@/components/ui/calendar";
import { Calendar as CalendarIcon } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  Download,
  BarChart3,
  TrendingUp,
  CreditCard,
  AlertTriangle,
  BookOpen,
  Users,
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
  // Date picker states
  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);
  const [useDatePicker, setUseDatePicker] = useState(false);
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

  // Apply client-side date filtering (only when filters are applied)
  const filteredReportData = safeReportData.filter((row: any) => {
    if (!filtersApplied) return true; // Don't filter if filters haven't been applied

    // For overdue-fines report, filter by dueDate or dateIssued
    if (selectedReport === "overdue-fines") {
      const filterDate = row.dueDate || row.dateIssued || row.transaction?.dueDate;
      if (!filterDate) return true; // Include if no date available
      
      const d = new Date(filterDate);
      if (isNaN(d.getTime())) return true; // Include if invalid date
      
      // Reset time to midnight for accurate comparison
      d.setHours(0, 0, 0, 0);
      const from = fromDate ? new Date(fromDate) : null;
      const to = toDate ? new Date(toDate) : null;
      if (from) from.setHours(0, 0, 0, 0);
      if (to) to.setHours(23, 59, 59, 999); // Include entire end date
      
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    }

    // For other reports, use the standard date extraction
    const d = extractDate(row);
    if (!d) return true;

    // Date picker filtering
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(toDate) : null;
    if (from) from.setHours(0, 0, 0, 0);
    if (to) to.setHours(23, 59, 59, 999); // Include entire end date
    
    if (from && d < from) return false;
    if (to && d > to) return false;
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
      icon: CreditCard,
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
  const fetchReportData = async (preserveData = false) => {
    setLoading(true);
    // Only clear data if not preserving (e.g., on initial load or report type change)
    if (!preserveData) {
      setReportData([]);
    }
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
          // Remove pagination limits to get all books for accurate statistics
          params.append("limit", "10000"); // Large limit to get all books
          params.append("page", "1");
          break;
        case "unreturned":
          endpoint = "/api/borrow-transactions";
          params.append("status", "active");
          // Remove pagination limits to get all unreturned books
          params.append("limit", "10000"); // Large limit to get all transactions
          params.append("page", "1");
          break;
        case "lost-damaged":
          endpoint = "/api/lost-damaged-reports";
          // No pagination needed - API returns all reports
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
        // Don't clear data on error - preserve existing data
        if (!preserveData) {
          setReportData([]);
          setAnalyticsData(null);
        }
      }
    } catch (error) {
      console.error("Error fetching report data:", error);
      // Don't clear data on error - preserve existing data
      if (!preserveData) {
        setReportData([]);
        setAnalyticsData(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Recompute analytics whenever data or date range changes
  useEffect(() => {
    if (!Array.isArray(safeReportData)) return;
    generateAnalytics(filteredReportData, selectedReport);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReport, fromDate, toDate, reportData]);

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

        // Enhanced analytics for most borrowed books
        const totalBorrows = bookBorrowCounts.reduce(
          (acc: number, book: any) => acc + book.borrowCount,
          0
        );
        const averageBorrowsPerBook =
          data.length > 0 ? Math.round(totalBorrows / data.length) : 0;

        // Calculate popularity metrics
        const top10Books = bookBorrowCounts.slice(0, 10);
        const top10Borrows = top10Books.reduce(
          (acc: number, book: any) => acc + book.borrowCount,
          0
        );
        const top10Percentage =
          totalBorrows > 0
            ? Math.round((top10Borrows / totalBorrows) * 100)
            : 0;

        // Calculate availability insights
        const booksWithMultipleCopies = data.filter(
          (book: any) => (book.totalCopies || book.copies?.length || 0) > 1
        );
        const averageCopiesPerBook =
          data.length > 0
            ? Math.round(
                (data.reduce(
                  (acc: number, book: any) =>
                    acc + (book.totalCopies || book.copies?.length || 0),
                  0
                ) /
                  data.length) *
                  10
              ) / 10
            : 0;

        // Calculate borrowing efficiency (borrows per copy)
        const borrowingEfficiency = data
          .map((book: any) => {
            const copies = book.totalCopies || book.copies?.length || 1;
            const borrows = book.borrowCount || 0;
            return {
              ...book,
              efficiency:
                copies > 0 ? Math.round((borrows / copies) * 10) / 10 : 0,
            };
          })
          .sort((a: any, b: any) => b.efficiency - a.efficiency);

        analytics = {
          totalBooks: data.length,
          totalBorrows: totalBorrows,
          averageBorrowsPerBook: averageBorrowsPerBook,
          topBook: bookBorrowCounts[0] || null,
          top10Percentage: top10Percentage,
          booksWithMultipleCopies: booksWithMultipleCopies.length,
          averageCopiesPerBook: averageCopiesPerBook,
          mostEfficientBook: borrowingEfficiency[0] || null,
          categoryDistribution: getCategoryDistribution(data),
          monthlyTrend: getMonthlyTrend(data, "dateAdded"),
          borrowingEfficiency: borrowingEfficiency.slice(0, 5), // Top 5 most efficient books
        };
        break;

      case "unreturned":
        // Filter by returnDate null (not returned) instead of just status
        const activeItems = data.filter(
          (item: any) => !item.returnDate && (item.status === "ACTIVE" || item.status === "OVERDUE")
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
            // ₱2 on the first day, ₱1 on the following days, daily rate capped at ₱26
            let fineAmount = 0;
            if (daysOverdue > 0) {
              if (daysOverdue <= 25) {
                // Days 1-25: ₱2 first day, ₱1 each additional day
                fineAmount = 2 + (daysOverdue - 1);
              } else {
                // Day 26 onwards: Base ₱26 + ₱26 per additional day
                const baseFine = 26; // Fine accumulated up to day 25
                const additionalDays = daysOverdue - 25;
                fineAmount = baseFine + (additionalDays * 26); // ₱26 per day after day 25
              }
            }

            return acc + fineAmount;
          },
          0
        );

        // Calculate quantity insights for unreturned books
        const userBorrowCountsUnreturned: {
          [key: string]: { user: any; books: any[]; totalBooks: number };
        } = {};
        const bookBorrowCountsUnreturned: {
          [key: string]: {
            book: any;
            borrowers: any[];
            totalBorrowers: number;
          };
        } = {};

        activeItems.forEach((item: any) => {
          const userId = item.user?.id || "unknown";
          const bookId = item.book?.id || "unknown";

          // Track per user
          if (!userBorrowCountsUnreturned[userId]) {
            userBorrowCountsUnreturned[userId] = {
              user: item.user,
              books: [],
              totalBooks: 0,
            };
          }
          userBorrowCountsUnreturned[userId].books.push(item);
          userBorrowCountsUnreturned[userId].totalBooks++;

          // Track per book
          if (!bookBorrowCountsUnreturned[bookId]) {
            bookBorrowCountsUnreturned[bookId] = {
              book: item.book,
              borrowers: [],
              totalBorrowers: 0,
            };
          }
          bookBorrowCountsUnreturned[bookId].borrowers.push(item);
          bookBorrowCountsUnreturned[bookId].totalBorrowers++;
        });

        const usersWithMultipleBooks = Object.values(
          userBorrowCountsUnreturned
        ).filter((entry: any) => entry.totalBooks > 1);
        const booksWithMultipleBorrowers = Object.values(
          bookBorrowCountsUnreturned
        ).filter((entry: any) => entry.totalBorrowers > 1);
        const maxBooksPerUser = Math.max(
          ...Object.values(userBorrowCountsUnreturned).map(
            (entry: any) => entry.totalBooks
          ),
          0
        );
        const maxBorrowersPerBook = Math.max(
          ...Object.values(bookBorrowCountsUnreturned).map(
            (entry: any) => entry.totalBorrowers
          ),
          0
        );

        analytics = {
          totalUnreturned: activeItems.length,
          overdueBooks: overdueItems.length,
          recentlyBorrowed: recentlyBorrowedItems.length,
          totalFineAmount: totalFineAmount,
          usersWithMultipleBooks: usersWithMultipleBooks.length,
          booksWithMultipleBorrowers: booksWithMultipleBorrowers.length,
          maxBooksPerUser: maxBooksPerUser,
          maxBorrowersPerBook: maxBorrowersPerBook,
          uniqueUsers: Object.keys(userBorrowCountsUnreturned).length,
          uniqueBooks: Object.keys(bookBorrowCountsUnreturned).length,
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
              report.resolutionType !== "FINE_PAID" &&
              report.resolutionType !== "RECOVERED"
          ).length,
          recoveredReports: data.filter(
            (report: any) =>
              report.status === "RESOLVED" &&
              report.resolutionType === "RECOVERED"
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
    const weeklyData: { [key: string]: number } = {};

    data.forEach((item: any) => {
      const date = new Date(item[dateField]);
      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;
      monthlyData[monthKey] = (monthlyData[monthKey] || 0) + 1;

      // Calculate week number for weekly analysis
      const startOfYear = new Date(date.getFullYear(), 0, 1);
      const days = Math.floor(
        (date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000)
      );
      const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
      const weekKey = `${date.getFullYear()}-W${String(weekNumber).padStart(
        2,
        "0"
      )}`;
      weeklyData[weekKey] = (weeklyData[weekKey] || 0) + 1;
    });

    const monthlyTrend = Object.entries(monthlyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6); // Last 6 months

    const weeklyTrend = Object.entries(weeklyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12); // Last 12 weeks

    return {
      monthly: monthlyTrend,
      weekly: weeklyTrend,
      totalMonths: Object.keys(monthlyData).length,
      totalWeeks: Object.keys(weeklyData).length,
      averagePerMonth:
        monthlyTrend.length > 0
          ? Math.round(
              monthlyTrend.reduce((sum, [, count]) => sum + count, 0) /
                monthlyTrend.length
            )
          : 0,
      averagePerWeek:
        weeklyTrend.length > 0
          ? Math.round(
              weeklyTrend.reduce((sum, [, count]) => sum + count, 0) /
                weeklyTrend.length
            )
          : 0,
    };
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
    // Don't refetch - filters are applied client-side
    // Just trigger a re-render by updating state
  };

  const clearFilters = () => {
    setFiltersApplied(false);
    setFromDate(undefined);
    setToDate(undefined);
    // Don't clear reportData - just refetch to show all data
    fetchReportData();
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
      if (filtersApplied && (fromDate || toDate)) {
        const fromDateStr = fromDate ? format(fromDate, "MMM dd, yyyy") : "All";
        const toDateStr = toDate ? format(toDate, "MMM dd, yyyy") : "All";
        dateRangeString = `Date Range: ${fromDateStr} - ${toDateStr}`;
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
          <div className="space-y-6 mb-6">
            {/* Main Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-blue-500">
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
              <Card className="border-l-4 border-l-green-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Total Borrows
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.totalBorrows}
                  </div>
                  <p className="text-xs text-gray-500">All time borrows</p>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-purple-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Top 10 Popularity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.top10Percentage}%
                  </div>
                  <p className="text-xs text-gray-500">Of total borrows</p>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-orange-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Avg Copies/Book
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.averageCopiesPerBook}
                  </div>
                  <p className="text-xs text-gray-500">Multiple copies</p>
                </CardContent>
              </Card>
            </div>

            {/* Top Book and Efficiency Insights */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="border-l-4 border-l-indigo-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Most Popular Book
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold text-gray-900 mb-1">
                    {analyticsData.topBook?.title || "No data"}
                  </div>
                  <div className="text-2xl font-bold text-indigo-600">
                    {analyticsData.topBook?.borrowCount || 0} borrows
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {analyticsData.topBook?.author || "Unknown author"}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-teal-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Most Efficient Book
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold text-gray-900 mb-1">
                    {analyticsData.mostEfficientBook?.title || "No data"}
                  </div>
                  <div className="text-2xl font-bold text-teal-600">
                    {analyticsData.mostEfficientBook?.efficiency || 0}{" "}
                    borrows/copy
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {analyticsData.mostEfficientBook?.totalCopies || 0} copies
                    available
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Collection Insights */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                    Multiple Copies
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.booksWithMultipleCopies}
                  </div>
                  <p className="text-xs text-gray-500">Books with &gt;1 copy</p>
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
                    {
                      Object.keys(analyticsData.categoryDistribution || {})
                        .length
                    }
                  </div>
                  <p className="text-xs text-gray-500">Different categories</p>
                </CardContent>
              </Card>
            </div>
          </div>
        );

      case "unreturned":
        return (
          <div className="space-y-6 mb-6">
            {/* Main Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-blue-500">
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
              <Card className="border-l-4 border-l-red-500">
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
              <Card className="border-l-4 border-l-green-500">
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
              <Card className="border-l-4 border-l-orange-500">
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

            {/* Quantity Insights */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-purple-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Users with Multiple Books
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.usersWithMultipleBooks}
                  </div>
                  <p className="text-xs text-gray-500">Borrowing &gt;1 book</p>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-indigo-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Books with Multiple Borrowers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.booksWithMultipleBorrowers}
                  </div>
                  <p className="text-xs text-gray-500">Popular books</p>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-teal-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Max Books per User
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.maxBooksPerUser}
                  </div>
                  <p className="text-xs text-gray-500">Highest quantity</p>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-cyan-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Max Borrowers per Book
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.maxBorrowersPerBook}
                  </div>
                  <p className="text-xs text-gray-500">Most in demand</p>
                </CardContent>
              </Card>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="border-l-4 border-l-gray-400">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Unique Users
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.uniqueUsers}
                  </div>
                  <p className="text-xs text-gray-500">Active borrowers</p>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-gray-400">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">
                    Unique Books
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {analyticsData.uniqueBooks}
                  </div>
                  <p className="text-xs text-gray-500">
                    Different books borrowed
                  </p>
                </CardContent>
              </Card>
            </div>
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
            <Card className="border-l-4 border-l-green-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">
                  Recovered
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {analyticsData.recoveredReports}
                </div>
                <p className="text-xs text-gray-500">Books found & returned</p>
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

    const trendData = analyticsData.monthlyTrend;
    if (!trendData.weekly || trendData.weekly.length === 0) return null;

    const weeklyLabels = trendData.weekly.map(([week]: [string, any]) => {
      const [year, weekNum] = week.split("-W");
      return `W${weekNum}`;
    });
    const weeklyValues = trendData.weekly.map(
      ([, value]: [string, any]) => value
    );

    return (
      <div className="space-y-6 mb-6">
        {/* Weekly Trend */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <BarChart3 className="w-5 h-5 text-gray-700" />
              Weekly Trend Analysis
            </CardTitle>
            <CardDescription className="text-gray-600">
              Data trends over the last 12 weeks (Average:{" "}
              {trendData.averagePerWeek} per week)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Chart
              type="line"
              className="h-64"
              data={{
                labels: weeklyLabels,
                datasets: [
                  {
                    label: "Weekly Count",
                    data: weeklyValues,
                    borderColor: "#059669",
                    backgroundColor: "rgba(5, 150, 105, 0.1)",
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: "#059669",
                    pointBorderColor: "#ffffff",
                    pointBorderWidth: 2,
                    pointRadius: 4,
                  },
                ],
              }}
              options={{
                plugins: {
                  legend: {
                    display: true,
                    position: "top",
                    labels: {
                      usePointStyle: true,
                      padding: 20,
                      font: {
                        size: 12,
                        weight: "500",
                      },
                    },
                  },
                  tooltip: {
                    enabled: true,
                    backgroundColor: "rgba(0, 0, 0, 0.8)",
                    titleColor: "white",
                    bodyColor: "white",
                    borderColor: "#059669",
                    borderWidth: 1,
                  },
                },
                scales: {
                  x: {
                    grid: { color: "#e5e7eb" },
                    ticks: { color: "#374151" },
                    title: {
                      display: true,
                      text: "Week Number",
                      color: "#6b7280",
                      font: {
                        size: 12,
                        weight: "500",
                      },
                    },
                  },
                  y: {
                    grid: { color: "#e5e7eb" },
                    ticks: { color: "#374151" },
                    beginAtZero: true,
                    precision: 0,
                    title: {
                      display: true,
                      text: "Count",
                      color: "#6b7280",
                      font: {
                        size: 12,
                        weight: "500",
                      },
                    },
                  },
                },
              }}
            />
          </CardContent>
        </Card>

        {/* Trend Summary */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <PieChart className="w-5 h-5 text-gray-700" />
              Trend Summary
            </CardTitle>
            <CardDescription className="text-gray-600">
              Key insights from the weekly trend analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {trendData.totalWeeks}
                </div>
                <div className="text-sm text-green-700">Weeks with Data</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  {trendData.averagePerWeek}
                </div>
                <div className="text-sm text-purple-700">Avg per Week</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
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
          <div className="space-y-4">
            {/* Chart Legend */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">
                Chart Legend
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {categories.map(
                  ([category, count]: [string, number], index) => {
                    const total = categories.reduce(
                      (sum, [, c]) => sum + (c as number),
                      0
                    );
                    const percentage = ((count / total) * 100).toFixed(1);
                    return (
                      <div
                        key={category}
                        className="flex items-center gap-2 text-xs"
                      >
                        <div
                          className={`w-3 h-3 rounded-full ${
                            colors[index % colors.length]
                          }`}
                        ></div>
                        <span className="text-gray-600 truncate">
                          {category}
                        </span>
                        <span className="text-gray-500 font-medium">
                          {percentage}%
                        </span>
                      </div>
                    );
                  }
                )}
              </div>
            </div>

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
                        const x2 =
                          50 + 40 * Math.cos((endAngle * Math.PI) / 180);
                        const y2 =
                          50 + 40 * Math.sin((endAngle * Math.PI) / 180);

                        const largeArcFlag =
                          endAngle - startAngle > 180 ? 1 : 0;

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
                            className="opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                          />
                        );
                      }
                    )}
                  </svg>
                </div>
              </div>

              {/* Detailed Legend */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-700">
                  Category Breakdown
                </h4>
                {categories.map(
                  ([category, count]: [string, number], index) => {
                    const total = categories.reduce(
                      (sum, [, c]) => sum + (c as number),
                      0
                    );
                    const percentage = ((count / total) * 100).toFixed(1);
                    return (
                      <div
                        key={category}
                        className="flex items-center justify-between p-2 bg-white rounded border"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-4 h-4 rounded-full ${
                              colors[index % colors.length]
                            }`}
                          ></div>
                          <span className="text-sm font-medium text-gray-700">
                            {category}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-semibold text-gray-900">
                            {count}
                          </div>
                          <div className="text-xs text-gray-500">
                            {percentage}%
                          </div>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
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
            {/* Chart Legend */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">
                Status Legend
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {statusEntries.map(([status, count], index) => {
                  const total = statusEntries.reduce(
                    (sum, [, c]) => sum + c,
                    0
                  );
                  const percentage =
                    total > 0 ? ((count / total) * 100).toFixed(1) : "0.0";
                  return (
                    <div
                      key={status}
                      className="flex items-center gap-2 text-xs"
                    >
                      <div
                        className={`w-3 h-3 rounded-full ${
                          colors[index % colors.length]
                        }`}
                      ></div>
                      <span className="text-gray-600 truncate">{status}</span>
                      <span className="text-gray-500 font-medium">
                        {percentage}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Status Bars */}
            <div className="space-y-4">
              {statusEntries.map(([status, count], index) => {
                const total = statusEntries.reduce((sum, [, c]) => sum + c, 0);
                const percentage = total > 0 ? (count / total) * 100 : 0;

                return (
                  <div key={status} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            colors[index % colors.length]
                          }`}
                        ></div>
                        <span className="font-medium text-gray-700">
                          {status}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold text-gray-900">
                          {count}
                        </span>
                        <span className="text-gray-500 ml-2">
                          ({percentage.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`${
                          colors[index % colors.length]
                        } h-3 rounded-full transition-all duration-500 ease-out`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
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
          <Card className="purity-card">
            <CardHeader className="purity-card-header bg-gradient-to-r from-info-50 to-brand-50">
              <CardTitle className="text-card-foreground flex items-center gap-3">
                <BookOpen className="w-6 h-6 text-info-600" />
                Total Borrowed Books Data
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Complete view of all borrowing transactions with enhanced
                details
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table className="purity-table">
                  <TableHeader className="purity-table-header">
                    <TableRow>
                      <TableHead className="purity-table-header-cell">
                        Book Details
                      </TableHead>
                      <TableHead className="purity-table-header-cell">
                        Borrower Info
                      </TableHead>
                      <TableHead className="purity-table-header-cell">
                        Transaction Dates
                      </TableHead>
                      <TableHead className="purity-table-header-cell">
                        Status & Duration
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="purity-table-body">
                    {safeReportData.slice(0, 10).map((item: any) => {
                      const borrowDate = new Date(item.borrowDate);
                      const dueDate = new Date(item.dueDate);
                      const today = new Date();
                      const isOverdue =
                        item.status === "ACTIVE" && dueDate < today;
                      const daysOverdue = isOverdue
                        ? Math.ceil(
                            (today.getTime() - dueDate.getTime()) /
                              (1000 * 60 * 60 * 24)
                          )
                        : 0;

                      return (
                        <TableRow key={item.id} className="purity-table-row">
                          <TableCell className="purity-table-cell">
                            <div className="space-y-2">
                              <div className="font-semibold text-foreground">
                                {item.book?.title || "Unknown Book"}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {item.book?.author || "Unknown Author"}
                              </div>
                              {item.book?.isbn && (
                                <div className="text-xs text-muted-foreground/70">
                                  ISBN: {item.book.isbn}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="purity-table-cell">
                            <div className="space-y-2">
                              <div className="font-medium text-foreground">
                                {item.user
                                  ? `${item.user.firstName} ${item.user.lastName}`
                                  : "Unknown User"}
                              </div>
                              {item.user?.idNumber && (
                                <div className="text-sm text-muted-foreground">
                                  ID: {item.user.idNumber}
                                </div>
                              )}
                              {item.user?.role && (
                                <Badge
                                  variant="outline"
                                  className="text-xs purity-badge"
                                >
                                  {item.user.role}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="purity-table-cell">
                            <div className="space-y-2">
                              <div className="text-sm">
                                <span className="text-muted-foreground">
                                  Borrowed:
                                </span>
                                <span className="ml-2 font-medium text-foreground">
                                  {borrowDate.toLocaleDateString()}
                                </span>
                              </div>
                              <div className="text-sm">
                                <span className="text-muted-foreground">
                                  Due:
                                </span>
                                <span
                                  className={`ml-2 font-medium ${
                                    isOverdue
                                      ? "text-error-600"
                                      : "text-foreground"
                                  }`}
                                >
                                  {dueDate.toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-2">
                              <Badge
                                variant={
                                  item.status === "ACTIVE"
                                    ? isOverdue
                                      ? "destructive"
                                      : "default"
                                    : "secondary"
                                }
                                className="text-xs"
                              >
                                {item.status}
                              </Badge>
                              {isOverdue && (
                                <div className="text-xs text-red-600 font-medium">
                                  {daysOverdue} days overdue
                                </div>
                              )}
                              {item.status === "ACTIVE" && !isOverdue && (
                                <div className="text-xs text-green-600">
                                  On time
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        );

      case "most-borrowed":
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-800">
                Most Borrowed Books - Detailed Analysis
              </CardTitle>
              <CardDescription className="text-gray-600">
                Books ranked by borrowing frequency with efficiency metrics and
                popularity insights
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-gray-700">Rank</TableHead>
                    <TableHead className="text-gray-700">Book Title</TableHead>
                    <TableHead className="text-gray-700">Author</TableHead>
                    <TableHead className="text-gray-700">Category</TableHead>
                    <TableHead className="text-gray-700">
                      Borrow Count
                    </TableHead>
                    <TableHead className="text-gray-700">
                      Total Copies
                    </TableHead>
                    <TableHead className="text-gray-700">Efficiency</TableHead>
                    <TableHead className="text-gray-700">Popularity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {safeReportData
                    .slice(0, 15)
                    .map((book: any, index: number) => {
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

                      const totalCopies =
                        book.totalCopies ?? book.copies?.length ?? 1;
                      const efficiency =
                        totalCopies > 0
                          ? Math.round((borrowCount / totalCopies) * 10) / 10
                          : 0;
                      const totalBorrows = analyticsData?.totalBorrows || 1;
                      const popularityPercentage =
                        Math.round((borrowCount / totalBorrows) * 100 * 10) /
                        10;

                      return (
                        <TableRow key={book.id}>
                          <TableCell className="text-gray-900 font-medium">
                            <div className="flex items-center">
                              {index < 3 && (
                                <span
                                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white mr-2 ${
                                    index === 0
                                      ? "bg-yellow-500"
                                      : index === 1
                                      ? "bg-gray-400"
                                      : "bg-orange-600"
                                  }`}
                                >
                                  {index + 1}
                                </span>
                              )}
                              {index >= 3 && (
                                <span className="text-gray-500">
                                  #{index + 1}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-900">
                            <div>
                              <div className="font-medium">
                                {book.title || "Unknown"}
                              </div>
                              {book.isbn && (
                                <div className="text-xs text-gray-500">
                                  ISBN: {book.isbn}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-900">
                            {book.author || "Unknown"}
                          </TableCell>
                          <TableCell className="text-gray-600">
                            <Badge variant="outline" className="text-xs">
                              {book.category || "Uncategorized"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-gray-900 font-medium">
                            <div className="flex items-center">
                              <span className="text-lg font-bold">
                                {borrowCount}
                              </span>
                              <span className="text-xs text-gray-500 ml-1">
                                borrows
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-600">
                            <div className="flex items-center">
                              <span className="font-medium">{totalCopies}</span>
                              <span className="text-xs text-gray-500 ml-1">
                                copies
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-900">
                            <div className="flex items-center">
                              <span
                                className={`font-medium ${
                                  efficiency >= 5
                                    ? "text-green-600"
                                    : efficiency >= 2
                                    ? "text-yellow-600"
                                    : "text-red-600"
                                }`}
                              >
                                {efficiency}
                              </span>
                              <span className="text-xs text-gray-500 ml-1">
                                borrows/copy
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-900">
                            <div className="flex items-center">
                              <span className="font-medium">
                                {popularityPercentage}%
                              </span>
                              <div className="ml-2 w-16 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full"
                                  style={{
                                    width: `${Math.min(
                                      popularityPercentage * 2,
                                      100
                                    )}%`,
                                  }}
                                ></div>
                              </div>
                            </div>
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
              <CardTitle className="text-gray-800">
                Unreturned Books - Quantity Analysis
              </CardTitle>
              <CardDescription className="text-gray-600">
                Books currently borrowed with quantity tracking and borrower
                insights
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
                    <TableHead className="text-gray-700">
                      Quantity Info
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData
                    .filter((item: any) => item.status === "ACTIVE")
                    .slice(0, 15)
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

                      // Calculate quantity insights for this user and book
                      const userBorrowCount = reportData.filter(
                        (otherItem: any) =>
                          otherItem.status === "ACTIVE" &&
                          otherItem.user?.id === item.user?.id
                      ).length;

                      const bookBorrowCount = reportData.filter(
                        (otherItem: any) =>
                          otherItem.status === "ACTIVE" &&
                          otherItem.book?.id === item.book?.id
                      ).length;

                      return (
                        <TableRow key={item.id}>
                          <TableCell className="text-gray-900">
                            <div>
                              <div className="font-medium">
                                {item.book?.title || "Unknown"}
                              </div>
                              {item.book?.isbn && (
                                <div className="text-xs text-gray-500">
                                  ISBN: {item.book.isbn}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-900">
                            <div>
                              <div className="font-medium">
                                {item.user
                                  ? `${item.user.firstName} ${item.user.lastName}`
                                  : "Unknown"}
                              </div>
                              {item.user?.idNumber && (
                                <div className="text-xs text-gray-500">
                                  ID: {item.user.idNumber}
                                </div>
                              )}
                            </div>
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
                          <TableCell className="text-gray-900">
                            <div className="space-y-1">
                              <div className="flex items-center text-xs">
                                <span className="text-blue-600 font-medium">
                                  {userBorrowCount}
                                </span>
                                <span className="text-gray-500 ml-1">
                                  books by user
                                </span>
                              </div>
                              <div className="flex items-center text-xs">
                                <span className="text-green-600 font-medium">
                                  {bookBorrowCount}
                                </span>
                                <span className="text-gray-500 ml-1">
                                  borrowers of book
                                </span>
                              </div>
                              {userBorrowCount > 1 && (
                                <Badge
                                  variant="outline"
                                  className="text-xs bg-blue-50 text-blue-700"
                                >
                                  Multiple Books
                                </Badge>
                              )}
                              {bookBorrowCount > 1 && (
                                <Badge
                                  variant="outline"
                                  className="text-xs bg-green-50 text-green-700"
                                >
                                  Popular Book
                                </Badge>
                              )}
                            </div>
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
          <Card className="purity-card">
            <CardHeader className="purity-card-header bg-gradient-to-r from-warning-50 to-error-50">
              <CardTitle className="text-card-foreground flex items-center gap-3">
                <Clock className="w-6 h-6 text-warning-600" />
                Overdue & Fine Collection Report
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Comprehensive tracking of overdue books and fine collection
                status with detailed financial breakdown
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-gray-50">
                    <TableRow>
                      <TableHead className="text-gray-700 font-semibold">
                        Book Details
                      </TableHead>
                      <TableHead className="text-gray-700 font-semibold">
                        Borrower Information
                      </TableHead>
                      <TableHead className="text-gray-700 font-semibold">
                        Overdue Details
                      </TableHead>
                      <TableHead className="text-gray-700 font-semibold">
                        Fine Information
                      </TableHead>
                      <TableHead className="text-gray-700 font-semibold">
                        Payment Status
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredReportData.slice(0, 10).map((fine: any) => {
                      const dueDate = new Date(
                        fine.dueDate || fine.transaction?.dueDate
                      );
                      const today = new Date();
                      // Reset time to midnight for accurate day comparison
                      today.setHours(0, 0, 0, 0);
                      dueDate.setHours(0, 0, 0, 0);
                      
                      // Calculate days overdue - if due date is today or past, it's at least 1 day overdue
                      let daysOverdue = fine.daysOverdue;
                      if (daysOverdue === undefined || daysOverdue === null) {
                        const daysDiff = Math.ceil(
                          (today.getTime() - dueDate.getTime()) /
                            (1000 * 60 * 60 * 24)
                        );
                        // If due date is today or past, it's at least 1 day overdue
                        daysOverdue = daysDiff <= 0 ? 1 : daysDiff;
                      } else if (daysOverdue === 0 && dueDate && !isNaN(dueDate.getTime())) {
                        // If API returned 0 but due date is today or past, it should be 1
                        const daysDiff = Math.ceil(
                          (today.getTime() - dueDate.getTime()) /
                            (1000 * 60 * 60 * 24)
                        );
                        if (daysDiff <= 0) {
                          daysOverdue = 1;
                        }
                      }
                      
                      // Calculate fine amount if not provided or is 0
                      let fineAmount = Number(fine.amount || fine.amountDue || 0);
                      
                      // If fine amount is 0 or missing, calculate it based on due date
                      if (fineAmount === 0 && daysOverdue > 0 && dueDate && !isNaN(dueDate.getTime())) {
                        if (daysOverdue === 1) {
                          fineAmount = 2; // First day: ₱2
                        } else if (daysOverdue <= 25) {
                          fineAmount = 2 + (daysOverdue - 1); // ₱2 for first day + ₱1 for each additional day
                        } else {
                          // After day 25 (₱26), add ₱26 per day
                          const baseAmount = 26; // Amount at day 25
                          const additionalDays = daysOverdue - 25;
                          fineAmount = baseAmount + (additionalDays * 26); // ₱26 + (additional days * ₱26)
                        }
                      }
                      
                      const isPaid = fine.status === "PAID";
                      const isOnProcess = fine.status === "ON_PROCESS";
                      const isUnpaid = !isPaid && !isOnProcess;

                      return (
                        <TableRow
                          key={fine.id}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <TableCell className="py-4">
                            <div className="space-y-1">
                              <div className="font-semibold text-gray-900">
                                {fine.book?.title || "Unknown Book"}
                              </div>
                              <div className="text-sm text-gray-600">
                                {fine.book?.author || "Unknown Author"}
                              </div>
                              {fine.book?.isbn && (
                                <div className="text-xs text-gray-500">
                                  ISBN: {fine.book.isbn}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-1">
                              <div className="font-medium text-gray-900">
                                {fine.user
                                  ? `${fine.user.firstName} ${fine.user.lastName}`
                                  : "Unknown User"}
                              </div>
                              {fine.user?.idNumber && (
                                <div className="text-sm text-gray-600">
                                  ID: {fine.user.idNumber}
                                </div>
                              )}
                              {fine.user?.role && (
                                <Badge variant="outline" className="text-xs">
                                  {fine.user.role}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-1">
                              <div className="text-sm">
                                <span className="text-gray-500">Due Date:</span>
                                <span className="ml-2 font-medium text-red-600">
                                  {dueDate.toLocaleDateString()}
                                </span>
                              </div>
                              <div className="text-sm">
                                <span className="text-gray-500">
                                  Days Overdue:
                                </span>
                                <span className="ml-2 font-semibold text-red-600">
                                  {daysOverdue} days
                                </span>
                              </div>
                              {fine.transaction?.borrowDate && (
                                <div className="text-xs text-gray-500">
                                  Borrowed:{" "}
                                  {new Date(
                                    fine.transaction.borrowDate
                                  ).toLocaleDateString()}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-1">
                              <div className="text-sm">
                                <span className="text-gray-500">
                                  Fine Amount:
                                </span>
                                <span className="ml-2 font-semibold text-gray-900">
                                  ₱{fineAmount.toFixed(2)}
                                </span>
                              </div>
                              <div className="text-xs text-gray-600">
                                Type: {fine.fineType || "Overdue fine"}
                              </div>
                              {fine.dateIssued && (
                                <div className="text-xs text-gray-500">
                                  Issued:{" "}
                                  {new Date(
                                    fine.dateIssued
                                  ).toLocaleDateString()}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-2">
                              <Badge
                                variant={
                                  isPaid
                                    ? "default"
                                    : isOnProcess
                                    ? "secondary"
                                    : "destructive"
                                }
                                className="text-xs"
                              >
                                {isPaid
                                  ? "PAID"
                                  : isOnProcess
                                  ? "ON PROCESS"
                                  : "UNPAID"}
                              </Badge>
                              {isPaid && fine.paidAt && (
                                <div className="text-xs text-green-600">
                                  Paid:{" "}
                                  {new Date(fine.paidAt).toLocaleDateString()}
                                </div>
                              )}
                              {isOnProcess && (
                                <div className="text-xs text-blue-600">
                                  Payment in progress
                                </div>
                              )}
                              {isUnpaid && (
                                <div className="text-xs text-red-600">
                                  Payment required
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        );

      case "lost-damaged":
        return (
          <Card className="purity-card">
            <CardHeader className="purity-card-header bg-gradient-to-r from-error-50 to-warning-50">
              <CardTitle className="text-card-foreground flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-error-600" />
                Lost & Damaged Books Report
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Comprehensive tracking of book loss and damage incidents with
                resolution status
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-gray-50">
                    <TableRow>
                      <TableHead className="text-gray-700 font-semibold">
                        Incident Details
                      </TableHead>
                      <TableHead className="text-gray-700 font-semibold">
                        Book Information
                      </TableHead>
                      <TableHead className="text-gray-700 font-semibold">
                        Borrower Details
                      </TableHead>
                      <TableHead className="text-gray-700 font-semibold">
                        Resolution Status
                      </TableHead>
                      <TableHead className="text-gray-700 font-semibold">
                        Financial Impact
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {safeReportData.slice(0, 10).map((report: any) => {
                      const reportDate = new Date(
                        report.reportDate || report.createdAt
                      );
                      const isLost = report.reportType === "LOST";
                      const isResolved = report.status === "RESOLVED";
                      const isRecovered =
                        isResolved && report.resolutionType === "RECOVERED";
                      const isOnProcess =
                        isResolved && report.resolutionType === "FINE_PAID";

                      return (
                        <TableRow
                          key={report.id}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <TableCell className="py-4">
                            <div className="space-y-2">
                              <Badge
                                variant={isLost ? "destructive" : "default"}
                                className="text-xs"
                              >
                                {report.reportType}
                              </Badge>
                              <div className="text-xs text-gray-500">
                                Reported: {reportDate.toLocaleDateString()}
                              </div>
                              {report.reportNotes && (
                                <div className="text-xs text-gray-600 bg-gray-100 p-2 rounded">
                                  {report.reportNotes}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-1">
                              <div className="font-semibold text-gray-900">
                                {report.bookTitle}
                              </div>
                              {report.book?.isbn && (
                                <div className="text-sm text-gray-600">
                                  ISBN: {report.book.isbn}
                                </div>
                              )}
                              {report.book?.author && (
                                <div className="text-sm text-gray-600">
                                  Author: {report.book.author}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-1">
                              <div className="font-medium text-gray-900">
                                {report.borrowerName}
                              </div>
                              {report.borrowerId && (
                                <div className="text-sm text-gray-600">
                                  ID: {report.borrowerId}
                                </div>
                              )}
                              {report.borrowerRole && (
                                <Badge variant="outline" className="text-xs">
                                  {report.borrowerRole}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-2">
                              <Badge
                                variant={
                                  report.status === "PENDING"
                                    ? "secondary"
                                    : isOnProcess
                                    ? "default"
                                    : isRecovered
                                    ? "outline"
                                    : "outline"
                                }
                                className="text-xs"
                              >
                                {isOnProcess
                                  ? "ON PROCESS"
                                  : isRecovered
                                  ? "RECOVERED"
                                  : report.status}
                              </Badge>
                              {isRecovered && report.recoveryDate && (
                                <div className="text-xs text-green-600">
                                  Recovered:{" "}
                                  {new Date(
                                    report.recoveryDate
                                  ).toLocaleDateString()}
                                </div>
                              )}
                              {isOnProcess && (
                                <div className="text-xs text-blue-600">
                                  Awaiting payment
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-1">
                              <div className="text-sm">
                                <span className="text-gray-500">
                                  Replacement:
                                </span>
                                <span className="ml-2 font-semibold text-gray-900">
                                  ₱
                                  {Number(
                                    report.replacementCost ||
                                      report.fineAmount ||
                                      0
                                  ).toFixed(2)}
                                </span>
                              </div>
                              <div className="text-sm">
                                <span className="text-gray-500">Fine:</span>
                                <span className="ml-2 font-semibold text-gray-900">
                                  ₱{Number(report.fineAmount || 0).toFixed(2)}
                                </span>
                              </div>
                              <div className="text-xs text-gray-500">
                                Total: ₱
                                {Number(
                                  (report.replacementCost ||
                                    report.fineAmount ||
                                    0) + (report.fineAmount || 0)
                                ).toFixed(2)}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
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
              <CalendarIcon className="w-5 h-5" />
              Filter & Date Range
            </CardTitle>
            <p className="text-sm text-gray-600">
              Select your filters and click "Apply Filter" to load data
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Date Range Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date Range
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      From Date
                    </label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal border-gray-300",
                            !fromDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {fromDate
                            ? format(fromDate, "MMM d, yyyy")
                            : "Select start date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={fromDate}
                          onSelect={setFromDate}
                          initialFocus
                          captionLayout="dropdown"
                          fromYear={2020}
                          toYear={2030}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      To Date
                    </label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal border-gray-300",
                            !toDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {toDate
                            ? format(toDate, "MMM d, yyyy")
                            : "Select end date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={toDate}
                          onSelect={setToDate}
                          initialFocus
                          captionLayout="dropdown"
                          fromYear={2020}
                          toYear={2030}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>

              {/* Quick Date Presets */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quick Presets
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const today = new Date();
                      setFromDate(today);
                      setToDate(today);
                    }}
                    className="text-xs"
                  >
                    Today
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const today = new Date();
                      const yesterday = new Date(today);
                      yesterday.setDate(today.getDate() - 1);
                      setFromDate(yesterday);
                      setToDate(yesterday);
                    }}
                    className="text-xs"
                  >
                    Yesterday
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const today = new Date();
                      const weekStart = new Date(today);
                      weekStart.setDate(today.getDate() - today.getDay());
                      setFromDate(weekStart);
                      setToDate(today);
                    }}
                    className="text-xs"
                  >
                    This Week
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const today = new Date();
                      const monthStart = new Date(
                        today.getFullYear(),
                        today.getMonth(),
                        1
                      );
                      setFromDate(monthStart);
                      setToDate(today);
                    }}
                    className="text-xs"
                  >
                    This Month
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const today = new Date();
                      const yearStart = new Date(today.getFullYear(), 0, 1);
                      setFromDate(yearStart);
                      setToDate(today);
                    }}
                    className="text-xs"
                  >
                    This Year
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFromDate(undefined);
                      setToDate(undefined);
                    }}
                    className="text-xs"
                  >
                    All Time
                  </Button>
                </div>
              </div>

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
                <CreditCard className="w-4 h-4 mr-2" />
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
