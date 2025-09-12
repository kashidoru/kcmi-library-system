"use client";

import { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookRequests } from "./book-requests";
import { BookReservations } from "./book-reservations";

export function RequestsHub() {
  const [activeTab, setActiveTab] = useState("requests");

  const pageTitle = useMemo(() => {
    if (activeTab === "reservations") return "Reservations & Renewals";
    return "Book Requests";
  }, [activeTab]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">{pageTitle}</h2>
        <div className="hidden md:block">
          <TabsList>
            <TabsTrigger
              value="requests"
              onClick={() => setActiveTab("requests")}
              className={activeTab === "requests" ? "" : "opacity-70"}
            >
              Books
            </TabsTrigger>
            <TabsTrigger
              value="reservations"
              onClick={() => setActiveTab("reservations")}
              className={activeTab === "reservations" ? "" : "opacity-70"}
            >
              Copies
            </TabsTrigger>
          </TabsList>
        </div>
      </div>

      <Tabs value={activeTab} className="w-full">
        <TabsContent value="requests" className="mt-0">
          <BookRequests />
        </TabsContent>
        <TabsContent value="reservations" className="mt-0">
          <BookReservations />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default RequestsHub;


