"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { useAuth } from "@/components/auth/auth-context";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // If user is already logged in, redirect to dashboard
    if (user && !isLoading && mounted) {
      router.push("/dashboard");
    }
  }, [user, isLoading, router, mounted]);

  // During SSR and initial mount, show nothing to prevent hydration mismatch
  if (!mounted) {
    return null;
  }

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // If user is not logged in, show login form
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950">
        {/* Top hero header */}
        <div className="relative h-72 md:h-80 w-full overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-teal-400 to-emerald-400" />
          <img
            src="/images/background.jpg"
            alt="Hero waves"
            className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-overlay"
          />
          <div className="relative z-10 max-w-6xl mx-auto px-4 h-full flex items-center">
            <div>
              <h1 className="text-white text-3xl md:text-4xl font-extrabold tracking-tight">
                Welcome!
              </h1>
              <p className="text-white/90 mt-2 max-w-xl">
                Use these awesome forms to login or create new account in your project for free.
              </p>
            </div>
          </div>
        </div>

        {/* Centered dark card that overlaps hero */}
        <div className="-mt-24 md:-mt-28 pb-16 px-4">
          <div className="max-w-md mx-auto">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl shadow-black/30">
              <div className="p-6 md:p-8">
                <LoginForm />
              </div>
            </div>
            <div className="mt-6 text-center">
              <Link href="/">
                <Button variant="ghost" className="text-slate-300 hover:text-white">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // This should not be reached, but just in case
  return null;
}
