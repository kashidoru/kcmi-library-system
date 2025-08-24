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
        <header className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-900 shadow-2xl border-b-4 border-yellow-400">
          <div className="container mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div className="relative h-20 w-20 rounded-full overflow-hidden bg-white shadow-xl border-4 border-yellow-400 transform hover:scale-105 transition-transform duration-300">
                  <Image
                    src="/images/logo.png"
                    alt="KCMI Library Logo"
                    fill
                    className="object-contain p-2"
                    priority
                  />
                </div>
                <div className="text-white">
                  <h1 className="text-3xl font-bold mb-1 drop-shadow-lg">
                    KCMI Library
                  </h1>
                  <p className="text-yellow-300 font-medium">
                    King's College of Marbel Inc.
                  </p>
                  <p className="text-blue-200 text-sm">Founded 1959</p>
                </div>
              </div>
              <Link href="/login">
                <Button className="hidden md:flex bg-yellow-400 hover:bg-yellow-300 text-blue-900 border-0 font-bold px-8 py-3 shadow-lg transform hover:scale-105 transition-all duration-300">
                  <Shield className="h-5 w-5 mr-3" />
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
        <footer className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-900 shadow-2xl border-t-4 border-yellow-400 mt-16">
          <div className="container mx-auto px-6 py-8">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-4 mb-4">
                <div className="relative h-12 w-12 rounded-full bg-white p-2 shadow-lg">
                  <Library className="h-8 w-8 text-blue-900" />
                </div>
                <h3 className="text-2xl font-bold text-white drop-shadow-lg">
                  KCMI Library
                </h3>
              </div>
              <div className="grid md:grid-cols-3 gap-6 mb-6">
                <div className="text-center">
                  <h4 className="text-yellow-300 font-semibold mb-2">
                    Contact
                  </h4>
                  <p className="text-blue-200 text-sm">(083) 228-1922</p>
                  <p className="text-blue-200 text-sm">kingsmarbel@yahoo.com</p>
                </div>
                <div className="text-center">
                  <h4 className="text-yellow-300 font-semibold mb-2">
                    Location
                  </h4>
                  <p className="text-blue-200 text-sm">
                    Marbel, South Cotabato
                  </p>
                  <p className="text-blue-200 text-sm">Philippines</p>
                </div>
                <div className="text-center">
                  <h4 className="text-yellow-300 font-semibold mb-2">
                    Established
                  </h4>
                  <p className="text-blue-200 text-sm">
                    King's College of Marbel Inc.
                  </p>
                  <p className="text-blue-200 text-sm">Founded 1959</p>
                </div>
              </div>
              <div className="border-t border-yellow-400 pt-4">
                <p className="text-blue-200 text-sm">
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
