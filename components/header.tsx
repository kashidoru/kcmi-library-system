"use client";

import { Button } from "@/components/ui/button";
import { User, LogOut, Settings, BookOpen, ChevronRight } from "lucide-react";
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
      LIBRARIAN: "bg-blue-100 text-blue-800",
      TEACHER: "bg-green-100 text-green-800",
      STUDENT: "bg-purple-100 text-purple-800",
    };
    return (
      <Badge className={roleColors[user.role] || "bg-gray-100 text-gray-800"}>
        {user.role}
      </Badge>
    );
  };

  return (
    <header className="bg-white border-b border-slate-200 px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-md overflow-hidden bg-white">
              <Image src="/images/logo.png" alt="Logo" width={32} height={32} />
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                Library Management System
              </h1>
              {(activeModule || activeSubmodule) && (
                <div className="flex items-center text-xs text-slate-500 mt-0.5">
                  <span className="font-medium">
                    {activeModule
                      ? activeModule.replace(/-/g, " ")
                      : "Dashboard"}
                  </span>
                  {activeSubmodule && (
                    <>
                      <ChevronRight className="w-3 h-3 mx-1" />
                      <span className="font-medium">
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
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer">
                <User className="w-4 h-4 mr-2" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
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
