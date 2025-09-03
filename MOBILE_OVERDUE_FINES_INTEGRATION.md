# Mobile App Overdue & Fines Integration — Backend Completion (Single Document)

Date: 2025-01-27  
Status: ✅ COMPLETE — All backend endpoints implemented and ready  
Backend Base URL: `https://kcmi-library-system.vercel.app`

## 1) Overview
- Purpose: Provide the definitive backend contract and integration guide for the Mobile Overdue & Fines feature in one file.
- Scope: Endpoints, request/response contracts, auth, examples, frontend notes, and testing guidance.
- Note: Fine calculation logic has been unified across endpoints to follow KCMI rules consistently.

## 2) Endpoints
- GET `/api/mobile/users/{userId}/overdue-fines` — Overdue list with computed fines and summary
- GET `/api/mobile/users/{userId}/fines/{fineId}` — Detailed fine info with book and payment history
- POST `/api/mobile/users/{userId}/fines/{fineId}/pay` — Process a fine payment and generate receipt
- GET `/api/mobile/users/{userId}/fines/payment-history` — List of payments and summary

## 3) Authentication
- Header: `Authorization: Bearer {base64_encoded_token}`
- Token: Base64-encoded JSON containing at least `{ id: string }`
- Validation: User must exist and have `status = 'ACTIVE'`

## 4) Fine Calculation (KCMI Rules)
- Days 1–25: ₱2 for first day, ₱1 per additional day
- Day 26 onward: ₱25 per day (accumulating)
- This logic is now consistent in the overdue list and on fine creation at return time.

## 5) Contracts and Examples

### 5.1 GET /api/mobile/users/{userId}/overdue-fines
Returns overdue books with computed fines and a summary.

Response example:
```json
{
  "success": true,
  "data": {
    "overdueBooks": [
      {
        "id": "book-id",
        "title": "Book Title",
        "author": "Author Name",
        "qrCode": "QR_CODE_STRING",
        "borrowDate": "2025-01-01T00:00:00.000Z",
        "dueDate": "2025-01-15T00:00:00.000Z",
        "daysOverdue": 12,
        "fine": {
          "id": "fine-id",
          "amount": 13,
          "amountPaid": 0,
          "amountDue": 13,
          "fineType": "Overdue fine",
          "status": "UNPAID",
          "dateIssued": "2025-01-16T00:00:00.000Z"
        }
      }
    ],
    "finesSummary": {
      "totalFines": 13,
      "paidAmount": 0,
      "remainingAmount": 13,
      "overdueCount": 1,
      "unpaidFinesCount": 1
    }
  }
}
```

Notes:
- `qrCode` is a string (not an image). Frontend can render as text or generate a QR image.
- `daysOverdue` supports UI urgency color coding.

### 5.2 GET /api/mobile/users/{userId}/fines/{fineId}
Returns a specific fine with book info and payment history.

Response example:
```json
{
  "success": true,
  "data": {
    "fine": {
      "id": "fine-id",
      "transactionId": "transaction-id",
      "amount": 13,
      "amountPaid": 0,
      "amountDue": 13,
      "fineType": "Overdue fine",
      "daysOverdue": 12,
      "status": "UNPAID",
      "dateIssued": "2025-01-16T00:00:00.000Z",
      "notes": "Fine notes",
      "book": {
        "id": "book-id",
        "title": "Book Title",
        "author": "Author Name",
        "isbn": "ISBN123456"
      },
      "borrowTransaction": {
        "borrowDate": "2025-01-01T00:00:00.000Z",
        "dueDate": "2025-01-15T00:00:00.000Z"
      },
      "paymentHistory": [
        {
          "id": "payment-id",
          "amount": 5,
          "paymentMethod": "Cash",
          "datePaid": "2025-01-20T00:00:00.000Z",
          "librarianId": "librarian-id",
          "librarianName": "John Doe"
        }
      ]
    }
  }
}
```

### 5.3 POST /api/mobile/users/{userId}/fines/{fineId}/pay
Processes a payment, updates the fine, logs the transaction, and returns a receipt number.

Request body:
```json
{
  "amount": 10,
  "paymentMethod": "Cash",
  "notes": "Payment notes (optional)"
}
```

Response example:
```json
{
  "success": true,
  "data": {
    "payment": {
      "id": "payment-id",
      "fineId": "fine-id",
      "amount": 10,
      "paymentMethod": "Cash",
      "datePaid": "2025-01-27T00:00:00.000Z",
      "remainingBalance": 3,
      "receiptNumber": "RCP-2025-001"
    },
    "message": "Payment processed successfully"
  }
}
```

Validation and behavior:
- Rejects non-positive amounts and overpayments
- Updates `amountPaid`, `amountDue`, `status` (PAID/PARTIAL), and `datePaid` if fully paid
- Creates a transaction log with `action = 'PAYMENT'`

### 5.4 GET /api/mobile/users/{userId}/fines/payment-history
Returns list of payments and a summary.

Response example:
```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "id": "payment-id",
        "fineId": "fine-id",
        "amount": 10,
        "paymentMethod": "Cash",
        "datePaid": "2025-01-27T00:00:00.000Z",
        "librarianId": "librarian-id",
        "bookTitle": "Book Title",
        "fineType": "Overdue fine"
      }
    ],
    "summary": {
      "totalPaid": 10,
      "paymentCount": 1,
      "lastPaymentDate": "2025-01-27T00:00:00.000Z"
    }
  }
}
```

## 6) Frontend Integration Notes
- Color coding by `daysOverdue`:
  - Green: < 7
  - Yellow: 7–14
  - Orange: 15–30
  - Red: 30+
- Payment receipts: Use `receiptNumber` from payment response in confirmations.
- All endpoints require the Authorization header with a valid Bearer token.

## 7) Quick Start — Example Calls
Replace `{userId}` and `{fineId}` accordingly.

```
GET    https://kcmi-library-system.vercel.app/api/mobile/users/{userId}/overdue-fines
GET    https://kcmi-library-system.vercel.app/api/mobile/users/{userId}/fines/{fineId}
POST   https://kcmi-library-system.vercel.app/api/mobile/users/{userId}/fines/{fineId}/pay
GET    https://kcmi-library-system.vercel.app/api/mobile/users/{userId}/fines/payment-history
```

Example JavaScript (fetch):
```javascript
const BASE_URL = 'https://kcmi-library-system.vercel.app';
const token = '<base64-json-token>';

async function getOverdueFines(userId) {
  const res = await fetch(`${BASE_URL}/api/mobile/users/${userId}/overdue-fines`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

async function getFineDetails(userId, fineId) {
  const res = await fetch(`${BASE_URL}/api/mobile/users/${userId}/fines/${fineId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

async function processFinePayment(userId, fineId, payload) {
  const res = await fetch(`${BASE_URL}/api/mobile/users/${userId}/fines/${fineId}/pay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}

async function getPaymentHistory(userId) {
  const res = await fetch(`${BASE_URL}/api/mobile/users/${userId}/fines/payment-history`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}
```

## 8) Status and Next Steps
- Backend: ✅ Complete, production-ready
- Frontend: ✅ Screens and flows implemented
- Integration: ✅ Ready to test and deploy

Recommended next steps for frontend:
- Point API calls to the base URL above
- Render `receiptNumber` in payment confirmations
- Use `daysOverdue` for color coding as designed

---

Change log:
- Unified and documented all mobile Overdue & Fines contracts in this single file
- Ensured fine calculation consistency across endpoints
