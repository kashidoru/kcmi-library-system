# Reservation Queue System - Frontend Integration Guide

## Overview

This guide explains the new reservation approval and queue system that allows librarians to approve reservations even when books are currently borrowed. The system implements a queue mechanism where approved reservations wait for books to become available, with automatic notifications when ready for pickup.

---

## 1. System Flow Overview

### A. New Reservation Approval Process

```
1. User makes reservation → Status: PENDING
2. Librarian reviews reservation → Can approve regardless of book availability
3. If book available → Status: READY (immediate pickup)
4. If book borrowed → Status: ACTIVE (queued, waiting for availability)
5. When book returned → Next queued reservation → Status: READY
6. User notified → Can pickup book
```

### B. Reservation Status Flow

```
PENDING → ACTIVE → READY → FULFILLED
   ↓         ↓        ↓
CANCELLED  EXPIRED  CANCELLED
```

**Status Meanings:**

- **PENDING**: Waiting for librarian approval
- **ACTIVE**: Approved but queued (book not available)
- **READY**: Approved and ready for pickup
- **FULFILLED**: Book picked up successfully
- **CANCELLED**: Reservation cancelled
- **EXPIRED**: Reservation expired

---

## 2. API Endpoints

### A. Update Reservation Status

```typescript
PATCH /api/book-reservations/[id]
Content-Type: application/json
Authorization: Bearer <jwt_token>

Request Body:
{
  "status": "READY", // or "CANCELLED", "REJECTED"
  "notes": "string", // Optional: Librarian notes
  "librarianId": "string" // Required: Librarian processing the reservation
}

Response (Success - Book Available):
{
  "success": true,
  "message": "Reservation approved and ready for pickup.",
  "data": {
    "reservation": { /* reservation object */ },
    "bookTitle": "Book Title",
    "availableCopies": 2,
    "totalCopies": 5,
    "queued": false,
    "user": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com"
    }
  }
}

Response (Success - Book Not Available, Queued):
{
  "success": true,
  "message": "Reservation approved and queued. User will be notified when book becomes available.",
  "data": {
    "reservation": { /* reservation object */ },
    "bookTitle": "Book Title",
    "availableCopies": 0,
    "totalCopies": 5,
    "queued": true,
    "user": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com"
    }
  }
}

Response (Error):
{
  "error": "Reservation not found",
  "status": 404
}
```

### B. Get Reservations List

```typescript
GET /api/book-reservations?status=ACTIVE&userId=user123
Authorization: Bearer <jwt_token>

Response:
{
  "success": true,
  "data": [
    {
      "id": "res_123",
      "bookId": "book_456",
      "userId": "user_789",
      "status": "ACTIVE",
      "reservationDate": "2025-01-11T10:00:00Z",
      "expectedReturnDate": "2025-01-25T10:00:00Z",
      "priority": 1,
      "notes": "High priority request",
      "librarianNotes": "Approved by librarian",
      "fulfilledDate": null,
      "book": {
        "id": "book_456",
        "title": "Advanced Mathematics",
        "author": "John Smith",
        "isbn": "978-1234567890",
        "availableCopies": 0,
        "totalCopies": 3
      },
      "user": {
        "id": "user_789",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com",
        "role": "STUDENT"
      }
    }
  ]
}
```

---

## 3. Frontend Components

### A. Reservation Review Dialog

```tsx
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Clock, CheckCircle, Users } from "lucide-react";

interface ReservationReviewDialogProps {
  reservation: {
    id: string;
    bookTitle: string;
    author: string;
    user: {
      firstName: string;
      lastName: string;
      email: string;
    };
    status: string;
    reservationDate: string;
    priority: number;
    book: {
      availableCopies: number;
      totalCopies: number;
    };
  } | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove: (notes: string) => Promise<void>;
  onReject: (notes: string) => Promise<void>;
}

export const ReservationReviewDialog: React.FC<
  ReservationReviewDialogProps
> = ({ reservation, isOpen, onClose, onApprove, onReject }) => {
  const [reviewNotes, setReviewNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  if (!reservation) return null;

  const isBookAvailable = reservation.book.availableCopies > 0;
  const queuePosition = reservation.priority;

  const handleApprove = async () => {
    if (!reviewNotes.trim()) {
      alert("Please add review notes before approving.");
      return;
    }

    setIsProcessing(true);
    try {
      await onApprove(reviewNotes);
      setReviewNotes("");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!reviewNotes.trim()) {
      alert("Please add review notes before rejecting.");
      return;
    }

    setIsProcessing(true);
    try {
      await onReject(reviewNotes);
      setReviewNotes("");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Review Reservation</DialogTitle>
          <p className="text-sm text-gray-600">
            Review and take action on this book reservation
          </p>
        </DialogHeader>

        <div className="space-y-6">
          {/* Reservation Details */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold mb-3">Reservation Details</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Reservation ID:</span>
                <p className="text-gray-600">{reservation.id}</p>
              </div>
              <div>
                <span className="font-medium">Borrower:</span>
                <p className="text-gray-600">
                  {reservation.user.firstName} {reservation.user.lastName}
                </p>
              </div>
              <div>
                <span className="font-medium">Book Title:</span>
                <p className="text-gray-600">{reservation.bookTitle}</p>
              </div>
              <div>
                <span className="font-medium">Author:</span>
                <p className="text-gray-600">{reservation.author}</p>
              </div>
              <div>
                <span className="font-medium">Priority:</span>
                <Badge variant={queuePosition === 1 ? "default" : "secondary"}>
                  {queuePosition}
                </Badge>
              </div>
              <div>
                <span className="font-medium">Status:</span>
                <Badge variant="outline">{reservation.status}</Badge>
              </div>
            </div>
          </div>

          {/* Book Availability Status */}
          <div
            className={`p-4 rounded-lg border ${
              isBookAvailable
                ? "bg-green-50 border-green-200"
                : "bg-yellow-50 border-yellow-200"
            }`}
          >
            <div className="flex items-center space-x-2 mb-2">
              {isBookAvailable ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <Clock className="h-5 w-5 text-yellow-600" />
              )}
              <h3 className="font-semibold">
                {isBookAvailable ? "Book Available" : "Book Currently Borrowed"}
              </h3>
            </div>

            <div className="text-sm space-y-1">
              <p>
                <span className="font-medium">Available Copies:</span>{" "}
                {reservation.book.availableCopies}
              </p>
              <p>
                <span className="font-medium">Total Copies:</span>{" "}
                {reservation.book.totalCopies}
              </p>

              {!isBookAvailable && (
                <div className="mt-2 p-2 bg-yellow-100 rounded text-yellow-800">
                  <div className="flex items-center space-x-1">
                    <Users className="h-4 w-4" />
                    <span className="font-medium">
                      Queue Position: {queuePosition}
                    </span>
                  </div>
                  <p className="text-xs mt-1">
                    This reservation will be queued and the user will be
                    notified when the book becomes available.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Review Notes */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Review Notes <span className="text-red-500">*</span>
            </label>
            <Textarea
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Add your review notes here..."
              rows={3}
              className="w-full"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={onClose} disabled={isProcessing}>
              Cancel
            </Button>

            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={isProcessing}
            >
              {isProcessing ? "Processing..." : "Reject"}
            </Button>

            <Button
              onClick={handleApprove}
              disabled={isProcessing}
              className="bg-black hover:bg-gray-800"
            >
              {isProcessing ? "Processing..." : "Approve"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
```

### B. Reservation List Component

```tsx
import React, { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, CheckCircle, AlertCircle, Users } from "lucide-react";

interface Reservation {
  id: string;
  bookTitle: string;
  author: string;
  status: string;
  reservationDate: string;
  priority: number;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
  book: {
    availableCopies: number;
    totalCopies: number;
  };
}

interface ReservationListProps {
  reservations: Reservation[];
  onReview: (reservation: Reservation) => void;
  onRefresh: () => void;
}

export const ReservationList: React.FC<ReservationListProps> = ({
  reservations,
  onReview,
  onRefresh,
}) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case "ACTIVE":
        return <Users className="h-4 w-4 text-blue-500" />;
      case "READY":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "CANCELLED":
      case "EXPIRED":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "ACTIVE":
        return "bg-blue-100 text-blue-800";
      case "READY":
        return "bg-green-100 text-green-800";
      case "CANCELLED":
      case "EXPIRED":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "PENDING":
        return "Pending Review";
      case "ACTIVE":
        return "Queued";
      case "READY":
        return "Ready for Pickup";
      case "CANCELLED":
        return "Cancelled";
      case "EXPIRED":
        return "Expired";
      default:
        return status;
    }
  };

  return (
    <div className="space-y-4">
      {reservations.length === 0 ? (
        <div className="text-center py-8">
          <Clock className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No Reservations
          </h3>
          <p className="text-gray-500">
            No reservations found matching your criteria.
          </p>
        </div>
      ) : (
        reservations.map((reservation) => (
          <Card
            key={reservation.id}
            className="hover:shadow-md transition-shadow"
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">
                  {reservation.bookTitle}
                </CardTitle>
                <div className="flex items-center space-x-2">
                  {getStatusIcon(reservation.status)}
                  <Badge className={getStatusColor(reservation.status)}>
                    {getStatusText(reservation.status)}
                  </Badge>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Borrower</p>
                  <p className="text-sm">
                    {reservation.user.firstName} {reservation.user.lastName}
                  </p>
                  <p className="text-xs text-gray-400">
                    {reservation.user.email}
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500">Author</p>
                  <p className="text-sm">{reservation.author}</p>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Reservation Date
                  </p>
                  <p className="text-sm">
                    {new Date(reservation.reservationDate).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Book Availability Info */}
              <div className="bg-gray-50 p-3 rounded-lg mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Book Availability
                    </p>
                    <p className="text-sm text-gray-600">
                      {reservation.book.availableCopies} of{" "}
                      {reservation.book.totalCopies} copies available
                    </p>
                  </div>

                  {reservation.status === "ACTIVE" && (
                    <div className="text-right">
                      <p className="text-sm font-medium text-blue-700">
                        Queue Position
                      </p>
                      <Badge
                        variant="outline"
                        className="bg-blue-50 text-blue-700"
                      >
                        #{reservation.priority}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-2">
                {reservation.status === "PENDING" && (
                  <Button
                    onClick={() => onReview(reservation)}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Review
                  </Button>
                )}

                {reservation.status === "READY" && (
                  <Button
                    onClick={() => onReview(reservation)}
                    variant="outline"
                  >
                    View Details
                  </Button>
                )}

                {reservation.status === "ACTIVE" && (
                  <Button
                    onClick={() => onReview(reservation)}
                    variant="outline"
                  >
                    View Queue Status
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};
```

### C. Queue Status Component

```tsx
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, CheckCircle } from "lucide-react";

interface QueueStatusProps {
  reservations: Array<{
    id: string;
    user: {
      firstName: string;
      lastName: string;
    };
    status: string;
    priority: number;
    reservationDate: string;
  }>;
  bookTitle: string;
}

export const QueueStatus: React.FC<QueueStatusProps> = ({
  reservations,
  bookTitle,
}) => {
  const activeReservations = reservations.filter((r) => r.status === "ACTIVE");
  const readyReservations = reservations.filter((r) => r.status === "READY");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Users className="h-5 w-5" />
          <span>Queue Status for "{bookTitle}"</span>
        </CardTitle>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">
          {/* Ready for Pickup */}
          {readyReservations.length > 0 && (
            <div>
              <h4 className="font-medium text-green-700 mb-2 flex items-center space-x-2">
                <CheckCircle className="h-4 w-4" />
                <span>Ready for Pickup ({readyReservations.length})</span>
              </h4>
              <div className="space-y-2">
                {readyReservations.map((reservation) => (
                  <div
                    key={reservation.id}
                    className="bg-green-50 p-3 rounded-lg"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">
                        {reservation.user.firstName} {reservation.user.lastName}
                      </span>
                      <Badge className="bg-green-100 text-green-800">
                        Ready
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Queued Reservations */}
          {activeReservations.length > 0 && (
            <div>
              <h4 className="font-medium text-blue-700 mb-2 flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span>In Queue ({activeReservations.length})</span>
              </h4>
              <div className="space-y-2">
                {activeReservations
                  .sort((a, b) => a.priority - b.priority)
                  .map((reservation, index) => (
                    <div
                      key={reservation.id}
                      className="bg-blue-50 p-3 rounded-lg"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Badge
                            variant="outline"
                            className="bg-blue-100 text-blue-700"
                          >
                            #{reservation.priority}
                          </Badge>
                          <span className="font-medium">
                            {reservation.user.firstName}{" "}
                            {reservation.user.lastName}
                          </span>
                        </div>
                        <span className="text-sm text-gray-500">
                          {index === 0
                            ? "Next in line"
                            : `Position ${index + 1}`}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {activeReservations.length === 0 &&
            readyReservations.length === 0 && (
              <div className="text-center py-4 text-gray-500">
                <Users className="mx-auto h-8 w-8 mb-2" />
                <p>No active reservations for this book</p>
              </div>
            )}
        </div>
      </CardContent>
    </Card>
  );
};
```

---

## 4. Notification System

### A. Email Notification Service

```typescript
// lib/email-service.ts
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransporter({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendReservationReadyEmail = async (
  email: string,
  data: {
    userName: string;
    bookTitle: string;
    bookAuthor: string;
    reservationId: string;
    pickupLocation?: string;
  }
) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Your Reserved Book is Ready for Pickup",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #059669;">Book Ready for Pickup</h2>
        <p>Hello ${data.userName},</p>
        <p>Great news! Your reserved book is now available for pickup.</p>
        
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #374151;">Book Details</h3>
          <p><strong>Title:</strong> ${data.bookTitle}</p>
          <p><strong>Author:</strong> ${data.bookAuthor}</p>
          <p><strong>Reservation ID:</strong> ${data.reservationId}</p>
          ${
            data.pickupLocation
              ? `<p><strong>Pickup Location:</strong> ${data.pickupLocation}</p>`
              : ""
          }
        </div>
        
        <p>Please visit the library to pick up your book within the next 7 days. If you don't pick it up by then, the reservation will be cancelled and the book will be available for the next person in line.</p>
        
        <p>Thank you for using our library system!</p>
      </div>
    `,
  };

  return await transporter.sendMail(mailOptions);
};

export const sendReservationQueuedEmail = async (
  email: string,
  data: {
    userName: string;
    bookTitle: string;
    bookAuthor: string;
    reservationId: string;
    queuePosition: number;
  }
) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Your Book Reservation is Approved and Queued",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Reservation Approved</h2>
        <p>Hello ${data.userName},</p>
        <p>Your book reservation has been approved and added to the queue.</p>
        
        <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #1e40af;">Reservation Details</h3>
          <p><strong>Title:</strong> ${data.bookTitle}</p>
          <p><strong>Author:</strong> ${data.bookAuthor}</p>
          <p><strong>Reservation ID:</strong> ${data.reservationId}</p>
          <p><strong>Queue Position:</strong> #${data.queuePosition}</p>
        </div>
        
        <p>You will be notified via email as soon as the book becomes available for pickup. We'll hold your place in the queue until then.</p>
        
        <p>Thank you for your patience!</p>
      </div>
    `,
  };

  return await transporter.sendMail(mailOptions);
};
```

### B. Frontend Notification Component

```tsx
import React, { useState, useEffect } from "react";
import { Bell, X, CheckCircle, Clock, AlertCircle } from "lucide-react";

interface Notification {
  id: string;
  type: "reservation_ready" | "reservation_queued" | "reservation_cancelled";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  data?: any;
}

export const NotificationCenter: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Fetch notifications from API
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await fetch("/api/notifications", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications || []);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await fetch(`/api/notifications/${notificationId}/read`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "reservation_ready":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case "reservation_queued":
        return <Clock className="h-5 w-5 text-blue-500" />;
      case "reservation_cancelled":
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-900"
      >
        <Bell className="h-6 w-6" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border z-50">
          <div className="p-4 border-b">
            <h3 className="font-semibold">Notifications</h3>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                <Bell className="mx-auto h-8 w-8 mb-2" />
                <p>No notifications</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 border-b hover:bg-gray-50 cursor-pointer ${
                    !notification.read ? "bg-blue-50" : ""
                  }`}
                  onClick={() => markAsRead(notification.id)}
                >
                  <div className="flex items-start space-x-3">
                    {getNotificationIcon(notification.type)}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">
                        {notification.title}
                      </p>
                      <p className="text-sm text-gray-600">
                        {notification.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(notification.timestamp).toLocaleString()}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
```

---

## 5. Complete Integration Example

### A. Main Reservations Page

```tsx
import React, { useState, useEffect } from "react";
import { ReservationReviewDialog } from "./components/ReservationReviewDialog";
import { ReservationList } from "./components/ReservationList";
import { QueueStatus } from "./components/QueueStatus";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Search, Filter } from "lucide-react";

export const ReservationsPage: React.FC = () => {
  const [reservations, setReservations] = useState([]);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReservations();
  }, [statusFilter, searchTerm]);

  const fetchReservations = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (searchTerm) params.append("search", searchTerm);

      const response = await fetch(`/api/book-reservations?${params}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setReservations(data.data || []);
      }
    } catch (error) {
      console.error("Error fetching reservations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = (reservation: any) => {
    setSelectedReservation(reservation);
    setIsReviewDialogOpen(true);
  };

  const handleApprove = async (notes: string) => {
    try {
      const response = await fetch(
        `/api/book-reservations/${selectedReservation.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            status: "READY",
            notes,
            librarianId: "current_librarian", // Get from auth context
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        if (data.data?.queued) {
          alert(
            `Reservation approved and queued. ${data.data.user.firstName} ${data.data.user.lastName} will be notified when the book becomes available.`
          );
        } else {
          alert("Reservation approved and ready for pickup.");
        }
        setIsReviewDialogOpen(false);
        fetchReservations();
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error("Error approving reservation:", error);
      alert("Failed to approve reservation. Please try again.");
    }
  };

  const handleReject = async (notes: string) => {
    try {
      const response = await fetch(
        `/api/book-reservations/${selectedReservation.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            status: "CANCELLED",
            notes,
            librarianId: "current_librarian", // Get from auth context
          }),
        }
      );

      if (response.ok) {
        alert("Reservation rejected.");
        setIsReviewDialogOpen(false);
        fetchReservations();
      } else {
        const data = await response.json();
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error("Error rejecting reservation:", error);
      alert("Failed to reject reservation. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">Loading...</div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Book Reservations</h1>
        <Button onClick={fetchReservations}>Refresh</Button>
      </div>

      {/* Filters */}
      <div className="flex space-x-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by book title, author, or user name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="PENDING">Pending Review</SelectItem>
            <SelectItem value="ACTIVE">Queued</SelectItem>
            <SelectItem value="READY">Ready for Pickup</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
            <SelectItem value="EXPIRED">Expired</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Reservations List */}
      <ReservationList
        reservations={reservations}
        onReview={handleReview}
        onRefresh={fetchReservations}
      />

      {/* Review Dialog */}
      <ReservationReviewDialog
        reservation={selectedReservation}
        isOpen={isReviewDialogOpen}
        onClose={() => setIsReviewDialogOpen(false)}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </div>
  );
};
```

---

## 6. Error Handling

### A. Common Error Scenarios

1. **Reservation Not Found (404)**

   - User tries to approve a reservation that doesn't exist
   - Handle with user-friendly message

2. **Book Not Available (400)**

   - All copies are currently borrowed
   - Show queue information and estimated wait time

3. **Permission Denied (403)**

   - User doesn't have permission to approve reservations
   - Redirect to appropriate page

4. **Network Errors**
   - API calls fail due to network issues
   - Show retry option

### B. Error Response Format

```typescript
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {
    "field": "specific error details"
  },
  "status": 400
}
```

---

## 7. Testing Checklist

### A. Reservation Approval Flow

- [ ] Approve reservation when book is available
- [ ] Approve reservation when book is borrowed (queued)
- [ ] Reject reservation with notes
- [ ] Handle missing review notes
- [ ] Show proper success/error messages

### B. Queue System

- [ ] Display queue position correctly
- [ ] Show book availability status
- [ ] Update queue when reservations are processed
- [ ] Handle priority ordering

### C. Notifications

- [ ] Send email when reservation is ready
- [ ] Send email when reservation is queued
- [ ] Display notifications in UI
- [ ] Mark notifications as read

### D. Error Handling

- [ ] Handle API errors gracefully
- [ ] Show appropriate error messages
- [ ] Retry failed requests
- [ ] Validate input data

---

## 8. Environment Variables

```env
# Email Configuration
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_app_password

# Database
DATABASE_URL=your_database_url

# Notification Settings
NOTIFICATION_RETENTION_DAYS=30
QUEUE_NOTIFICATION_ENABLED=true
```

---

This guide provides complete frontend integration for the new reservation queue system. The system now allows librarians to approve reservations regardless of book availability, implements a proper queue mechanism, and includes comprehensive notification handling.
