"use client";

import { useState, useMemo } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BookRequests } from "@/components/modules/book-requests";
import { BookReservations } from "@/components/modules/book-reservations";

interface RequestsHubProps {
  initialTab?: "reservations" | "requests";
}

export function RequestsHub({ initialTab = "reservations" }: RequestsHubProps) {
  const [tab, setTab] = useState<"reservations" | "requests">(initialTab);

  const title = useMemo(() => {
    return tab === "reservations" ? "Reservations & Renewals" : "Book Requests";
  }, [tab]);

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-4">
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
          </TabsList>

          <TabsContent value="reservations" className="mt-0">
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-4">
                <BookReservations />
              </div>
            </div>
          </TabsContent>
          <TabsContent value="requests" className="mt-0">
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-4">
                <BookRequests />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default RequestsHub;


