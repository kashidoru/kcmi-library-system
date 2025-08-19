"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  const [expandedModules, setExpandedModules] = useState<string[]>(["user"]);

  const toggleModule = (module: string) => {
    setExpandedModules((prev) =>
      prev.includes(module)
        ? prev.filter((m) => m !== module)
        : [...prev, module]
    );
  };

  const handleModuleClick = (module: string) => {
    setActiveModule(module);
    setActiveSubmodule("");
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
        { id: "borrow-books", name: "Borrow Books" },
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
      id: "requests",
      name: "Book Requests",
      icon: FileText,
      submodules: [],
    },
    {
      id: "lost-damaged",
      name: "Lost & Damaged Books",
      icon: AlertTriangle,
      submodules: [],
    },
    {
      id: "reservations",
      name: "Book Reservations",
      icon: Calendar,
      submodules: [],
    },
    {
      id: "reports",
      name: "Reports & Analysis",
      icon: BarChart3,
      submodules: [],
    },
  ];

  return (
    <div className="w-64 bg-gradient-to-b from-slate-50 to-white border-r border-slate-200 flex flex-col shadow-lg">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 bg-white">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg">
            <Home className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Library Management
            </h2>
            <p className="text-sm text-slate-600 font-medium">
              King's College of Marbel
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-4">
        <div className="px-4 space-y-1">
          {modules.map((module) => (
            <div key={module.id} className="space-y-1">
              <Button
                variant="ghost"
                className={`w-full justify-start p-3 h-auto rounded-xl transition-all duration-200 group ${
                  activeModule === module.id && !activeSubmodule
                    ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900 hover:shadow-md"
                }`}
                onClick={() => {
                  if (module.submodules.length > 0) {
                    toggleModule(module.id);
                  } else {
                    handleModuleClick(
                      module.id === "requests"
                        ? "book-requests"
                        : module.id === "lost-damaged"
                        ? "lost-damaged-books"
                        : module.id === "reservations"
                        ? "book-reservations"
                        : module.id === "reports"
                        ? "reports-analysis"
                        : module.id
                    );
                  }
                }}
              >
                <module.icon
                  className={`w-5 h-5 mr-3 ${
                    activeModule === module.id && !activeSubmodule
                      ? "text-white"
                      : "text-slate-500 group-hover:text-slate-700"
                  }`}
                />
                <span className="flex-1 text-left font-semibold">
                  {module.name}
                </span>
                {module.submodules.length > 0 &&
                  (expandedModules.includes(module.id) ? (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  ))}
              </Button>

              {module.submodules.length > 0 &&
                expandedModules.includes(module.id) && (
                  <div className="ml-6 mt-2 space-y-1 border-l-2 border-slate-200 pl-4">
                    {module.submodules.map((submodule) => (
                      <Button
                        key={submodule.id}
                        variant="ghost"
                        className={`w-full justify-start p-2 h-auto text-sm rounded-lg transition-all duration-200 ${
                          activeSubmodule === submodule.id
                            ? "bg-blue-50 text-blue-700 border-r-2 border-blue-500 shadow-sm"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                        onClick={() =>
                          handleSubmoduleClick(module.id, submodule.id)
                        }
                      >
                        <span className="ml-2 font-medium">
                          {submodule.name}
                        </span>
                      </Button>
                    ))}
                  </div>
                )}
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Special Profile Section - Bottom Left */}
      <div className="border-t border-slate-200 bg-white p-4">
        <Button
          variant="ghost"
          className={`w-full justify-start p-3 h-auto rounded-xl transition-all duration-200 group ${
            activeModule === "librarian-profile"
              ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/25"
              : "text-slate-700 hover:bg-slate-100 hover:text-slate-900 hover:shadow-md"
          }`}
          onClick={() => handleModuleClick("librarian-profile")}
        >
          <User
            className={`w-5 h-5 mr-3 ${
              activeModule === "librarian-profile"
                ? "text-white"
                : "text-slate-500 group-hover:text-slate-700"
            }`}
          />
          <span className="flex-1 text-left font-semibold">My Profile</span>
        </Button>
      </div>
    </div>
  );
}
