"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";
import { Download, Shield, Library } from "lucide-react";

export default function LandingPage() {
  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat relative"
      style={{ backgroundImage: 'url("/images/background.jpg")' }}
    >
      {/* Overlay for better text visibility */}
      <div className="absolute inset-0 bg-black bg-opacity-40"></div>
      <div className="relative z-10">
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
              <h1 className="text-2xl font-bold text-white">KCMI Library</h1>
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
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Your Library in Your Pocket
            </h1>
            <p className="text-lg text-white mb-8 max-w-2xl mx-auto">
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

        {/* Footer */}
        <footer className="container mx-auto px-4 py-8 border-t border-white border-opacity-20">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-3 mb-2">
              <Library className="h-6 w-6 text-white" />
              <h3 className="text-lg font-semibold text-white">KCMI Library</h3>
            </div>
            <p className="text-sm text-white text-opacity-80">
              &copy; 2024 KCMI Library. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
