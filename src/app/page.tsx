"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";
import { Download, Shield, Library } from "lucide-react";

export default function LandingPage() {
  return (
    <div
      className="min-h-screen bg-cover md:bg-contain bg-center bg-no-repeat relative"
      style={{ backgroundImage: 'url("/images/background.jpg")' }}
    >
      {/* Overlay for better text visibility */}
      <div className="absolute inset-0 bg-black bg-opacity-50"></div>
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="container mx-auto px-4 py-3 md:py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 md:space-x-3">
                <div className="relative h-8 w-8 md:h-10 md:w-10">
                  <Image
                    src="/images/logo.png"
                    alt="KCMI Library Logo"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
                <div>
                  <h1 className="text-base md:text-lg font-bold text-gray-900">
                    KCMI Library
                  </h1>
                  <p className="text-xs md:text-sm text-gray-600">
                    King's College of Marbel Inc.
                  </p>
                </div>
              </div>
              <Link href="/login" className="hidden md:block">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 text-sm md:text-base md:px-4">
                  <Shield className="h-3 w-3 md:h-4 md:w-4 mr-1 md:mr-2" />
                  <span className="hidden sm:inline">Librarian</span> Login
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="container mx-auto px-4 py-8 md:py-16 flex md:block flex-1">
          <div className="text-center mb-8 md:mb-12 m-auto md:m-0">
            <Badge
              variant="secondary"
              className="mb-4 md:mb-6 px-3 md:px-4 py-2 text-xs md:text-sm font-medium bg-white text-gray-800"
            >
              King's College of Marbel Inc. Mobile Library
            </Badge>
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 md:mb-6">
              KCMI Library App
            </h1>
            <p className="text-base md:text-lg text-white mb-6 md:mb-8 max-w-2xl mx-auto px-2">
              Download now to register and access your library account.
            </p>

            {/* App Download Button */}
            <div className="flex justify-center mb-4 md:mb-6">
              <Button
                size="lg"
                className="bg-green-600 hover:bg-green-700 text-white px-6 md:px-8 py-3 text-base md:text-lg font-semibold w-full max-w-xs sm:w-auto"
                onClick={() =>
                  window.open(
                    "https://expo.dev/artifacts/eas/4t3EQp9eCxY2jbFV5vTcKE.apk",
                    "_blank"
                  )
                }
              >
                <Download className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                Download App
              </Button>
            </div>
            <p className="text-xs md:text-sm text-white/90 mb-2 md:mb-4 px-4 max-w-xl mx-auto">
              For students and users: Please download the mobile app to register
              and access your account.
            </p>
            <div className="hidden md:block">
              <Link
                href="/login"
                className="text-white underline/50 hover:underline text-sm"
              >
                Librarian Login (staff only)
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-gray-100 border-t border-gray-200 mt-auto">
          <div className="container mx-auto px-4 py-4 md:py-6">
            <div className="text-center">
              <div className="mb-3 md:mb-4">
                <h3 className="text-base md:text-lg font-semibold text-gray-800 mb-1 md:mb-2">
                  KCMI Library
                </h3>
                <p className="text-xs md:text-sm text-gray-600 mb-1">
                  King's College of Marbel Inc.
                </p>
                <p className="text-xs text-gray-500">Founded 1959</p>
              </div>
              <div className="border-t border-gray-300 pt-2 md:pt-3">
                <p className="text-xs md:text-sm text-gray-600">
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
