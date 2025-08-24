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
        <header className="bg-black shadow-lg border-b-2 border-white">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="relative h-12 w-12 rounded-full overflow-hidden bg-white shadow-md border-2 border-white transform hover:scale-105 transition-transform duration-300">
                  <Image
                    src="/images/logo.png"
                    alt="KCMI Library Logo"
                    fill
                    className="object-contain p-1"
                    priority
                  />
                </div>
                <div className="text-white">
                  <h1 className="text-xl font-bold mb-0 drop-shadow-lg">
                    KCMI Library
                  </h1>
                  <p className="text-gray-300 text-sm">
                    King's College of Marbel Inc.
                  </p>
                </div>
              </div>
              <Link href="/login">
                <Button className="hidden md:flex bg-white hover:bg-gray-100 text-black border-0 font-semibold px-6 py-2 shadow-md transform hover:scale-105 transition-all duration-300">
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
            <p className="text-lg text-white mb-8 max-w-2xl mx-auto">
              Download our mobile app to borrow books and manage your library
              account.
            </p>

            {/* App Download Button */}
            <div className="flex justify-center mb-8">
              <Button
                size="lg"
                className="bg-white hover:bg-gray-100 text-gray-900 px-10 py-4 text-xl font-bold shadow-lg transform hover:scale-105 transition-all duration-200 border-2 border-gray-300"
                onClick={() => window.open("/api/download/android", "_blank")}
              >
                <Download className="h-6 w-6 mr-3" />
                Download Mobile App
              </Button>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-black shadow-lg border-t-2 border-white mt-8">
          <div className="container mx-auto px-4 py-4">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-3 mb-2">
                <div className="relative h-8 w-8 rounded-full bg-white p-1 shadow-md">
                  <Library className="h-6 w-6 text-black" />
                </div>
                <h3 className="text-lg font-bold text-white">
                  KCMI Library
                </h3>
              </div>
              <div className="mb-2">
                <p className="text-gray-300 text-sm">
                  King's College of Marbel Inc. | Founded 1959
                </p>
              </div>
              <div className="border-t border-white pt-2">
                <p className="text-gray-400 text-xs">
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
