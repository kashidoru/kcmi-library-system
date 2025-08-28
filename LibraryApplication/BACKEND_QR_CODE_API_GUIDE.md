## Backend QR Code + Registration Uploads – Final Contract

Base URL: `https://kcmi-library-system.vercel.app`

Auth

- Use `Authorization: Bearer <token>` on protected routes
- JSON envelope: `{ success: boolean, data?: any, message?: string }`

QR Endpoints

1. GET `/api/mobile/users/:userId/profile`

- Returns `data.qrCodeImage` (base64) and `data.qrCodeData` (JSON)
- Also returns `data.display.fullName` and `data.display.role`

2. GET `/api/mobile/books/:bookId`

- Returns `data.copies[]` with `id, copyNumber, status, location, condition`
- Each copy includes `qrCodeData` and may include `qrCodeImage`

Image Upload 3) POST `/api/upload` (multipart/form-data)

- Fields: `file`, `type` (`studentPhoto` | `idPhoto`), `userId` (optional)
- Response: `{ success: true, data: { url, publicId } }`
- Client must NOT set `Content-Type` manually

Users 4) POST `/api/users` and PATCH `/api/users/:id`

- Accept `studentPhoto`/`idPhoto` as publicId, URL, or base64; server uploads base64 to Cloudinary

CORS

- Preflight supported; headers include `Content-Type, Authorization`

Updated: 2025-08-27

---

## 📑 Backend Handoff: Reports Restricted to Borrowed Books

Reference: `https://kcmi-library-system.vercel.app`

### 1) Mobile Behavior (Updated)

- Reports list loads current user's borrowed books only
- Submits report for a selected item with `bookId` and current `userId`

### 2) Required Endpoints & Contracts

- GET `/api/mobile/users/:userId/books?status=borrowed&includeHistory=false`

  - Headers: `Authorization: Bearer <token>`, `Content-Type: application/json`
  - Response:

  ```json
  {
    "success": true,
    "data": {
      "borrowedBooks": [
        {
          "id": "borrow_txn_123",
          "bookId": "book_123",
          "bookTitle": "The Great Gatsby",
          "bookAuthor": "F. Scott Fitzgerald",
          "borrowDate": "2025-04-10T09:00:00Z",
          "dueDate": "2025-04-24T09:00:00Z",
          "returnDate": null,
          "status": "borrowed"
        }
      ]
    }
  }
  ```

- POST `/api/mobile/users/:userId/books/:bookId/report`
  - Headers: `Authorization: Bearer <token>`, `Content-Type: application/json`
  - Body:
  ```json
  { "reportType": "LOST" | "DAMAGED", "description": "optional string" }
  ```
  - Response:
  ```json
  { "success": true, "data": { "reportId": "rpt_123", "status": "PENDING" } }
  ```
  - Errors:
  ```json
  {
    "success": false,
    "message": "You can only report books you have borrowed."
  }
  ```

### 3) Authorization Rules

- Only the borrower can report the book
- Server validates there is an active borrow `(userId, bookId)`

### 4) CORS & Envelope

- CORS enabled with preflight (OPTIONS) and `Authorization` header allowed
- All responses are JSON envelopes: `{ success, data? , message? }`

### 5) Testing Checklist

- GET returns only currently borrowed items
- Reporting a non-borrowed book returns 403
- Reporting a borrowed book returns success and creates a record

---
