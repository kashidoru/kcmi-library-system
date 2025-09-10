# Mobile Return & Renew API Implementation Guide

## Overview

This guide provides detailed instructions for implementing the mobile API endpoints for book return and renewal functionality. The current system has basic APIs but needs proper integration with the reservations module (for renewals) and lost/damaged reports module (for reports).

## Current System Analysis

### ✅ Existing APIs (Working)

- **Return API**: `/api/mobile/users/[id]/books/[bookId]/return` - Basic return functionality
- **Renew API**: `/api/mobile/users/[id]/books/[bookId]/renew` - Basic renewal functionality
- **Report API**: `/api/mobile/users/[id]/books/[bookId]/report` - Lost/damaged reporting

### ❌ Issues Identified

1. **Renew API**: Currently processes renewals immediately instead of creating requests for librarian approval
2. **Report API**: Creates reports but doesn't integrate with the pending resolution workflow
3. **Missing Integration**: No proper connection between mobile actions and admin modules

---

## Required API Modifications

### 1. RENEWAL REQUEST API (Modified)

**Current Issue**: Renew API immediately processes renewals instead of creating requests for approval.

**Solution**: Modify the renew API to create renewal requests that go to the reservations module.

#### Modified Endpoint: `POST /api/mobile/users/[id]/books/[bookId]/renew`

```typescript
// NEW IMPLEMENTATION - Create renewal request instead of immediate processing
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params;
    const body = await request.json();
    const { copyId, reason, notes } = body;

    // Validate required fields
    if (!copyId) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "MISSING_COPY_ID", message: "copyId is required" },
        },
        { status: 400 }
      );
    }

    // Find the active borrow transaction
    const borrowTransaction = await prisma.borrowtransaction.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        bookCopyId: copyId,
        returnDate: null,
      },
      include: {
        book: { select: { id: true, title: true, author: true } },
        bookcopy: { select: { id: true, copyNumber: true, condition: true } },
      },
    });

    if (!borrowTransaction) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BORROW_NOT_FOUND",
            message: "No active borrow found",
          },
        },
        { status: 404 }
      );
    }

    // Check if renewal request already exists
    const existingRequest = await prisma.renewal_request.findFirst({
      where: {
        borrowTransactionId: borrowTransaction.id,
        status: "PENDING",
      },
    });

    if (existingRequest) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "REQUEST_EXISTS",
            message: "Renewal request already pending",
          },
        },
        { status: 400 }
      );
    }

    // Create renewal request (NOT immediate processing)
    const renewalRequest = await prisma.renewal_request.create({
      data: {
        id: `rr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        borrowTransactionId: borrowTransaction.id,
        userId: userId,
        bookId: bookId,
        bookCopyId: copyId,
        currentDueDate: borrowTransaction.dueDate,
        requestedDueDate: new Date(
          borrowTransaction.dueDate.getTime() + 14 * 24 * 60 * 60 * 1000
        ), // 14 days extension
        reason: reason || "Extension requested",
        notes: notes || "",
        status: "PENDING",
        requestDate: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        requestId: renewalRequest.id,
        message: "Renewal request submitted for librarian approval",
        status: "PENDING",
        currentDueDate: borrowTransaction.dueDate,
        requestedDueDate: renewalRequest.requestedDueDate,
      },
    });
  } catch (error) {
    console.error("Mobile Renew API Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to create renewal request",
        },
      },
      { status: 500 }
    );
  }
}
```

#### New Database Schema Required

Add this to your Prisma schema:

```prisma
model renewal_request {
  id                String    @id
  borrowTransactionId String
  userId            String
  bookId            String
  bookCopyId        String
  currentDueDate    DateTime
  requestedDueDate  DateTime
  reason            String?
  notes             String?
  status            renewal_request_status @default(PENDING)
  requestDate       DateTime  @default(now())
  approvedDate      DateTime?
  approvedBy        String?
  rejectionReason   String?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@index([userId])
  @@index([status])
  @@index([requestDate])
}

enum renewal_request_status {
  PENDING
  APPROVED
  REJECTED
  CANCELLED
}
```

### 2. LOST/DAMAGED REPORT API (Enhanced)

**Current Issue**: Report API creates reports but doesn't integrate with the pending resolution workflow.

#### Enhanced Endpoint: `POST /api/mobile/users/[id]/books/[bookId]/report`

```typescript
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params;
    const body = await request.json();
    const {
      copyId,
      reportType,
      description,
      replacementCost = 0,
      fineAmount = 0,
    } = body;

    // Validate required fields
    if (!copyId || !reportType || !description) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Find the active borrow transaction
    const borrowTransaction = await prisma.borrowtransaction.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        bookCopyId: copyId,
        returnDate: null,
      },
      include: {
        book: { select: { id: true, title: true, author: true } },
        bookcopy: { select: { id: true, copyNumber: true, condition: true } },
      },
    });

    if (!borrowTransaction) {
      return NextResponse.json(
        { success: false, error: "No active borrow found for this book copy" },
        { status: 404 }
      );
    }

    // Check if report already exists
    const existingReport = await prisma.lost_damaged_report.findFirst({
      where: {
        transactionId: borrowTransaction.id,
        status: "PENDING",
      },
    });

    if (existingReport) {
      return NextResponse.json(
        { success: false, error: "Report already exists for this transaction" },
        { status: 400 }
      );
    }

    // Create lost/damaged report
    const report = await prisma.lost_damaged_report.create({
      data: {
        id: `ldr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        reportType: reportType.toUpperCase() as any,
        bookId: bookId,
        bookCopyId: copyId,
        userId: userId,
        transactionId: borrowTransaction.id,
        reportDate: new Date(),
        reportedBy: "BORROWER",
        description: description,
        replacementCost: parseFloat(replacementCost) || 0,
        fineAmount: parseFloat(fineAmount) || 0,
        status: "PENDING",
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        reportId: report.id,
        message: "Report submitted for librarian review",
        status: "PENDING",
        reportType: report.reportType,
        description: report.description,
      },
    });
  } catch (error) {
    console.error("Mobile Report API Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create report" },
      { status: 500 }
    );
  }
}
```

### 3. NEW API: Get User's Pending Requests

#### Endpoint: `GET /api/mobile/users/[id]/requests`

```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "all"; // 'renewals', 'reports', 'all'

    const requests = {
      renewals: [],
      reports: [],
    };

    // Get pending renewal requests
    if (type === "all" || type === "renewals") {
      const renewalRequests = await prisma.renewal_request.findMany({
        where: {
          userId: userId,
          status: "PENDING",
        },
        include: {
          borrowtransaction: {
            include: {
              book: { select: { id: true, title: true, author: true } },
              bookcopy: {
                select: { id: true, copyNumber: true, condition: true },
              },
            },
          },
        },
        orderBy: { requestDate: "desc" },
      });

      requests.renewals = renewalRequests.map((req) => ({
        id: req.id,
        type: "renewal",
        bookTitle: req.borrowtransaction.book.title,
        bookAuthor: req.borrowtransaction.book.author,
        copyNumber: req.borrowtransaction.bookcopy.copyNumber,
        currentDueDate: req.currentDueDate,
        requestedDueDate: req.requestedDueDate,
        reason: req.reason,
        status: req.status,
        requestDate: req.requestDate,
      }));
    }

    // Get pending lost/damaged reports
    if (type === "all" || type === "reports") {
      const reports = await prisma.lost_damaged_report.findMany({
        where: {
          userId: userId,
          status: "PENDING",
        },
        include: {
          borrowtransaction: {
            include: {
              book: { select: { id: true, title: true, author: true } },
              bookcopy: {
                select: { id: true, copyNumber: true, condition: true },
              },
            },
          },
        },
        orderBy: { reportDate: "desc" },
      });

      requests.reports = reports.map((report) => ({
        id: report.id,
        type: "report",
        reportType: report.reportType,
        bookTitle: report.borrowtransaction.book.title,
        bookAuthor: report.borrowtransaction.book.author,
        copyNumber: report.borrowtransaction.bookcopy.copyNumber,
        description: report.description,
        replacementCost: report.replacementCost,
        fineAmount: report.fineAmount,
        status: report.status,
        reportDate: report.reportDate,
      }));
    }

    return NextResponse.json({
      success: true,
      data: requests,
    });
  } catch (error) {
    console.error("Mobile Requests API Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch requests" },
      { status: 500 }
    );
  }
}
```

### 4. NEW API: Get User's Fines

#### Endpoint: `GET /api/mobile/users/[id]/fines`

```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "all"; // 'unpaid', 'paid', 'all'

    const whereClause: any = { userId: userId };
    if (status !== "all") {
      whereClause.status = status.toUpperCase();
    }

    const fines = await prisma.fine.findMany({
      where: whereClause,
      include: {
        borrowtransaction: {
          include: {
            book: { select: { id: true, title: true, author: true } },
            bookcopy: {
              select: { id: true, copyNumber: true, condition: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formattedFines = fines.map((fine) => ({
      id: fine.id,
      bookTitle: fine.borrowtransaction.book.title,
      bookAuthor: fine.borrowtransaction.book.author,
      copyNumber: fine.borrowtransaction.bookcopy.copyNumber,
      amount: fine.amount,
      amountPaid: fine.amountPaid,
      amountDue: fine.amountDue,
      fineType: fine.fineType,
      status: fine.status,
      daysOverdue: fine.daysOverdue,
      createdAt: fine.createdAt,
      datePaid: fine.datePaid,
      notes: fine.notes,
    }));

    return NextResponse.json({
      success: true,
      data: formattedFines,
    });
  } catch (error) {
    console.error("Mobile Fines API Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch fines" },
      { status: 500 }
    );
  }
}
```

---

## Integration with Admin Modules

### 1. Reservations Module Integration

**File**: `components/modules/book-reservations.tsx`

Add renewal request handling to the reservations module:

```typescript
// Add to the reservations module
const [renewalRequests, setRenewalRequests] = useState([]);
const [activeTab, setActiveTab] = useState("reservations"); // 'reservations' | 'renewals'

// Fetch renewal requests
const fetchRenewalRequests = async () => {
  try {
    const response = await fetch("/api/renewal-requests");
    if (response.ok) {
      const data = await response.json();
      setRenewalRequests(data);
    }
  } catch (error) {
    console.error("Error fetching renewal requests:", error);
  }
};

// Approve renewal request
const approveRenewalRequest = async (requestId: string) => {
  try {
    const response = await fetch(`/api/renewal-requests/${requestId}/approve`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
    });

    if (response.ok) {
      toast({
        title: "Renewal Approved",
        description: "Book due date has been extended",
      });
      fetchRenewalRequests();
    }
  } catch (error) {
    console.error("Error approving renewal:", error);
  }
};

// Reject renewal request
const rejectRenewalRequest = async (requestId: string, reason: string) => {
  try {
    const response = await fetch(`/api/renewal-requests/${requestId}/reject`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });

    if (response.ok) {
      toast({
        title: "Renewal Rejected",
        description: "Renewal request has been rejected",
      });
      fetchRenewalRequests();
    }
  } catch (error) {
    console.error("Error rejecting renewal:", error);
  }
};
```

### 2. Lost/Damaged Module Integration

**File**: `components/modules/lost-damaged-books.tsx`

The existing module already handles pending reports. Ensure it shows reports from mobile users:

```typescript
// The existing fetchReports function should already include mobile reports
// Make sure the status filter includes 'PENDING' for mobile reports
const filteredReports = reports.filter((report) => {
  // ... existing filters ...
  return report.status === "PENDING" || report.status === "RESOLVED"; // Include pending mobile reports
});
```

### 3. Fine Management Integration

**File**: `components/modules/fine-management.tsx`

The existing fine management module should automatically show fines created from mobile reports when librarians process payments.

---

## Mobile App Implementation Guide

### 1. Return Book Flow

```typescript
// Mobile app implementation
const returnBook = async (
  bookId: string,
  copyId: string,
  condition: string,
  notes: string
) => {
  try {
    const response = await fetch(
      `/api/mobile/users/${userId}/books/${bookId}/return`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          copyId,
          condition,
          notes,
        }),
      }
    );

    const result = await response.json();

    if (result.success) {
      // Show success message
      // Refresh borrowed books list
      // If fine was created, show fine notification
    } else {
      // Show error message
    }
  } catch (error) {
    // Handle error
  }
};
```

### 2. Renew Book Flow

```typescript
// Mobile app implementation
const requestRenewal = async (
  bookId: string,
  copyId: string,
  reason: string
) => {
  try {
    const response = await fetch(
      `/api/mobile/users/${userId}/books/${bookId}/renew`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          copyId,
          reason,
          notes: `Renewal requested on ${new Date().toLocaleDateString()}`,
        }),
      }
    );

    const result = await response.json();

    if (result.success) {
      // Show success message: "Renewal request submitted for approval"
      // Show current due date and requested due date
      // Refresh borrowed books list
    } else {
      // Show error message
    }
  } catch (error) {
    // Handle error
  }
};
```

### 3. Report Lost/Damaged Book Flow

```typescript
// Mobile app implementation
const reportBook = async (
  bookId: string,
  copyId: string,
  reportType: string,
  description: string
) => {
  try {
    const response = await fetch(
      `/api/mobile/users/${userId}/books/${bookId}/report`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          copyId,
          reportType, // 'LOST' or 'DAMAGED'
          description,
          replacementCost: 0, // Optional
          fineAmount: 0, // Optional
        }),
      }
    );

    const result = await response.json();

    if (result.success) {
      // Show success message: "Report submitted for librarian review"
      // Show report details
      // Refresh borrowed books list
    } else {
      // Show error message
    }
  } catch (error) {
    // Handle error
  }
};
```

### 4. View Pending Requests

```typescript
// Mobile app implementation
const fetchPendingRequests = async () => {
  try {
    const response = await fetch(`/api/mobile/users/${userId}/requests`);
    const result = await response.json();

    if (result.success) {
      // Display renewal requests and reports
      // Show status: PENDING, APPROVED, REJECTED
      // Show relevant details for each request
    }
  } catch (error) {
    // Handle error
  }
};
```

### 5. View Fines

```typescript
// Mobile app implementation
const fetchFines = async () => {
  try {
    const response = await fetch(`/api/mobile/users/${userId}/fines`);
    const result = await response.json();

    if (result.success) {
      // Display fines with status
      // Show amount due, amount paid
      // Show book details
      // Show payment status
    }
  } catch (error) {
    // Handle error
  }
};
```

---

## Database Migration

Run this migration to add the renewal_request table:

```sql
-- Create renewal_request table
CREATE TABLE IF NOT EXISTS renewal_request (
  id VARCHAR(255) PRIMARY KEY,
  borrowTransactionId VARCHAR(255) NOT NULL,
  userId VARCHAR(255) NOT NULL,
  bookId VARCHAR(255) NOT NULL,
  bookCopyId VARCHAR(255) NOT NULL,
  currentDueDate DATETIME(3) NOT NULL,
  requestedDueDate DATETIME(3) NOT NULL,
  reason TEXT,
  notes TEXT,
  status ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') DEFAULT 'PENDING',
  requestDate DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  approvedDate DATETIME(3) NULL,
  approvedBy VARCHAR(255) NULL,
  rejectionReason TEXT NULL,
  createdAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

  FOREIGN KEY (borrowTransactionId) REFERENCES borrowtransaction(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE,
  FOREIGN KEY (bookId) REFERENCES book(id) ON DELETE CASCADE,
  FOREIGN KEY (bookCopyId) REFERENCES bookcopy(id) ON DELETE CASCADE,
  FOREIGN KEY (approvedBy) REFERENCES user(id) ON DELETE SET NULL,

  INDEX idx_renewal_user (userId),
  INDEX idx_renewal_status (status),
  INDEX idx_renewal_date (requestDate)
);
```

---

## API Endpoints Summary

### Mobile Endpoints

| Method | Endpoint                                       | Purpose                  |
| ------ | ---------------------------------------------- | ------------------------ |
| POST   | `/api/mobile/users/[id]/books/[bookId]/return` | Return a book            |
| POST   | `/api/mobile/users/[id]/books/[bookId]/renew`  | Request book renewal     |
| POST   | `/api/mobile/users/[id]/books/[bookId]/report` | Report lost/damaged book |
| GET    | `/api/mobile/users/[id]/requests`              | Get pending requests     |
| GET    | `/api/mobile/users/[id]/fines`                 | Get user's fines         |

### Admin Endpoints (New)

| Method | Endpoint                             | Purpose                  |
| ------ | ------------------------------------ | ------------------------ |
| GET    | `/api/renewal-requests`              | Get all renewal requests |
| PATCH  | `/api/renewal-requests/[id]/approve` | Approve renewal request  |
| PATCH  | `/api/renewal-requests/[id]/reject`  | Reject renewal request   |

---

## Testing Checklist

### Mobile App Testing

- [ ] Return book with different conditions
- [ ] Request renewal for eligible books
- [ ] Request renewal for overdue books (should fail)
- [ ] Report lost book
- [ ] Report damaged book
- [ ] View pending requests
- [ ] View fines
- [ ] Handle API errors gracefully

### Admin Module Testing

- [ ] View renewal requests in reservations module
- [ ] Approve renewal requests
- [ ] Reject renewal requests
- [ ] View pending reports in lost/damaged module
- [ ] Process payments for reports
- [ ] Verify fines are created correctly
- [ ] Test receipt number generation

---

## Error Handling

### Common Error Codes

| Code                 | Message                         | Action                                   |
| -------------------- | ------------------------------- | ---------------------------------------- |
| MISSING_COPY_ID      | copyId is required              | Provide copyId in request                |
| BORROW_NOT_FOUND     | No active borrow found          | Check if book is actually borrowed       |
| OVERDUE_BOOK         | Cannot renew overdue book       | Pay fine first or return book            |
| REQUEST_EXISTS       | Renewal request already pending | Wait for current request to be processed |
| RESERVATION_CONFLICT | Book copy is reserved           | Cannot renew reserved books              |

### Mobile App Error Handling

```typescript
const handleApiError = (error: any) => {
  switch (error.code) {
    case "MISSING_COPY_ID":
      showError("Please select a book copy");
      break;
    case "BORROW_NOT_FOUND":
      showError("Book is not currently borrowed");
      break;
    case "OVERDUE_BOOK":
      showError("Cannot renew overdue book. Please return it first.");
      break;
    case "REQUEST_EXISTS":
      showError("Renewal request already pending");
      break;
    default:
      showError("An error occurred. Please try again.");
  }
};
```

---

## Implementation Priority

1. **High Priority**: Modify renew API to create requests instead of immediate processing
2. **High Priority**: Add renewal_request table to database
3. **High Priority**: Integrate renewal requests with reservations module
4. **Medium Priority**: Enhance report API integration
5. **Medium Priority**: Add mobile request viewing APIs
6. **Low Priority**: Add fine viewing APIs for mobile

This implementation ensures that mobile users can properly request renewals and reports, which will be processed by librarians through the existing admin modules, creating a complete workflow from mobile request to admin approval.
