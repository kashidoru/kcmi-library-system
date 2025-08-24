"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download, Shield, ArrowRight, Library } from "lucide-react";

export default function LandingPage() {
  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: 'url("/images/background.jpg")' }}
    >
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative h-12 w-12">
              <Image
                src="/images/logo.png"
                alt="LibraryNext Logo"
                fill
                className="object-contain"
                priority
              />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">KCMI Library</h1>
          </div>
          <Link href="/login">
            <Button variant="outline" className="hidden md:flex">
              <Shield className="h-4 w-4 mr-2" />
              Librarian Login
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <Badge
            variant="secondary"
            className="mb-6 px-4 py-2 text-sm font-medium"
          >
            Mobile Library App
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Your Library in Your Pocket
          </h1>
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
            Download our mobile app to borrow books, track your reading, and
            manage your library account.
          </p>

          {/* App Download Button */}
          <div className="flex justify-center mb-8">
            <Button
              size="lg"
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg font-semibold"
              onClick={() => window.open("/api/download/android", "_blank")}
            >
              <Download className="h-5 w-5 mr-3" />
              Download App
            </Button>
          </div>
        </div>
      </section>

      {/* Background Image Section */}
      <section className="container mx-auto px-4 py-8">
        <div className="relative h-64 md:h-96 rounded-lg overflow-hidden shadow-lg">
          <Image
            src="/images/background.jpg"
            alt="Library Background"
            fill
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
            <div className="text-center text-white">
              <h2 className="text-2xl md:text-3xl font-bold mb-2">
                Modern Library Experience
              </h2>
              <p className="text-lg">
                Access thousands of books with just a tap
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Librarian Section */}
      <section className="container mx-auto px-4 py-12">
        <Card className="max-w-md mx-auto border-0 shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <Shield className="h-8 w-8 text-slate-600" />
            </div>
            <CardTitle className="text-xl">Librarian Access</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/login">
              <Button
                className="w-full bg-slate-800 hover:bg-slate-900 text-white"
                size="lg"
              >
                <Shield className="h-4 w-4 mr-2" />
                Login to Admin Portal
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t border-gray-200 bg-gray-50">
        <div className="text-center">
          <div className="flex items-center justify-center space-x-3 mb-2">
            <Library className="h-6 w-6 text-gray-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              KCMI Library
            </h3>
          </div>
          <p className="text-sm text-gray-500">
            &copy; 2024 KCMI Library. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
