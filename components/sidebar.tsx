"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { NotificationBadge } from "@/components/ui/notification-badge";
import { useRealTimeNotifications } from "@/hooks/use-real-time-notifications";
import {
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  Users,
  BookOpen,
  ArrowRightLeft,
  Clock,
  FileText,
  AlertTriangle,
  Calendar,
  BarChart3,
  Home,
  User,
  UserCheck,
} from "lucide-react";
import Image from "next/image";

interface SidebarProps {
  activeModule: string;
  activeSubmodule: string;
  setActiveModule: (module: string) => void;
  setActiveSubmodule: (submodule: string) => void;
}

export function Sidebar({
  activeModule,
  activeSubmodule,
  setActiveModule,
  setActiveSubmodule,
}: SidebarProps) {
  const [expandedModules, setExpandedModules] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const { notificationCounts, markModuleAsRead } = useRealTimeNotifications();

  const toggleModule = (module: string) => {
    setExpandedModules((prev) =>
      prev.includes(module)
        ? prev.filter((m) => m !== module)
        : [...prev, module]
    );
  };

  const handleModuleClick = async (module: string) => {
    setActiveModule(module);
    setActiveSubmodule("");

    // Mark notifications as read when accessing the module
    const moduleMap: { [key: string]: string } = {
      "borrow-books": "borrow-requests",
      "book-reservations": "reservations",
      "lost-damaged-books": "lost-damaged",
      "reports-analysis": "reports",
    };

    const notificationModule = moduleMap[module];
    if (notificationModule) {
      await markModuleAsRead(notificationModule);
    }
  };

  const handleSubmoduleClick = (module: string, submodule: string) => {
    setActiveModule(module);
    setActiveSubmodule(submodule);
  };

  const modules = [
    {
      id: "dashboard",
      name: "Dashboard",
      icon: LayoutDashboard,
      submodules: [],
    },
    {
      id: "user",
      name: "User Management",
      icon: Users,
      submodules: [
        { id: "students-accounts", name: "Students Accounts" },
        { id: "teacher-accounts", name: "Teacher Accounts" },
        { id: "librarian-accounts", name: "Librarian Accounts" },
      ],
    },
    {
      id: "books",
      name: "Books",
      icon: BookOpen,
      submodules: [
        { id: "book-inventory", name: "Book Inventory" },
        { id: "opac", name: "OPAC" },
        { id: "book-condition-history", name: "Condition History" },
      ],
    },
    {
      id: "borrowing",
      name: "Book Borrowing & Returning",
      icon: ArrowRightLeft,
      submodules: [
        {
          id: "borrow-books",
          name: "Borrow Books",
          badgeCount: notificationCounts.borrowRequests,
        },
        { id: "borrow-logs", name: "Borrow Logs" },
        { id: "return-books", name: "Return Books" },
        { id: "return-logs", name: "Return Logs" },
      ],
    },
    {
      id: "overdue",
      name: "Overdue & Fines",
      icon: Clock,
      submodules: [
        { id: "overdue-tracking", name: "Overdue Tracking" },
        { id: "fine-management", name: "Fine Management" },
      ],
    },
    {
      id: "requests-hub",
      name: "Requests",
      icon: FileText,
      badgeCount: notificationCounts.reservations,
      submodules: [],
    },
    {
      id: "lost-damaged",
      name: "Lost & Damaged Books",
      icon: AlertTriangle,
      badgeCount: notificationCounts.lostDamaged,
      submodules: [],
    },

    {
      id: "reports",
      name: "Reports & Analysis",
      icon: BarChart3,
      submodules: [
        { id: "total-borrowed", name: "Total Borrowed Books" },
        { id: "most-borrowed", name: "Most Borrowed Books" },
        { id: "unreturned", name: "Unreturned Books" },
        { id: "lost-damaged", name: "Lost & Damaged Books" },
        { id: "overdue-fines", name: "Overdue & Fine Collection" },
        { id: "book-condition", name: "Book Condition History" },
      ],
    },
  ];

  return (
    <div
      className={`${
        collapsed ? "w-20" : "w-64"
      } purity-sidebar flex flex-col transition-all duration-300 ease-in-out`}
    >
      {/* Header */}
      <div className="purity-card-header">
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-16 h-16 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-brand-400 transition-all duration-200 overflow-hidden"
          >
            <Image 
              src="/images/logo.png" 
              alt="KCMI Logo" 
              width={48} 
              height={48}
              className="w-12 h-12 object-contain rounded-full"
            />
          </button>
          {!collapsed && (
            <div>
              <h2 className="text-xl font-bold text-foreground">
                Library Management
              </h2>
              <p className="text-sm text-muted-foreground font-medium">
                King's College of Marbel
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-4">
        <div className="px-3 space-y-2">
          {modules.map((module) => (
            <div key={module.id} className="space-y-1">
              <Button
                variant="ghost"
                title={module.name}
                className={`w-full justify-start px-4 py-3 h-auto rounded-xl transition-all duration-200 group items-start relative ${
                  activeModule === module.id && !activeSubmodule
                    ? "purity-sidebar-item-active"
                    : "purity-sidebar-item"
                }`}
                onClick={() => {
                  if (module.submodules.length > 0) {
                    toggleModule(module.id);
                  } else {
                    handleModuleClick(
                      module.id === "requests-hub"
                        ? "book-reservations"
                        : module.id === "lost-damaged"
                        ? "lost-damaged-books"
                        : module.id === "reports"
                        ? "reports-analysis"
                        : module.id
                    );
                  }
                }}
              >
                <module.icon
                  className={`w-5 h-5 ${
                    collapsed ? "" : "mr-3"
                  } ${
                    activeModule === module.id && !activeSubmodule
                      ? "text-primary-foreground"
                      : "text-muted-foreground group-hover:text-foreground"
                  } transition-colors duration-200`}
                />
                <span
                  className={`flex-1 text-left font-semibold whitespace-normal break-words leading-snug ${
                    activeModule === module.id && !activeSubmodule
                      ? "text-primary-foreground"
                      : "text-foreground"
                  } ${collapsed ? "sr-only" : ""}`}
                >
                  {module.name}
                </span>
                {module.submodules.length > 0 &&
                  !collapsed &&
                  (expandedModules.includes(module.id) ? (
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  ))}
                {!collapsed && module.badgeCount && module.badgeCount > 0 && (
                  <NotificationBadge count={module.badgeCount} />
                )}
              </Button>

              {module.submodules.length > 0 &&
                expandedModules.includes(module.id) &&
                !collapsed && (
                  <div className="ml-6 mt-2 space-y-1 border-l-2 border-border pl-4">
                    {module.submodules.map((submodule) => (
                      <Button
                        key={submodule.id}
                        variant="ghost"
                        className={`w-full justify-start p-3 h-auto text-sm rounded-lg transition-all duration-200 relative ${
                          activeSubmodule === submodule.id
                            ? "bg-accent text-accent-foreground shadow-sm"
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                        }`}
                        onClick={() => {
                          if (module.id === "reports") {
                            try {
                              sessionStorage.setItem(
                                "reports:selected",
                                submodule.id
                              );
                            } catch {}
                            setActiveModule("reports-analysis");
                            setActiveSubmodule(submodule.id);
                          } else {
                            handleSubmoduleClick(module.id, submodule.id);
                          }
                        }}
                      >
                        <span className="ml-2 font-medium">
                          {submodule.name}
                        </span>
                        {submodule.badgeCount && submodule.badgeCount > 0 && (
                          <NotificationBadge count={submodule.badgeCount} />
                        )}
                      </Button>
                    ))}
                  </div>
                )}
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Special Profile Section - Bottom Left */}
      <div className="border-t border-border bg-card p-4">
        <Button
          variant="ghost"
          className={`w-full justify-start p-3 h-auto rounded-xl transition-all duration-200 group ${
            activeModule === "librarian-profile"
              ? "purity-sidebar-item-active"
              : "purity-sidebar-item"
          }`}
          onClick={() => handleModuleClick("librarian-profile")}
        >
          <User
            className={`w-5 h-5 ${
              collapsed ? "" : "mr-3"
            } text-muted-foreground group-hover:text-foreground transition-colors duration-200`}
          />
          {!collapsed && (
            <span className="flex-1 text-left font-semibold text-foreground">
              My Profile
            </span>
          )}
        </Button>
        {/* Collapse button removed; the Home icon in the header is now the toggle */}
      </div>
    </div>
  );
}
