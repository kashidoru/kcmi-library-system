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
      <div className="mb-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-slate-600">
          Unified workspace for reservations, renewals, and book requests.
        </p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList className="mb-4">
          <TabsTrigger value="reservations">Reservations</TabsTrigger>
          <TabsTrigger value="requests">Book Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="reservations" className="mt-0">
          <BookReservations />
        </TabsContent>
        <TabsContent value="requests" className="mt-0">
          <BookRequests />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default RequestsHub;


