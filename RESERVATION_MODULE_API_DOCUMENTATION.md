# 📚 Reservation Module API Documentation

**Date:** 2025-01-27  
**Status:** ✅ Complete Implementation  
**Base URL:** `https://kcmi-library-system.vercel.app`

---

## 🎯 Overview

The Reservation Module provides comprehensive book reservation functionality for both mobile app users and web-based librarian management. It includes user reservation management, librarian approval/rejection workflows, and status tracking.

---

## 📱 Mobile App APIs (Student/Teacher Access)

### 1. Create Book Reservation

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/reserve`

**Purpose:** Create a new book reservation for a user

**Request Body:**

```json
{
  "expectedReturnDate": "2025-02-15T00:00:00.000Z",
  "initialCondition": "GOOD",
  "conditionNotes": "Book appears to be in good condition"
}
```

**Required Fields:**

- `expectedReturnDate` (string): ISO date when book is expected to be returned
- `initialCondition` (string, optional): Book condition - `EXCELLENT|GOOD|FAIR|POOR|DAMAGED`
- `conditionNotes` (string, optional): Additional notes about book condition

**Success Response (200):**

```json
{
  "success": true,
  "message": "Book reserved successfully",
  "data": {
    "reservationId": "res_abc123",
    "bookId": "book_456",
    "userId": "user_789",
    "reservationDate": "2025-01-27T10:00:00.000Z",
    "expectedReturnDate": "2025-02-15T00:00:00.000Z",
    "status": "ACTIVE",
    "initialCondition": "GOOD",
    "conditionNotes": "Book appears to be in good condition"
  }
}
```

**Error Responses:**

- `400 MISSING_REQUIRED_FIELD`: Missing expectedReturnDate
- `400 INVALID_CONDITION_VALUE`: Invalid condition value
- `404 USER_NOT_FOUND`: User not found
- `403 USER_INACTIVE`: User account is inactive
- `404 BOOK_NOT_FOUND`: Book not found
- `400 BOOK_AVAILABLE`: Book is available (should borrow directly)
- `400 DUPLICATE_RESERVATION`: User already has active reservation
- `400 OVERDUE_BOOKS`: User has overdue books
- `400 ALREADY_BORROWED`: User already borrowed this book

---

### 2. Get User Reservations

**Endpoint:** `GET /api/mobile/users/{userId}/reservations?status={status}`

**Purpose:** Retrieve user's reservations with optional status filtering

**Query Parameters:**

- `status` (optional): Filter by status - `all|ACTIVE|READY|FULFILLED|CANCELLED|EXPIRED`

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "reservations": [
      {
        "id": "res_abc123",
        "bookId": "book_456",
        "bookTitle": "Advanced Mathematics",
        "bookAuthor": "Dr. John Smith",
        "bookCover": "",
        "status": "ACTIVE",
        "reservationDate": "2025-01-27T10:00:00.000Z",
        "expectedReturnDate": "2025-02-15T00:00:00.000Z",
        "daysUntilExpected": 19,
        "isExpired": false,
        "initialCondition": "GOOD",
        "conditionNotes": null,
        "fulfilledDate": null,
        "cancelledDate": null,
        "cancelledReason": null
      }
    ]
  }
}
```

**Error Responses:**

- `404 USER_NOT_FOUND`: User not found
- `500 INTERNAL_ERROR`: Server error

---

### 3. Cancel Reservation

**Endpoint:** `DELETE /api/mobile/users/{userId}/reservations/{reservationId}`

**Purpose:** Cancel an active reservation

**Request Body:**

```json
{
  "reason": "No longer needed"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Reservation cancelled successfully",
  "data": {
    "reservationId": "res_abc123",
    "status": "CANCELLED",
    "cancelledDate": "2025-01-27T11:00:00.000Z",
    "cancelledReason": "No longer needed"
  }
}
```

**Error Responses:**

- `404 USER_NOT_FOUND`: User not found
- `404 RESERVATION_NOT_FOUND`: Reservation not found
- `400 RESERVATION_FULFILLED`: Cannot cancel fulfilled reservation
- `400 RESERVATION_ALREADY_CANCELLED`: Reservation already cancelled

---

## 🖥️ Web Admin APIs (Librarian/Admin Access)

### 4. List All Reservations (Admin)

**Endpoint:** `GET /api/book-reservations?status={status}&userId={id}&bookId={id}&page={page}&limit={limit}&search={search}`

**Purpose:** Retrieve all reservations with filtering and pagination

**Query Parameters:**

- `status` (optional): Filter by status - `all|ACTIVE|READY|FULFILLED|CANCELLED|EXPIRED`
- `userId` (optional): Filter by specific user ID
- `bookId` (optional): Filter by specific book ID
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50)
- `search` (optional): Search by user name, email, book title, author, or ISBN

**Success Response (200):**

```json
{
  "reservations": [
    {
      "id": "res_abc123",
      "borrowerId": "user_789",
      "borrowerName": "John Doe",
      "borrowerEmail": "john@school.edu",
      "borrowerRole": "STUDENT",
      "bookTitle": "Advanced Mathematics",
      "bookAuthor": "Dr. John Smith",
      "bookId": "book_456",
      "bookIsbn": "978-1234567890",
      "bookAvailableCopies": 2,
      "bookTotalCopies": 5,
      "reservationDate": "2025-01-27T10:00:00.000Z",
      "expiryDate": "2025-02-03T10:00:00.000Z",
      "status": "ACTIVE",
      "priority": 1,
      "notificationsSent": 0,
      "notes": null
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 50,
  "totalPages": 1
}
```

---

### 5. Create Reservation (Admin)

**Endpoint:** `POST /api/book-reservations`

**Purpose:** Create a reservation on behalf of a user (admin function)

**Request Body:**

```json
{
  "bookId": "book_456",
  "userId": "user_789",
  "priority": 1,
  "notes": "High priority reservation"
}
```

**Required Fields:**

- `bookId` (string): Book ID
- `userId` (string): User ID

**Optional Fields:**

- `priority` (number): Reservation priority (default: 1)
- `notes` (string): Additional notes

**Success Response (201):**

```json
{
  "id": "res_abc123",
  "bookId": "book_456",
  "userId": "user_789",
  "reservationDate": "2025-01-27T10:00:00.000Z",
  "expiryDate": "2025-02-03T10:00:00.000Z",
  "status": "ACTIVE",
  "priority": 1,
  "notificationsSent": 0,
  "notes": "High priority reservation",
  "user": {
    "id": "user_789",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@school.edu",
    "role": "STUDENT"
  },
  "book": {
    "id": "book_456",
    "title": "Advanced Mathematics",
    "author": "Dr. John Smith",
    "isbn": "978-1234567890"
  }
}
```

**Error Responses:**

- `400`: Missing required fields
- `404`: Book not found
- `400`: Book is available (should borrow directly)
- `409`: User already has active reservation

---

### 6. Update Reservation Status (Admin)

**Endpoint:** `PATCH /api/book-reservations`

**Purpose:** Update reservation status in bulk

**Request Body:**

```json
{
  "id": "res_abc123",
  "status": "READY",
  "notes": "Book ready for pickup",
  "librarianId": "librarian_001"
}
```

**Required Fields:**

- `id` (string): Reservation ID
- `status` (string): New status
- `librarianId` (string): Librarian processing the request

**Optional Fields:**

- `notes` (string): Librarian notes

---

### 7. Approve/Reject Individual Reservation

**Endpoint:** `PATCH /api/book-reservations/{id}`

**Purpose:** Approve or reject a specific reservation

**Request Body:**

```json
{
  "status": "READY",
  "notes": "Book is ready for pickup at front desk",
  "librarianId": "librarian_001"
}
```

**Status Values:**

- `READY`: Book is available and ready for pickup
- `ACTIVE`: Reservation approved but book not yet available (queued)
- `REJECTED`: Reservation rejected
- `CANCELLED`: Reservation cancelled

**Success Response (200) - READY Status:**

```json
{
  "success": true,
  "message": "Reservation approved and ready for pickup.",
  "data": {
    "reservation": {
      "id": "res_abc123",
      "status": "READY",
      "librarianId": "librarian_001",
      "librarianNotes": "Book is ready for pickup at front desk",
      "fulfilledDate": "2025-01-27T12:00:00.000Z"
    },
    "bookTitle": "Advanced Mathematics",
    "availableCopies": 3,
    "totalCopies": 5,
    "queued": false,
    "user": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@school.edu"
    }
  }
}
```

**Success Response (200) - ACTIVE Status (Queued):**

```json
{
  "success": true,
  "message": "Reservation approved and queued. User will be notified when book becomes available.",
  "data": {
    "reservation": {
      "id": "res_abc123",
      "status": "ACTIVE",
      "librarianId": "librarian_001",
      "librarianNotes": "Reservation queued"
    },
    "bookTitle": "Advanced Mathematics",
    "availableCopies": 0,
    "totalCopies": 5,
    "queued": true,
    "user": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@school.edu"
    }
  }
}
```

---

### 8. Get Single Reservation Details

**Endpoint:** `GET /api/book-reservations/{id}`

**Purpose:** Retrieve detailed information about a specific reservation

**Success Response (200):**

```json
{
  "id": "res_abc123",
  "bookId": "book_456",
  "userId": "user_789",
  "reservationDate": "2025-01-27T10:00:00.000Z",
  "expiryDate": "2025-02-03T10:00:00.000Z",
  "status": "ACTIVE",
  "priority": 1,
  "notificationsSent": 0,
  "notes": null,
  "librarianId": null,
  "librarianNotes": null,
  "fulfilledDate": null,
  "cancelledDate": null,
  "cancelledReason": null,
  "user": {
    "id": "user_789",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@school.edu",
    "role": "STUDENT"
  },
  "book": {
    "id": "book_456",
    "title": "Advanced Mathematics",
    "author": "Dr. John Smith",
    "isbn": "978-1234567890",
    "availableCopies": 2,
    "totalCopies": 5
  }
}
```

---

## 🔄 Reservation Status Flow

### Status Definitions:

- **ACTIVE**: Reservation created and waiting for approval/processing
- **READY**: Book is available and ready for pickup
- **FULFILLED**: Reservation completed (book picked up)
- **CANCELLED**: Reservation cancelled by user or admin
- **EXPIRED**: Reservation expired (past expiry date)

### Status Transitions:

1. **ACTIVE** → **READY**: Book becomes available, librarian marks as ready
2. **ACTIVE** → **CANCELLED**: User or admin cancels reservation
3. **READY** → **FULFILLED**: User picks up the book
4. **ACTIVE** → **EXPIRED**: Reservation expires after 7 days

---

## 🔐 Authentication & Authorization

### Mobile App (Student/Teacher):

- Requires valid user ID in URL path
- User must be ACTIVE status
- No additional authentication headers required

### Web Admin (Librarian/Admin):

- Requires librarian/admin role
- Librarian ID must be provided in request body for status updates
- Access restricted to web interface only

---

## 📊 Business Rules

### Reservation Creation:

- User must be ACTIVE
- Book must not be available (availableCopies = 0)
- User cannot have duplicate active reservations for same book
- User cannot have overdue books
- User cannot already have borrowed the book

### Reservation Processing:

- READY status only if book has available copies
- ACTIVE status if book not available (queued)
- Expiry date set to 7 days from creation
- Priority system for queue management

### Status Updates:

- Only librarians can update reservation status
- READY status requires available book copies
- Cancellation releases any reserved book copy

---

## 🚨 Error Handling

All APIs return consistent error format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message"
  }
}
```

Common error codes:

- `MISSING_REQUIRED_FIELD`
- `INVALID_CONDITION_VALUE`
- `USER_NOT_FOUND`
- `USER_INACTIVE`
- `BOOK_NOT_FOUND`
- `BOOK_AVAILABLE`
- `DUPLICATE_RESERVATION`
- `OVERDUE_BOOKS`
- `ALREADY_BORROWED`
- `RESERVATION_NOT_FOUND`
- `RESERVATION_FULFILLED`
- `RESERVATION_ALREADY_CANCELLED`
- `INTERNAL_ERROR`

---

## 📝 Implementation Notes

### Database Schema:

- Uses `bookreservation` table for reservation data
- Links to `user` and `book` tables
- Includes `bookcopy` relationship for copy management
- Supports priority and notification tracking

### Mobile Integration:

- Optimized for mobile app consumption
- Includes computed fields (daysUntilExpected, isExpired)
- Consistent success/error response format
- User-friendly error messages

### Admin Features:

- Comprehensive filtering and search
- Pagination support
- Bulk operations
- Detailed audit trail
- Queue management for unavailable books

---

**Last Updated:** 2025-01-27  
**Version:** 1.0  
**Maintainer:** KCMI Library System Development Team
