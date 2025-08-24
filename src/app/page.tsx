"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";
import { Download, Shield, Library } from "lucide-react";

export default function LandingPage() {
  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat bg-fixed relative"
      style={{ backgroundImage: 'url("/images/background.jpg")' }}
    >
      {/* Overlay for better text visibility */}
      <div className="absolute inset-0 bg-black bg-opacity-50"></div>
      <div className="relative z-10">
        {/* Header */}
        <header className="bg-white shadow-lg">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="relative h-16 w-16 rounded-full overflow-hidden bg-white shadow-md">
                  <Image
                    src="/images/logo.png"
                    alt="KCMI Library Logo"
                    fill
                    className="object-contain p-1"
                    priority
                  />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    KCMI Library
                  </h1>
                  <p className="text-sm text-gray-600">
                    King's College of Marbel Inc.
                  </p>
                </div>
              </div>
              <Link href="/login">
                <Button className="hidden md:flex bg-black hover:bg-gray-800 text-white border-0">
                  <Shield className="h-4 w-4 mr-2" />
                  Librarian Login
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="container mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <Badge
              variant="secondary"
              className="mb-6 px-4 py-2 text-sm font-medium bg-white text-gray-800"
            >
              King's College of Marbel Inc. Mobile Library
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Your Library in Your Pocket
            </h1>
            <p className="text-lg text-white mb-8 max-w-3xl mx-auto leading-relaxed">
              Experience the digital transformation of King's College of Marbel
              Inc. Library. Download our mobile app to borrow books, track your
              reading progress, and manage your academic library account with
              ease.
            </p>

            {/* App Download Button */}
            <div className="flex justify-center mb-8">
              <Button
                size="lg"
                className="bg-green-600 hover:bg-green-700 text-white px-10 py-4 text-xl font-bold shadow-lg transform hover:scale-105 transition-all duration-200"
                onClick={() => window.open("/api/download/android", "_blank")}
              >
                <Download className="h-6 w-6 mr-3" />
                Download Mobile App
              </Button>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-white shadow-lg mt-16">
          <div className="container mx-auto px-4 py-6">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-3 mb-3">
                <Library className="h-6 w-6 text-gray-600" />
                <h3 className="text-lg font-semibold text-gray-900">
                  KCMI Library
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-2">
                King's College of Marbel Inc. | Founded 1959
              </p>
              <p className="text-xs text-gray-500">
                &copy; 2024 KCMI Library. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
