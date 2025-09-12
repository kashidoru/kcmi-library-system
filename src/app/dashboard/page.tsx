"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import { UserManagement } from "@/components/modules/user-management";
import { OPAC } from "@/components/modules/opac";
import { BorrowLogs } from "@/components/modules/borrow-logs";
import { ReturnBooks } from "@/components/modules/return-books";
import { ReturnLogs } from "@/components/modules/return-logs";
import { OverdueTracking } from "@/components/modules/overdue-tracking";
import { FineManagement } from "@/components/modules/fine-management";
import { BookRequests } from "@/components/modules/book-requests";
import { LostDamagedBooks } from "@/components/modules/lost-damaged-books";
import { BookReservations } from "@/components/modules/book-reservations";
import { RequestsHub } from "@/components/modules/requests-hub";
import { ReportsAnalysis } from "@/components/modules/reports-analysis";
import { BookInventoryEnhanced } from "@/components/modules/book-inventory-enhanced";
import { BorrowBooksEnhanced } from "@/components/modules/borrow-books-enhanced";
import { DashboardStats } from "@/components/modules/dashboard-stats";
import { BookConditionHistory } from "@/components/modules/book-condition-history";
import { LibrarianProfile } from "@/components/modules/librarian-profile";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { SkeletonDashboard } from "@/components/ui/skeleton";
import { LoadingArea } from "@/components/ui/loading-overlay";
import { PerformanceOptimizer } from "@/components/ui/performance-optimizer";

function DashboardContent() {
  const [activeModule, setActiveModule] = useState("dashboard");
  const [activeSubmodule, setActiveSubmodule] = useState("");
  const searchParams = useSearchParams();

  // Handle URL parameters for module selection
  useEffect(() => {
    const moduleParam = searchParams.get("module");
    console.log("🏠 Dashboard: URL parameter 'module' =", moduleParam);

    if (moduleParam) {
      console.log("🔄 Dashboard: Setting active module to", moduleParam);
      setActiveModule(moduleParam);
      setActiveSubmodule("");
    }
  }, [searchParams]);

  const renderContent = () => {
    const moduleKey = activeSubmodule || activeModule;

    switch (moduleKey) {
      case "dashboard":
        return (
          <div className="p-6">
            <DashboardStats />
          </div>
        );

      // User Management
      case "students-accounts":
        return <UserManagement type="student" />;
      case "teacher-accounts":
        return <UserManagement type="teacher" />;
      case "librarian-accounts":
        return <UserManagement type="librarian" />;
      case "librarian-profile":
        return <LibrarianProfile />;

      // Books
      case "book-inventory":
        return <BookInventoryEnhanced />;
      case "opac":
        return <OPAC />;
      case "book-condition-history":
        return <BookConditionHistory />;

      // Borrowing and Returning
      case "borrow-books":
        return <BorrowBooksEnhanced />;
      case "borrow-logs":
        return <BorrowLogs />;
      case "return-books":
        return <ReturnBooks />;
      case "return-logs":
        return <ReturnLogs />;

      // Overdue and Fines
      case "overdue-tracking":
        return <OverdueTracking />;
      case "fine-management":
        return <FineManagement />;

      // Other modules
      case "book-requests":
        return <RequestsHub initialTab="requests" />;

      case "lost-damaged-books":
        return <LostDamagedBooks />;
      case "book-reservations":
        return <RequestsHub initialTab="reservations" />;
      case "reports-analysis":
        return <ReportsAnalysis />;
      case "total-borrowed":
        return <ReportsAnalysis initialReport="total-borrowed" />;
      case "most-borrowed":
        return <ReportsAnalysis initialReport="most-borrowed" />;
      case "unreturned":
        return <ReportsAnalysis initialReport="unreturned" />;
      case "lost-damaged":
        return <ReportsAnalysis initialReport="lost-damaged" />;
      case "overdue-fines":
        return <ReportsAnalysis initialReport="overdue-fines" />;
      case "book-condition":
        return <ReportsAnalysis initialReport="book-condition" />;

      default:
        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold">Module Not Found</h1>
            <p className="text-gray-600">
              The requested module could not be found.
            </p>
          </div>
        );
    }
  };

  const handleNavigate = (module: string, submodule?: string) => {
    setActiveModule(module);
    if (submodule) {
      setActiveSubmodule(submodule);
    }
  };

  return (
    <ProtectedRoute>
      <PerformanceOptimizer targetLoadTime={3000}>
        <div className="flex h-screen bg-gray-50">
          <Sidebar
            activeModule={activeModule}
            activeSubmodule={activeSubmodule}
            setActiveModule={setActiveModule}
            setActiveSubmodule={setActiveSubmodule}
          />
          <div className="flex-1 flex flex-col overflow-hidden">
            <Header onNavigate={handleNavigate} />
            <main className="flex-1 overflow-auto">{renderContent()}</main>
          </div>
        </div>
      </PerformanceOptimizer>
    </ProtectedRoute>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
