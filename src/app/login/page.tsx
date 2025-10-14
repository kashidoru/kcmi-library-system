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
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <Link href="/">
            <Button variant="ghost" className="mb-6">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>

        {/* Purity-style two-column layout */}
        <div className="mx-auto max-w-6xl px-4 pb-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            {/* Left: Welcome + form card */}
            <div className="flex flex-col justify-center">
              <div className="mb-6">
                <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">
                  Welcome Back
                </h1>
                <p className="text-slate-600 mt-2">
                  Enter your email and password to sign in
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white shadow-lg">
                <div className="p-6 md:p-8">
                  <LoginForm />
                </div>
              </div>
            </div>

            {/* Right: Hero image from landing page */}
            <div className="hidden md:block relative rounded-2xl overflow-hidden shadow-lg border border-slate-200">
              <div
                className="absolute inset-0 bg-teal-500/70 mix-blend-multiply"
                aria-hidden
              />
              <img
                src="/images/background.jpg"
                alt="Library background"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // This should not be reached, but just in case
  return null;
}
