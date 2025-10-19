"use client";

import { Button } from "@/components/ui/button";
import { User, LogOut, BookOpen, ChevronRight } from "lucide-react";
import Image from "next/image";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/components/auth/auth-context";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { NotificationDropdown } from "@/components/notifications/notification-dropdown";

interface HeaderProps {
  onNavigate?: (module: string, submodule?: string) => void;
  activeModule?: string;
  activeSubmodule?: string;
}

export function Header({
  onNavigate,
  activeModule,
  activeSubmodule,
}: HeaderProps) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const getUserDisplayName = () => {
    if (!user) return "User";
    const email = user.email;
    const role =
      user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase();
    return `${email.split("@")[0]} (${role})`;
  };

  const getRoleBadge = () => {
    if (!user) return null;
    const roleColors: Record<string, string> = {
      LIBRARIAN: "purity-badge-info",
      TEACHER: "purity-badge-success",
      STUDENT: "purity-badge-warning",
    };
    return (
      <Badge className={`purity-badge ${roleColors[user.role] || "bg-muted text-muted-foreground"}`}>
        {user.role}
      </Badge>
    );
  };

  return (
    <header className="bg-transparent px-6 py-4">
      <div className="mx-4 mt-2 rounded-2xl border border-border bg-card shadow-sm px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center shadow-md">
              <Image 
                src="/images/logo.png" 
                alt="KCMI Logo" 
                width={24} 
                height={24}
                className="w-6 h-6 object-contain"
              />
            </div>
            <div>
              <h1 className="text-lg font-bold text-card-foreground">
                Library Management System
              </h1>
              {(activeModule || activeSubmodule) && (
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <span className="font-semibold">
                    {activeModule
                      ? activeModule.replace(/-/g, " ")
                      : "Dashboard"}
                  </span>
                  {activeSubmodule && (
                    <>
                      <ChevronRight className="w-4 h-4 mx-2" />
                      <span className="font-semibold">
                        {activeSubmodule.replace(/-/g, " ")}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {onNavigate && <NotificationDropdown onNavigate={onNavigate} />}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center space-x-3 hover:bg-slate-100 rounded-md px-2 py-1"
              >
                <div className="w-7 h-7 bg-slate-900 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-slate-900">
                    {getUserDisplayName()}
                  </div>
                  {getRoleBadge()}
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer text-red-600"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
