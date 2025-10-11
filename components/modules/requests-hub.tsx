"use client";

import { useState, useMemo } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BookRequests } from "@/components/modules/book-requests";
import { BookReservations } from "@/components/modules/book-reservations";
import { BorrowRequests } from "@/components/modules/borrow-requests";

interface RequestsHubProps {
  initialTab?: "reservations" | "requests" | "borrow-requests";
}

export function RequestsHub({ initialTab = "reservations" }: RequestsHubProps) {
  const [tab, setTab] = useState<"reservations" | "requests" | "borrow-requests">(initialTab);

  const title = useMemo(() => {
    switch (tab) {
      case "reservations":
        return "Reservations & Renewals";
      case "requests":
        return "Book Requests";
      case "borrow-requests":
        return "Borrow Requests";
      default:
        return "Requests Hub";
    }
  }, [tab]);

  return (
    <div className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
            <p className="text-sm text-slate-600">Unified workspace for reservations, renewals, and book requests.</p>
          </div>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList className="mb-3 bg-slate-100/60">
            <TabsTrigger value="reservations" className="data-[state=active]:bg-white data-[state=active]:shadow">Reservations</TabsTrigger>
            <TabsTrigger value="requests" className="data-[state=active]:bg-white data-[state=active]:shadow">Book Requests</TabsTrigger>
            <TabsTrigger value="borrow-requests" className="data-[state=active]:bg-white data-[state=active]:shadow">Borrow Requests</TabsTrigger>
        </TabsList>

          <TabsContent value="reservations" className="mt-0">
            <BookReservations />
          </TabsContent>
          <TabsContent value="requests" className="mt-0">
            <BookRequests />
          </TabsContent>
          <TabsContent value="borrow-requests" className="mt-0">
            <BorrowRequests />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default RequestsHub;


