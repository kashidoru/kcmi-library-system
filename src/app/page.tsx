"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";
import { Download, Shield, Library } from "lucide-react";

export default function LandingPage() {
  return (
    <div
      className="min-h-screen bg-contain bg-center bg-no-repeat relative"
      style={{ backgroundImage: 'url("/images/background.jpg")' }}
    >
      {/* Overlay for better text visibility */}
      <div className="absolute inset-0 bg-black bg-opacity-50"></div>
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative h-10 w-10">
                  <Image
                    src="/images/logo.png"
                    alt="KCMI Library Logo"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">
                    KCMI Library
                  </h1>
                  <p className="text-sm text-gray-600">
                    King's College of Marbel Inc.
                  </p>
                </div>
              </div>
              <Link href="/login">
                <Button className="hidden md:flex bg-blue-600 hover:bg-blue-700 text-white px-4 py-2">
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
            KCMI Library App
          </h1>
          <p className="text-lg text-white mb-8 max-w-2xl mx-auto">
            Download now to register and access your library account.
          </p>

            {/* App Download Button */}
            <div className="flex justify-center mb-8">
              <Button
                size="lg"
                className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg font-semibold"
                onClick={() => window.open("/api/download/android", "_blank")}
              >
                <Download className="h-5 w-5 mr-2" />
                Download App
              </Button>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-gray-100 border-t border-gray-200 mt-auto">
          <div className="container mx-auto px-4 py-6">
            <div className="text-center">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  KCMI Library
                </h3>
                <p className="text-sm text-gray-600 mb-1">
                  King's College of Marbel Inc.
                </p>
                <p className="text-xs text-gray-500">Founded 1959</p>
              </div>
              <div className="border-t border-gray-300 pt-3">
                <p className="text-sm text-gray-600">
                  &copy; 2024 KCMI Library. All rights reserved.
                </p>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
