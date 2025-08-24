"use client";

import Link from "next/link";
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
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-8 w-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">LibraryNext</h1>
          </div>
          <Link href="/login">
            <Button variant="outline" className="hidden md:flex">
              Librarian Login
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <Badge variant="secondary" className="mb-4">
            <Smartphone className="h-4 w-4 mr-2" />
            Mobile App Available
          </Badge>
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Your Library in Your Pocket
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Borrow books, track your reading, and manage your library account
            with our mobile app. Available for Android and iOS devices.
          </p>

          {/* App Download Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button
              size="lg"
              className="bg-green-600 hover:bg-green-700 text-white"
              onClick={() => window.open("/api/download/android", "_blank")}
            >
              <Download className="h-5 w-5 mr-2" />
              Download for Android
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-2"
              onClick={() => window.open("/api/download/ios", "_blank")}
            >
              <Download className="h-5 w-5 mr-2" />
              Download for iOS
            </Button>
          </div>

          {/* Alternative Options */}
          <div className="space-y-4">
            <p className="text-sm text-gray-500">Don't have the app yet?</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button variant="ghost" size="sm">
                <Shield className="h-4 w-4 mr-2" />
                Use Expo Go
              </Button>
              <Button variant="ghost" size="sm">
                <BookOpen className="h-4 w-4 mr-2" />
                Web Version
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-3 gap-8">
          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <BookOpen className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle>Easy Borrowing</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Scan QR codes to borrow and return books instantly. Track your
                reading history and due dates.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Smartphone className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle>Mobile First</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Designed specifically for mobile devices. Works offline and
                syncs when you're back online.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <CardTitle>Student Friendly</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Simple interface designed for students. Quick registration and
                easy account management.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Librarian Section */}
      <section className="container mx-auto px-4 py-16">
        <Card className="max-w-md mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center">
              <Shield className="h-6 w-6 mr-2" />
              Librarian Access
            </CardTitle>
            <CardDescription>
              Manage the library system, approve registrations, and oversee book
              operations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/login">
              <Button className="w-full" size="lg">
                Librarian Login
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t">
        <div className="text-center text-gray-600">
          <p>&copy; 2024 LibraryNext. All rights reserved.</p>
          <p className="text-sm mt-2">
            Built with Next.js and React Native Expo
          </p>
        </div>
      </footer>
    </div>
  );
}
