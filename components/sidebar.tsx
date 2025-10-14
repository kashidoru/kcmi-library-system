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
      id: "registration",
      name: "Registration Approval",
      icon: UserCheck,
      submodules: [
        { id: "student-registrations", name: "Student Registrations" },
        { id: "teacher-registrations", name: "Teacher Registrations" },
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
        collapsed ? "w-20" : "w-56"
      } bg-white border-r border-slate-200 flex flex-col transition-all duration-200`}
    >
      {/* Header */}
      <div className="p-6 border-b border-slate-200 bg-white">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <Home className="w-7 h-7 text-white" />
          </button>
          {!collapsed && (
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Library Management
              </h2>
              <p className="text-sm text-slate-600 font-medium">
                King's College of Marbel
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-3">
        <div className="px-2 space-y-1">
          {modules.map((module) => (
            <div key={module.id} className="space-y-1">
              <Button
                variant="ghost"
                title={module.name}
                className={`w-full justify-start px-3 py-2 h-auto rounded-md transition-colors group items-start relative ${
                  activeModule === module.id && !activeSubmodule
                    ? "bg-slate-100 text-slate-900 shadow-sm"
                    : "text-slate-700 hover:bg-slate-50"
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
                  } text-slate-600`}
                />
                {!collapsed && (
                  <span className="flex-1 text-left font-medium whitespace-normal break-words leading-snug">
                    {module.name}
                  </span>
                )}
                {module.submodules.length > 0 &&
                  !collapsed &&
                  (expandedModules.includes(module.id) ? (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  ))}
                {!collapsed && module.badgeCount && module.badgeCount > 0 && (
                  <NotificationBadge count={module.badgeCount} />
                )}
              </Button>

              {module.submodules.length > 0 &&
                expandedModules.includes(module.id) &&
                !collapsed && (
                  <div className="ml-6 mt-1 space-y-1 border-l border-slate-200 pl-3">
                    {module.submodules.map((submodule) => (
                      <Button
                        key={submodule.id}
                        variant="ghost"
                        className={`w-full justify-start p-2 h-auto text-sm rounded-md transition-colors relative ${
                          activeSubmodule === submodule.id
                            ? "bg-slate-100 text-slate-900"
                            : "text-slate-600 hover:bg-slate-50"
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
      <div className="border-t border-slate-200 bg-white p-3">
        <Button
          variant="ghost"
          className={`w-full justify-start p-2 h-auto rounded-md transition-colors group ${
            activeModule === "librarian-profile"
              ? "bg-slate-100 text-slate-900"
              : "text-slate-700 hover:bg-slate-50"
          }`}
          onClick={() => handleModuleClick("librarian-profile")}
        >
          <User
            className={`w-5 h-5 ${collapsed ? "" : "mr-3"} text-slate-600`}
          />
          {!collapsed && (
            <span className="flex-1 text-left font-semibold">My Profile</span>
          )}
        </Button>
        {/* Collapse button removed; the Home icon in the header is now the toggle */}
      </div>
    </div>
  );
}
