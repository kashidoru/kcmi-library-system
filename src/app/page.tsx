"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Download,
  Smartphone,
  Users,
  BookOpen,
  Shield,
  ArrowRight,
  GraduationCap,
  Library,
  CheckCircle,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {/* LOGO PLACEMENT - Replace this with your logo */}
            <div className="relative h-10 w-10">
              <Image
                src="/images/logo.png"
                alt="LibraryNext Logo"
                fill
                className="object-contain"
                priority
              />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">LibraryNext</h1>
          </div>
          <Link href="/login">
            <Button variant="outline" className="hidden md:flex">
              <Shield className="h-4 w-4 mr-2" />
              Librarian Access
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <Badge
            variant="secondary"
            className="mb-6 px-4 py-2 text-sm font-medium"
          >
            <Smartphone className="h-4 w-4 mr-2" />
            Official Mobile Application
          </Badge>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            Digital Library Management
            <br />
            <span className="text-blue-600">For Modern Education</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
            Access your library resources anytime, anywhere. Our comprehensive
            mobile application enables students to borrow books, track reading
            progress, and manage their academic library accounts with ease.
            Available for Android and iOS platforms.
          </p>

          {/* App Download Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button
              size="lg"
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg font-semibold shadow-lg"
              onClick={() => window.open("/api/download/android", "_blank")}
            >
              <Download className="h-5 w-5 mr-3" />
              Download for Android
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-2 border-gray-300 px-8 py-3 text-lg font-semibold shadow-lg hover:bg-gray-50"
              onClick={() => window.open("/api/download/ios", "_blank")}
            >
              <Download className="h-5 w-5 mr-3" />
              Download for iOS
            </Button>
          </div>

          {/* Installation Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 max-w-2xl mx-auto">
            <h3 className="text-lg font-semibold text-blue-900 mb-3 flex items-center">
              <CheckCircle className="h-5 w-5 mr-2" />
              Installation Instructions
            </h3>
            <div className="grid md:grid-cols-2 gap-4 text-sm text-blue-800">
              <div>
                <h4 className="font-medium mb-2">Android Users:</h4>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Download the APK file</li>
                  <li>Enable "Install from Unknown Sources"</li>
                  <li>Open the APK to install</li>
                  <li>Launch the application</li>
                </ol>
              </div>
              <div>
                <h4 className="font-medium mb-2">iOS Users:</h4>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Download the IPA file</li>
                  <li>Use TestFlight for installation</li>
                  <li>Trust the developer certificate</li>
                  <li>Launch the application</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Comprehensive Library Management
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Our mobile application provides a complete solution for modern
            library management, designed specifically for educational
            institutions.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <Card className="text-center border-0 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader>
              <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <BookOpen className="h-8 w-8 text-blue-600" />
              </div>
              <CardTitle className="text-xl">Digital Book Management</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-base">
                Streamlined borrowing and returning process with QR code
                scanning. Real-time tracking of reading history, due dates, and
                academic progress.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center border-0 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader>
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Smartphone className="h-8 w-8 text-green-600" />
              </div>
              <CardTitle className="text-xl">
                Cross-Platform Accessibility
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-base">
                Optimized for both Android and iOS devices. Offline
                functionality with automatic synchronization when connectivity
                is restored.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center border-0 shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader>
              <div className="mx-auto w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                <GraduationCap className="h-8 w-8 text-purple-600" />
              </div>
              <CardTitle className="text-xl">Academic Integration</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-base">
                Seamless integration with educational workflows.
                Student-friendly interface with comprehensive account management
                and progress tracking.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Librarian Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Administrative Access
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Library administrators can access the comprehensive management
            system to oversee operations, approve registrations, and maintain
            the digital library.
          </p>
        </div>

        <Card className="max-w-lg mx-auto border-0 shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <Shield className="h-8 w-8 text-slate-600" />
            </div>
            <CardTitle className="text-xl">
              Librarian Management Portal
            </CardTitle>
            <CardDescription className="text-base">
              Access the administrative dashboard to manage library operations,
              approve student registrations, and oversee book inventory and
              transactions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/login">
              <Button
                className="w-full bg-slate-800 hover:bg-slate-900 text-white"
                size="lg"
              >
                <Shield className="h-4 w-4 mr-2" />
                Access Admin Portal
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-12 border-t border-gray-200 bg-gray-50">
        <div className="text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <Library className="h-6 w-6 text-gray-600" />
            <h3 className="text-lg font-semibold text-gray-900">LibraryNext</h3>
          </div>
          <p className="text-gray-600 mb-2">
            Modern Library Management System for Educational Institutions
          </p>
          <p className="text-sm text-gray-500">
            &copy; 2024 LibraryNext. All rights reserved. | Built with Next.js
            and React Native Expo
          </p>
        </div>
      </footer>
    </div>
  );
}
