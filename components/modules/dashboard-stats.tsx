"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen,
  Users,
  Clock,
  CreditCard,
  TrendingUp,
  BarChart3,
  Download,
  Printer,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
} from "lucide-react";
import { Chart } from "@/components/ui/chart";
import { SkeletonDashboard } from "@/components/ui/skeleton";
import { LoadingArea } from "@/components/ui/loading-overlay";

interface DashboardStats {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  overdueCopies: number;
  categoriesCount?: number;
  authorsCount?: number;
  totalUsers: number;
  activeUsers: number;
  pendingUsers: number;
  totalFines: number;
  pendingFines: number;
  mostBorrowedBooks: Array<{
    title: string;
    borrowCount: number;
    author: string;
  }>;
  recentActivity: Array<{
    id: string;
    type: string;
    description: string;
    timestamp: string;
    status: string;
  }>;
  weeklyTrends: Array<{
    week: string;
    borrows: number;
    returns: number;
  }>;
  monthlyTrends: Array<{
    week: string;
    borrows: number;
    returns: number;
  }>;
}

export function DashboardStats() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trendPeriod, setTrendPeriod] = useState<"weekly" | "monthly">(
    "weekly"
  );

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  useEffect(() => {
    fetchTrendsData();
  }, [trendPeriod]);

  const fetchTrendsData = async () => {
    try {
      const response = await fetch(`/api/trends?period=${trendPeriod}`, {
        cache: "no-store",
      });
      if (response.ok) {
        const trendsData = await response.json();
        if (trendsData.success && stats) {
          setStats((prev) => ({
            ...prev!,
            [trendPeriod === "weekly" ? "weeklyTrends" : "monthlyTrends"]:
              trendsData.data,
          }));
        }
      }
    } catch (error) {
      console.error("Error fetching trends data:", error);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);

      // Create a timeout promise for 6 seconds (faster failover)
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(
          () => reject(new Error("Request timeout - taking too long")),
          6000
        );
      });

      // Fetch essential data first; defer heavy lists to reduce payload
      const fetchPromise = Promise.all([
        fetch("/api/books?limit=100").then((res) =>
          res.ok
            ? res.json()
            : Promise.reject(new Error(`Books: ${res.status}`))
        ),
        fetch("/api/book-copies?limit=50").then((res) =>
          res.ok
            ? res.json()
            : Promise.reject(new Error(`Copies: ${res.status}`))
        ),
        fetch("/api/users?limit=50").then((res) =>
          res.ok
            ? res.json()
            : Promise.reject(new Error(`Users: ${res.status}`))
        ),
        fetch("/api/borrow-transactions?limit=50").then((res) =>
          res.ok
            ? res.json()
            : Promise.reject(new Error(`Transactions: ${res.status}`))
        ),
        fetch("/api/activity?limit=5")
          .then((res) =>
            res.ok
              ? res.json()
              : Promise.reject(new Error(`Activity: ${res.status}`))
          )
          .catch(() => ({ activities: [] })),
        fetch("/api/fines?limit=50")
          .then((res) =>
            res.ok
              ? res.json()
              : Promise.reject(new Error(`Fines: ${res.status}`))
          )
          .catch(() => ({ fines: [] })),
      ]);

      // Race between fetch and timeout
      const result = (await Promise.race([fetchPromise, timeoutPromise])) as [
        any,
        any,
        any,
        any,
        any,
        any
      ];

      const [
        booksData,
        copiesData,
        usersData,
        borrowData,
        activityData,
        finesData,
      ] = result;

      // Handle books data
      let books = [];
      if (booksData?.data?.books) {
        books = booksData.data.books;
      } else if (booksData?.books) {
        books = booksData.books;
      } else if (Array.isArray(booksData)) {
        books = booksData;
      } else {
        console.warn("Unexpected books data structure:", booksData);
        books = [];
      }

      // Handle copies data
      let copies = [];
      if (copiesData?.data?.copies) {
        copies = copiesData.data.copies;
      } else if (copiesData?.copies) {
        copies = copiesData.copies;
      } else if (Array.isArray(copiesData)) {
        copies = copiesData;
      } else {
        console.warn("Unexpected copies data structure:", copiesData);
        copies = [];
      }

      // Handle users data
      let users = [];
      if (usersData?.data?.users) {
        users = usersData.data.users;
      } else if (usersData?.users) {
        users = usersData.users;
      } else if (Array.isArray(usersData)) {
        users = usersData;
      } else {
        console.warn("Unexpected users data structure:", usersData);
        users = [];
      }

      // Handle borrow transactions data
      let borrowTransactions = [];
      if (borrowData?.data?.transactions) {
        borrowTransactions = borrowData.data.transactions;
      } else if (borrowData?.transactions) {
        borrowTransactions = borrowData.transactions;
      } else if (Array.isArray(borrowData)) {
        borrowTransactions = borrowData;
      } else {
        console.warn(
          "Unexpected borrow transactions data structure:",
          borrowData
        );
        borrowTransactions = [];
      }

      // Handle activity data
      let recentActivity = [];
      if (activityData?.data?.activities) {
        recentActivity = activityData.data.activities;
      } else if (activityData?.activities) {
        recentActivity = activityData.activities;
      } else if (Array.isArray(activityData)) {
        recentActivity = activityData;
      } else {
        recentActivity = [];
      }

      // Handle fines data
      let fines = [];
      if (finesData?.data?.fines) {
        fines = finesData.data.fines;
      } else if (finesData?.fines) {
        fines = finesData.fines;
      } else if (Array.isArray(finesData)) {
        fines = finesData;
      } else {
        fines = [];
      }

      // Calculate stats with proper validation
      const totalBooks = Array.isArray(books) ? books.length : 0;
      const totalCopies = Array.isArray(copies) ? copies.length : 0;
      const availableCopies = Array.isArray(copies)
        ? copies.filter((c: any) => c.status === "AVAILABLE").length
        : 0;
      const borrowedCopies = Array.isArray(copies)
        ? copies.filter((c: any) => c.status === "BORROWED").length
        : 0;
      const overdueCopies = Array.isArray(copies)
        ? copies.filter((c: any) => {
            if (c.status !== "BORROWED" || !c.dueDate) return false;
            return new Date(c.dueDate) < new Date();
          }).length
        : 0;

      // Debug logging
      console.log("Dashboard Stats Debug:", {
        booksResponse: booksData,
        booksArray: books,
        totalBooks,
        copiesResponse: copiesData,
        copiesArray: copies,
        totalCopies,
        availableCopies,
        borrowedCopies,
        overdueCopies,
      });

      // Derive additional book metrics
      const categoriesCount = Array.isArray(books)
        ? new Set(
            books.map(
              (b: any) => b.category || b.ddcClassification || "Unknown"
            )
          ).size
        : 0;
      const authorsCount = Array.isArray(books)
        ? new Set(books.map((b: any) => b.author || "Unknown")).size
        : 0;

      const totalUsers = Array.isArray(users) ? users.length : 0;
      const activeUsers = Array.isArray(users)
        ? users.filter((u: any) => u.status === "ACTIVE").length
        : 0;
      const pendingUsers = Array.isArray(users)
        ? users.filter((u: any) => u.status === "PENDING").length
        : 0;

      // Calculate most borrowed books
      const bookBorrowCounts: { [key: string]: number } = {};
      if (Array.isArray(borrowTransactions)) {
        borrowTransactions.forEach((transaction: any) => {
          const bookId = transaction.bookId;
          bookBorrowCounts[bookId] = (bookBorrowCounts[bookId] || 0) + 1;
        });
      }

      const mostBorrowedBooks = Object.entries(bookBorrowCounts)
        .map(([bookId, count]) => {
          const book = Array.isArray(books)
            ? books.find((b: any) => b.id === bookId)
            : null;
          return {
            title: book?.title || "Unknown Book",
            borrowCount: count,
            author: book?.author || "Unknown Author",
          };
        })
        .sort((a, b) => b.borrowCount - a.borrowCount)
        .slice(0, 10);

      // Debug logging for most borrowed books
      console.log("Most Borrowed Books Debug:", {
        bookBorrowCounts,
        booksArray: books,
        mostBorrowedBooks,
      });

      // Generate weekly trends data (compute off main thread soon)
      const weeklyTrends = generateWeeklyTrends(borrowTransactions || []);

      // Calculate fines data
      const totalFines = Array.isArray(fines) ? fines.length : 0;
      const pendingFines = Array.isArray(fines)
        ? fines.filter((f: any) => f.status === "UNPAID").length
        : 0;

      setStats({
        totalBooks,
        totalCopies,
        availableCopies,
        borrowedCopies,
        overdueCopies,
        categoriesCount,
        authorsCount,
        totalUsers,
        activeUsers,
        pendingUsers,
        totalFines,
        pendingFines,
        mostBorrowedBooks,
        recentActivity,
        weeklyTrends,
        monthlyTrends: [], // Initialize as empty array
      });
    } catch (err) {
      console.error("Dashboard stats error:", err);
      setError(
        err instanceof Error ? err.message : "Failed to fetch dashboard stats"
      );
    } finally {
      setLoading(false);
    }
  };

  const generateWeeklyTrends = (transactions: any[]) => {
    const weeks = [];
    const now = new Date();

    // Ensure transactions is an array
    if (!Array.isArray(transactions)) {
      console.warn(
        "generateWeeklyTrends: transactions is not an array:",
        transactions
      );
      transactions = [];
    }

    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - i * 7);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);

      const weekBorrows = transactions.filter((t: any) => {
        if (!t || !t.borrowDate) return false;
        try {
          const borrowDate = new Date(t.borrowDate);
          return borrowDate >= weekStart && borrowDate <= weekEnd;
        } catch (error) {
          console.warn("Invalid borrow date:", t.borrowDate);
          return false;
        }
      }).length;

      const weekReturns = transactions.filter((t: any) => {
        if (!t || (!t.returnDate && !t.dueDate)) return false;
        try {
          const returnDate = new Date(t.returnDate || t.dueDate);
          return returnDate >= weekStart && returnDate <= weekEnd;
        } catch (error) {
          console.warn("Invalid return/due date:", t.returnDate || t.dueDate);
          return false;
        }
      }).length;

      weeks.push({
        week: `Week ${4 - i}`,
        borrows: weekBorrows,
        returns: weekReturns,
      });
    }

    return weeks;
  };

  const handleExportData = () => {
    if (!stats) return;

    const dataStr = JSON.stringify(stats, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dashboard-stats.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintReport = () => {
    window.print();
  };

  if (loading) {
    return <SkeletonDashboard />;
  }

  if (error) {
    return (
      <div className="text-center text-red-600 p-4">
        <p>Error loading dashboard stats: {error}</p>
        <Button onClick={fetchDashboardStats} className="mt-2">
          Retry
        </Button>
      </div>
    );
  }

  if (!stats) return null;

  // Ensure all required properties exist with fallbacks
  const safeStats = {
    totalBooks: stats.totalBooks || 0,
    totalCopies: stats.totalCopies || 0,
    availableCopies: stats.availableCopies || 0,
    borrowedCopies: stats.borrowedCopies || 0,
    overdueCopies: stats.overdueCopies || 0,
    totalUsers: stats.totalUsers || 0,
    activeUsers: stats.activeUsers || 0,
    pendingUsers: stats.pendingUsers || 0,
    totalFines: stats.totalFines || 0,
    pendingFines: stats.pendingFines || 0,
    mostBorrowedBooks: Array.isArray(stats.mostBorrowedBooks)
      ? stats.mostBorrowedBooks
      : [],
    recentActivity: Array.isArray(stats.recentActivity)
      ? stats.recentActivity
      : [],
    weeklyTrends: Array.isArray(stats.weeklyTrends) ? stats.weeklyTrends : [],
    monthlyTrends: Array.isArray(stats.monthlyTrends)
      ? stats.monthlyTrends
      : [],
  };

  const availablePct =
    safeStats.totalCopies > 0
    ? Math.round((safeStats.availableCopies / safeStats.totalCopies) * 100)
    : 0;

  const barChartData = {
    labels: (safeStats.mostBorrowedBooks || []).map((book) =>
      book.title && book.title.length > 15
        ? book.title.substring(0, 15) + "..."
        : book.title || "Unknown"
    ),
    datasets: [
      {
        label: "Borrow Count",
        data: (safeStats.mostBorrowedBooks || []).map(
          (book) => book.borrowCount || 0
        ),
        backgroundColor: "rgba(59, 130, 246, 0.8)",
        borderColor: "rgb(59, 130, 246)",
        borderWidth: 2,
        borderRadius: 4,
      },
    ],
  };

  const currentTrends =
    trendPeriod === "weekly" ? safeStats.weeklyTrends : safeStats.monthlyTrends;

  const lineChartData = {
    labels: (currentTrends || []).map((period) => period.week || "Unknown"),
    datasets: [
      {
        label: "Borrows",
        data: (currentTrends || []).map((period) => period.borrows || 0),
        borderColor: "rgb(99, 102, 241)", // indigo
        backgroundColor: "rgba(99, 102, 241, 0.25)",
        borderWidth: 4,
        fill: true,
        tension: 0.45,
        pointBackgroundColor: "#ffffff",
        pointBorderColor: "rgb(99, 102, 241)",
        pointHoverBackgroundColor: "rgb(99, 102, 241)",
        pointHoverBorderColor: "#ffffff",
        pointRadius: 3.5,
        pointHoverRadius: 7,
      },
      {
        label: "Returns",
        data: (currentTrends || []).map((period) => period.returns || 0),
        borderColor: "rgb(34, 197, 94)", // emerald
        backgroundColor: "rgba(34, 197, 94, 0.25)",
        borderWidth: 4,
        fill: true,
        tension: 0.45,
        pointBackgroundColor: "#ffffff",
        pointBorderColor: "rgb(34, 197, 94)",
        pointHoverBackgroundColor: "rgb(34, 197, 94)",
        pointHoverBorderColor: "#ffffff",
        pointRadius: 3.5,
        pointHoverRadius: 7,
      },
    ],
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white p-6 shadow-sm">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          Dashboard Overview
        </h1>
        <p className="text-slate-700 mt-2 text-lg">
          Real-time library management statistics and trends
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base font-semibold text-slate-800">
              Total Books
            </CardTitle>
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-blue-700" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-slate-900">
              {safeStats.totalBooks}
            </div>
            <div className="text-sm text-slate-600 mt-2 space-y-1">
              <p>
                {safeStats.totalCopies} total copies,{" "}
                {safeStats.availableCopies} available
              </p>
              <p>
                {stats?.categoriesCount || 0} categories,{" "}
                {stats?.authorsCount || 0} authors
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base font-semibold text-slate-800">
              Active Users
            </CardTitle>
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Users className="h-5 w-5 text-green-700" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-slate-900">
              {safeStats.activeUsers}
            </div>
            <p className="text-sm text-slate-600 mt-2">
              {safeStats.pendingUsers} pending approval
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base font-semibold text-slate-800">
              Borrowed Books
            </CardTitle>
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <Clock className="h-5 w-5 text-orange-700" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-slate-900">
              {safeStats.borrowedCopies}
            </div>
            <p className="text-sm text-slate-600 mt-2">
              {safeStats.overdueCopies} overdue copies
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base font-semibold text-slate-800">
              Available Copies
            </CardTitle>
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-emerald-700" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-slate-900">
              {safeStats.availableCopies}
            </div>
            <p className="text-sm text-slate-600 mt-2">
              {availablePct}% of total
            </p>
            <div
              className="mt-3 h-2 w-full bg-slate-200 rounded-full overflow-hidden"
              aria-hidden
            >
              <div
                className="h-full bg-emerald-500"
                style={{ width: `${availablePct}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Tabs */}
      <Tabs defaultValue="trends" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 text-base">
          <TabsTrigger value="trends">Weekly Trends</TabsTrigger>
          <TabsTrigger value="popular">Most Popular</TabsTrigger>
          <TabsTrigger value="activity">Recent Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-4">
          <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center text-slate-900 text-xl">
                    <Activity className="w-6 h-6 mr-3 text-blue-700" />
                    {trendPeriod === "weekly" ? "Weekly" : "Monthly"} Borrowing
                    & Return Trends
                  </CardTitle>
                  <p className="text-base text-slate-700 mt-1">
                    Track book popularity over the last{" "}
                    {trendPeriod === "weekly" ? "4 weeks" : "6 months"}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant={trendPeriod === "weekly" ? "default" : "outline"}
                    className="text-base py-2 px-4"
                    onClick={() => setTrendPeriod("weekly")}
                  >
                    Weekly
                  </Button>
                  <Button
                    variant={trendPeriod === "monthly" ? "default" : "outline"}
                    className="text-base py-2 px-4"
                    onClick={() => setTrendPeriod("monthly")}
                  >
                    Monthly
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-96 rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-3">
                <Chart
                  type="line"
                  data={lineChartData}
                  options={{
                    plugins: { legend: { position: "top" as const } },
                    scales: {
                      x: {
                        ticks: { color: "#334155" },
                        grid: { color: "rgba(148,163,184,0.15)" },
                      },
                      y: {
                        ticks: { stepSize: 1, color: "#334155" },
                        grid: { color: "rgba(148,163,184,0.12)" },
                      },
                    },
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="popular" className="space-y-4">
          <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center text-slate-900 text-xl">
                <BarChart3 className="w-6 h-6 mr-3 text-blue-700" />
                Most Borrowed Books
              </CardTitle>
              <p className="text-base text-slate-700">
                Top 10 most popular books this month
              </p>
            </CardHeader>
            <CardContent>
              {safeStats.mostBorrowedBooks.length > 0 ? (
                <div className="h-96 rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-3">
                  <Chart
                    type="bar"
                    data={barChartData}
                    options={{
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          titleFont: { size: 14 },
                          bodyFont: { size: 14 },
                        },
                      },
                      scales: {
                        y: {
                          ticks: { stepSize: 1, color: "#334155" },
                          grid: { color: "rgba(148,163,184,0.12)" },
                        },
                        x: {
                          ticks: {
                            maxRotation: 0,
                            autoSkip: true,
                            autoSkipPadding: 8,
                            color: "#334155",
                          },
                          grid: { color: "rgba(148,163,184,0.15)" },
                        },
                      },
                    }}
                  />
                </div>
              ) : (
                <div className="text-center text-slate-600 py-10">
                  <BookOpen className="w-14 h-14 mx-auto mb-4 text-slate-300" />
                  <p className="text-lg font-medium">
                    No borrowing data available yet
                  </p>
                  <p className="text-base">
                    Start borrowing books to see trends
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-900 text-xl">
                Recent Activity
              </CardTitle>
              <p className="text-base text-slate-700">
                Latest library transactions and events
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {safeStats.recentActivity.length > 0 ? (
                  safeStats.recentActivity.map((activity, index) => (
                    <div
                      key={`${activity.id}-${index}`}
                      className="flex items-center space-x-4 p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                      <div
                        className={`w-2 h-2 rounded-full ${
                          activity.status === "completed"
                            ? "bg-green-500"
                            : "bg-yellow-500"
                        }`}
                      />
                      <div className="flex-1">
                        <div className="text-base font-semibold text-slate-900">
                          {activity.description}
                        </div>
                        <div className="text-sm text-slate-600 mt-1">
                          {new Date(activity.timestamp).toLocaleString()}
                        </div>
                      </div>
                      <Badge
                        variant={
                          activity.status === "completed"
                            ? "default"
                            : "secondary"
                        }
                        className="text-sm"
                      >
                        {activity.status}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-slate-600 py-10">
                    <Activity className="w-14 h-14 mx-auto mb-4 text-slate-300" />
                    <p className="text-lg font-medium">No recent activity</p>
                    <p className="text-base">
                      Activity will appear here as users interact with the
                      system
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
