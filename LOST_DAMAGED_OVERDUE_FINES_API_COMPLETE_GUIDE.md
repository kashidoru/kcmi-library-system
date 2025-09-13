# Lost/Damaged Reports & Overdue/Fines API Complete Guide

## Overview

This guide provides comprehensive API documentation for Lost/Damaged Book Reports and Overdue/Fines management systems based on the current codebase implementation.

## Lost/Damaged Book Reports API

### 1. Get All Lost/Damaged Reports

**Endpoint:** `GET /api/lost-damaged-reports`

**Query Parameters:**

- `status` (optional): Filter by status (`PENDING`, `ON_PROCESS`, `RESOLVED`, `CANCELLED`)
- `reportType` (optional): Filter by report type (`LOST`, `DAMAGED`)
- `userId` (optional): Filter by specific user ID

**Example Request:**

```javascript
const response = await fetch(
  "/api/lost-damaged-reports?status=PENDING&reportType=LOST"
);
const reports = await response.json();
```

**Response Format:**

```json
[
  {
    "id": "report_uuid",
    "reportType": "LOST",
    "borrowerName": "John Doe",
    "borrowerEmail": "john@example.com",
    "borrowerRole": "STUDENT",
    "bookTitle": "General Mathematics",
    "bookAuthor": "Author Name",
    "bookId": "book-math-001",
    "bookIsbn": "978-1234567890",
    "bookCopyId": "copy-001",
    "bookCopyNumber": 1,
    "bookCopyCondition": "GOOD",
    "transactionId": "bt-1234567890",
    "borrowDate": "2025-01-01T00:00:00.000Z",
    "dueDate": "2025-01-15T00:00:00.000Z",
    "reportDate": "2025-01-20T00:00:00.000Z",
    "reportedBy": "BORROWER",
    "description": "Book was lost during commute",
    "replacementCost": 500.0,
    "fineAmount": 250.0,
    "status": "PENDING",
    "resolutionDate": null,
    "resolutionType": null,
    "resolutionNotes": null,
    "librarianName": null
  }
]
```

### 2. Create Lost/Damaged Report

**Endpoint:** `POST /api/lost-damaged-reports`

**Request Body:**

```json
{
  "reportType": "LOST",
  "bookId": "book-math-001",
  "bookCopyId": "copy-001",
  "userId": "user-123",
  "transactionId": "bt-1234567890",
  "reportedBy": "BORROWER",
  "description": "Book was lost during commute",
  "replacementCost": 500.0,
  "fineAmount": 250.0
}
```

**Response:** 201 Created with created report data

### 3. Get Single Lost/Damaged Report

**Endpoint:** `GET /api/lost-damaged-reports/[id]`

**Response:** Single report object with full details including related data

### 4. Update Lost/Damaged Report

**Endpoint:** `PATCH /api/lost-damaged-reports/[id]`

**Request Body:**

```json
{
  "status": "ON_PROCESS",
  "resolutionType": "FINE_PAID",
  "resolutionNotes": "Fine payment in progress",
  "librarianId": "librarian-123",
  "fineAmount": 250.0,
  "replacementCost": 500.0
}
```

**Response:** Updated report object

### 5. Resolve Lost/Damaged Report

**Endpoint:** `POST /api/lost-damaged-reports/[id]/resolve`

**Request Body:**

```json
{
  "librarianId": "librarian-123",
  "notes": "Report resolved after fine payment"
}
```

**Requirements:**

- Report must be in `PENDING` or `ON_PROCESS` status
- Associated fine must be `PAID`

**Response:**

```json
{
  "report": {
    /* updated report */
  },
  "message": "Report has been resolved successfully after fine payment."
}
```

### 6. Update Report Status

**Endpoint:** `PATCH /api/lost-damaged-reports/update-status`

**Request Body:**

```json
{
  "transactionId": "bt-1234567890",
  "status": "FINE_PAID_COMPLETE",
  "notes": "Fine payment completed - report fully resolved"
}
```

**Response:**

```json
{
  "message": "Lost/damaged report status updated successfully",
  "report": {
    /* updated report */
  }
}
```

### 7. Process Payment for Report

**Endpoint:** `POST /api/lost-damaged-reports/[id]/process-payment`

**Request Body:**

```json
{
  "librarianId": "librarian-123",
  "paymentAmount": 250.0,
  "paymentMethod": "CASH",
  "notes": "Payment processed"
}
```

## Fines API

### 1. Get All Fines

**Endpoint:** `GET /api/fines`

**Query Parameters:**

- `status` (optional): Filter by status (`PAID`, `UNPAID`)
- `userId` (optional): Filter by specific user ID

**Example Request:**

```javascript
const response = await fetch("/api/fines?status=UNPAID&userId=user-123");
const fines = await response.json();
```

**Response Format:**

```json
[
  {
    "id": "fine-uuid",
    "transactionId": "bt-1234567890",
    "userId": "user-123",
    "amount": 50.0,
    "amountPaid": 0.0,
    "amountDue": 50.0,
    "status": "UNPAID",
    "fineType": "Overdue fine",
    "notes": "Book returned 5 days late",
    "dateIssued": "2025-01-20T00:00:00.000Z",
    "datePaid": null,
    "paymentMethod": null,
    "daysOverdue": 5,
    "user": {
      "id": "user-123",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com"
    },
    "borrowtransaction": {
      "id": "bt-1234567890",
      "book": {
        "id": "book-math-001",
        "title": "General Mathematics",
        "author": "Author Name"
      }
    }
  }
]
```

### 2. Create Fine

**Endpoint:** `POST /api/fines`

**Request Body:**

```json
{
  "userId": "user-123",
  "transactionId": "bt-1234567890",
  "amount": 50.0,
  "status": "UNPAID",
  "reason": "Overdue fine",
  "notes": "Book returned 5 days late"
}
```

**Response:** 201 Created with created fine data

### 3. Get Single Fine

**Endpoint:** `GET /api/fines/[id]`

**Response:** Single fine object with full details

### 4. Update Fine

**Endpoint:** `PATCH /api/fines/[id]`

**Request Body:**

```json
{
  "amount": 50.0,
  "amountPaid": 25.0,
  "amountDue": 25.0,
  "status": "PAID",
  "datePaid": "2025-01-25T00:00:00.000Z",
  "paymentMethod": "CASH",
  "notes": "Partial payment received"
}
```

**Auto-Processing:**

- When status is changed to `PAID`, automatically updates associated lost/damaged reports
- Changes report resolution type to `REPLACEMENT` to indicate full resolution

## Overdue Fines API

### 1. Get Overdue Fines

**Endpoint:** `GET /api/overdue-fines`

**Response Format:**

```json
[
  {
    "transactionId": "bt-1234567890",
    "userId": "user-123",
    "bookId": "book-math-001",
    "bookTitle": "General Mathematics",
    "bookAuthor": "Author Name",
    "borrowDate": "2025-01-01T00:00:00.000Z",
    "dueDate": "2025-01-15T00:00:00.000Z",
    "daysOverdue": 5,
    "fineAmount": 7.0,
    "user": {
      "id": "user-123",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com"
    }
  }
]
```

**Fine Calculation Logic:**

- Days 1-25: `2 + (daysOverdue - 1)` pesos
- Days 26+: `26 + (daysOverdue - 25) * 2` pesos

## Mobile API Endpoints

### 1. Get User Overdue Fines

**Endpoint:** `GET /api/mobile/users/[id]/overdue-fines`

**Response:**

```json
{
  "success": true,
  "data": {
    "overdueCount": 2,
    "overdueBooks": [
      {
        "transactionId": "bt-1234567890",
        "bookId": "book-math-001",
        "bookTitle": "General Mathematics",
        "bookAuthor": "Author Name",
        "borrowDate": "2025-01-01T00:00:00.000Z",
        "dueDate": "2025-01-15T00:00:00.000Z",
        "daysOverdue": 5,
        "fineAmount": 7.0
      }
    ]
  }
}
```

## Status Enums

### Lost/Damaged Report Status

- `PENDING`: Initial status when report is created
- `ON_PROCESS`: Report is being processed (fine payment in progress)
- `RESOLVED`: Report has been fully resolved
- `CANCELLED`: Report has been cancelled

### Lost/Damaged Report Resolution Types

- `REPLACEMENT`: Book replacement required
- `FINE_PAID`: Fine payment in progress
- `FINE_PAID_COMPLETE`: Fine payment completed
- `WAIVED`: Fine waived
- `PARTIAL_PAYMENT`: Partial payment made

### Fine Status

- `UNPAID`: Fine not yet paid
- `PAID`: Fine fully paid

### Reported By

- `BORROWER`: Reported by the borrower
- `LIBRARIAN`: Reported by librarian

## Error Handling

All endpoints return appropriate HTTP status codes:

- `200`: Success
- `201`: Created
- `400`: Bad Request (missing/invalid data)
- `404`: Not Found
- `500`: Internal Server Error

Error responses include:

```json
{
  "error": "Error message",
  "details": "Additional error details"
}
```

## Integration Notes

1. **Lost/Damaged Reports** are automatically created when books are marked as lost/damaged
2. **Fines** are automatically created for overdue books using the KCMI calculation rules
3. **Status transitions** are handled automatically when fines are paid
4. **Mobile APIs** provide simplified data structures for mobile applications
5. **Idempotency** is implemented for fine creation to prevent duplicates

## Frontend Integration Examples

### React/Next.js Example

```javascript
// Fetch lost/damaged reports
const fetchReports = async () => {
  const response = await fetch("/api/lost-damaged-reports?status=PENDING");
  const reports = await response.json();
  return reports;
};

// Resolve a report
const resolveReport = async (reportId, librarianId, notes) => {
  const response = await fetch(
    `/api/lost-damaged-reports/${reportId}/resolve`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ librarianId, notes }),
    }
  );
  return response.json();
};

// Update fine status
const updateFine = async (fineId, status, amountPaid) => {
  const response = await fetch(`/api/fines/${fineId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, amountPaid }),
  });
  return response.json();
};
```

This API guide covers all current endpoints and functionality for the Lost/Damaged Reports and Overdue/Fines systems as implemented in the codebase.
