# Data Flow Diagrams - Level 1

**King's College of Marbel Inc. - Library Management System**

---

## Figure 10. Manage Reservations - Level 1

### Process 10.0 Decomposition

```
┌─────────────────────────────────────────────────────────────────┐
│                    MANAGE RESERVATIONS (10.0)                   │
└─────────────────────────────────────────────────────────────────┘

From: Borrower
     │
     │ Reservation Request Data
     │
     ▼
┌─────────────────┐
│      10.1       │
│  Input          │──── Reservation Details ────────────────┐
│  Reservation    │                                         │
│  Request        │                                         │
└─────────────────┘                                         │
     │                                                      │
     │ Request Information                                  │
     │                                                      │
     ▼                                                      │
┌─────────────────┐                                         │
│      10.2       │                                         │
│  Check Book     │◄──── Book Inventory Data               │
│  Availability & │                                         │
│  Queue Status   │                                         │
└─────────────────┘                                         │
     │                                                      │
     │ Availability Status                                  │
     │                                                      │
     ▼                                                      │
┌─────────────────┐                                         │
│      10.3       │                                         │
│  Validate       │◄──── Active Borrow Records             │
│  Reservation    │                                         │
│  Eligibility    │◄──── Existing Reservations             │
└─────────────────┘                                         │
     │                                                      │
     │ Validation Result                                    │
     │                                                      │
     ▼                                                      ▼
┌─────────────────┐                              ┌──────────────────┐
│      10.4       │                              │       D5         │
│  Create         │──── New Reservation Record ─→│   Reservation    │
│  Reservation    │                              │                  │
│  Record         │◄─── Current Queue Position ──│                  │
└─────────────────┘                              └──────────────────┘
     │
     │ Queue Position
     │
     ▼
┌─────────────────┐
│      10.5       │
│  Calculate      │
│  Priority &     │──── Updated Priority ───────→ D5 Reservation
│  Expiry Date    │
└─────────────────┘
     │
     │ Reservation Confirmation
     │
     ▼
┌─────────────────┐
│      10.6       │                              ┌──────────────────┐
│  Update Book    │──── Updated Status ─────────→│       D2         │
│  Status to      │                              │  Book Inventory  │
│  RESERVED       │◄─── Current Book Data ───────│                  │
└─────────────────┘                              └──────────────────┘
     │
     │ Reservation Status
     │
     ▼
┌─────────────────┐
│      10.7       │
│  Notify         │
│  Borrower of    │──── Reservation Confirmation ───→ To: Borrower
│  Confirmation   │
└─────────────────┘


─────────────────────────────────────────────────────────────────

LIBRARIAN ACTIONS:

From: Librarian
     │
     │ Mark Book Available for Pickup
     │
     ▼
┌─────────────────┐
│      10.8       │                              ┌──────────────────┐
│  Update         │◄─── Current Reservation ────│       D5         │
│  Reservation    │                              │   Reservation    │
│  Status to READY│──── Updated Status (READY) ─→│                  │
└─────────────────┘                              └──────────────────┘
     │
     │ Ready Notification
     │
     ▼
┌─────────────────┐
│      10.9       │
│  Notify         │──── Book Ready Notification ───→ To: Borrower
│  Borrower       │
│  (Book Ready)   │
└─────────────────┘

─────────────────────────────────────────────────────────────────

CANCELLATION/EXPIRY:

From: Borrower OR System
     │
     │ Cancellation Request / Expiry Trigger
     │
     ▼
┌─────────────────┐
│      10.10      │                              ┌──────────────────┐
│  Cancel/Expire  │◄─── Current Reservation ────│       D5         │
│  Reservation    │                              │   Reservation    │
│                 │──── Updated Status ─────────→│                  │
└─────────────────┘                              └──────────────────┘
     │
     │ Cancellation Record
     │
     ▼
┌─────────────────┐
│      10.11      │                              ┌──────────────────┐
│  Update Book    │──── Updated Status ─────────→│       D2         │
│  Status to      │     (AVAILABLE if no queue)  │  Book Inventory  │
│  Next in Queue  │                              │                  │
└─────────────────┘                              └──────────────────┘
     │
     │ Next Borrower Notification
     │
     ▼
┌─────────────────┐
│      10.12      │
│  Notify Next    │──── Reservation Notification ───→ To: Next Borrower
│  Borrower in    │
│  Queue          │
└─────────────────┘
```

---

### Data Stores Used:

- **D2 - Book Inventory:** Book availability status and copies
- **D5 - Reservation:** All reservation records with queue positions

### External Entities:

- **Borrower:** Initiates reservations, receives notifications
- **Librarian:** Confirms book ready for pickup
- **System:** Automatically expires reservations

---

## Figure 9. Process Renewal Requests - Level 1

### Process 9.0 Decomposition

```
┌─────────────────────────────────────────────────────────────────┐
│              PROCESS RENEWAL REQUESTS (9.0)                     │
└─────────────────────────────────────────────────────────────────┘

From: Borrower
     │
     │ Renewal Request Data
     │
     ▼
┌─────────────────┐
│      9.1        │
│  Input Renewal  │──── Request Details ─────────────────────┐
│  Request        │                                          │
│                 │                                          │
└─────────────────┘                                          │
     │                                                       │
     │ Request Information                                   │
     │                                                       │
     ▼                                                       │
┌─────────────────┐                              ┌──────────────────┐
│      9.2        │◄─── Current Transaction ────│       D3         │
│  Retrieve       │                              │     Book         │
│  Borrow         │                              │  Transaction     │
│  Transaction    │                              │                  │
└─────────────────┘                              └──────────────────┘
     │
     │ Transaction Details
     │
     ▼
┌─────────────────┐
│      9.3        │
│  Check Renewal  │◄──── Active Reservations ────┐
│  Eligibility    │                               │
│  (Reservations, │◄──── Outstanding Fines ───────┤
│   Fines, Limit) │                               │
└─────────────────┘                               │
     │                                             │
     │ Eligibility Status                          │
     │                                             │
     ▼                                             │
┌─────────────────┐                    ┌──────────────────┐
│      9.4        │                    │       D5         │
│  Validate       │                    │   Reservation    │
│  Against        │                    │                  │
│  Business Rules │                    └──────────────────┘
│  (Max Renewals) │                               │
└─────────────────┘                               │
     │                                  ┌──────────────────┐
     │ Validation Result                │       D4         │
     │                                  │      Fine        │
     ▼                                  │                  │
┌─────────────────┐                    └──────────────────┘
│      9.5        │
│  Create Renewal │──── New Renewal Record ────────────────┐
│  Request Record │                                        │
│                 │                                        │
└─────────────────┘                                        │
     │                                                     │
     │ Pending Renewal Record                              │
     │                                                     │
     ▼                                                     ▼
┌─────────────────┐                              ┌──────────────────┐
│      9.6        │◄─── Pending Renewal List ────│       D6         │
│  Notify         │                              │  Renewal Request │
│  Librarian of   │                              │                  │
│  Pending Request│                              │                  │
└─────────────────┘                              └──────────────────┘
     │
     │ Approval Required Notification
     │
     ▼
     To: Librarian

─────────────────────────────────────────────────────────────────

LIBRARIAN REVIEW & APPROVAL:

From: Librarian
     │
     │ Approval Decision
     │
     ▼
┌─────────────────┐
│      9.7        │                              ┌──────────────────┐
│  Review Renewal │◄─── Renewal Request ────────│       D6         │
│  Request        │                              │  Renewal Request │
│                 │◄─── Borrower History ────────│                  │
└─────────────────┘                              └──────────────────┘
     │
     │ Review Result
     │
     ▼
     ┌────────────┐
     │ Approved?  │
     └────────────┘
         │
         ├─── YES ─────────────────────────────────────────────┐
         │                                                      │
         │                                                      ▼
         │                                          ┌─────────────────┐
         │                                          │      9.8        │
         │                                          │  Update Due     │
         │                                          │  Date in        │──┐
         │                                          │  Transaction    │  │
         │                                          └─────────────────┘  │
         │                                                   │           │
         │                                                   │           │
         │                                                   ▼           │
         │                                          ┌──────────────────┐│
         │                                          │       D3         ││
         │                                          │     Book         ││
         │                                          │  Transaction     ││
         │                                          │                  ││
         │                                          └──────────────────┘│
         │                                                   │           │
         │                                                   │ New       │
         │                                                   │ Due Date  │
         │                                                   │           │
         │                                                   ▼           │
         │                                          ┌─────────────────┐ │
         │                                          │      9.9        │ │
         │                                          │  Update Renewal │ │
         │                                          │  Request Status │◄┘
         │                                          │  to APPROVED    │
         │                                          └─────────────────┘
         │                                                   │
         │                                                   │ Approved Status
         │                                                   │
         │                                                   ▼
         │                                          ┌──────────────────┐
         │                                          │       D6         │
         │                                          │  Renewal Request │
         │                                          │                  │
         │                                          └──────────────────┘
         │                                                   │
         │                                                   │
         │                                                   ▼
         │                                          ┌─────────────────┐
         │                                          │     9.10        │
         │                                          │  Notify         │
         │                                          │  Borrower       │──→ To: Borrower
         │                                          │  (Approved)     │
         │                                          └─────────────────┘
         │
         │
         └─── NO ────────────────────────────────────────────┐
                                                              │
                                                              ▼
                                                    ┌─────────────────┐
                                                    │     9.11        │
                                                    │  Update Renewal │
                                                    │  Request Status │
                                                    │  to REJECTED    │
                                                    └─────────────────┘
                                                              │
                                                              │ Rejection Data
                                                              │
                                                              ▼
                                                    ┌──────────────────┐
                                                    │       D6         │
                                                    │  Renewal Request │
                                                    │                  │
                                                    └──────────────────┘
                                                              │
                                                              │
                                                              ▼
                                                    ┌─────────────────┐
                                                    │     9.12        │
                                                    │  Notify         │
                                                    │  Borrower       │──→ To: Borrower
                                                    │  (Rejected)     │
                                                    └─────────────────┘
```

---

### Data Stores Used:

- **D3 - Book Transaction:** Active borrow transactions
- **D4 - Fine:** Outstanding fines
- **D5 - Reservation:** Active reservations on books
- **D6 - Renewal Request:** All renewal request records

### External Entities:

- **Borrower:** Submits renewal requests, receives notifications
- **Librarian:** Reviews and approves/rejects renewal requests

---

## Data Dictionary for Both Processes

### Data Flows:

#### Manage Reservations (10.0):

| Data Flow Name             | Description                          | Composition                                                    |
| -------------------------- | ------------------------------------ | -------------------------------------------------------------- |
| Reservation Request Data   | Borrower's request to reserve a book | bookId + userId + notes                                        |
| Reservation Details        | Processed request information        | bookId + userId + requestDate + notes                          |
| Book Inventory Data        | Current book availability            | bookId + availableStatus + availableCopies                     |
| Availability Status        | Whether book can be reserved         | isAvailable + currentStatus                                    |
| Active Borrow Records      | Current borrowers of the book        | userId + dueDate + status                                      |
| Existing Reservations      | Current reservation queue            | reservationId + userId + priority + status                     |
| Validation Result          | Whether user can reserve             | eligible + reason                                              |
| New Reservation Record     | Complete reservation entry           | reservationId + bookId + userId + date + priority + expiryDate |
| Current Queue Position     | User's position in queue             | position + totalInQueue                                        |
| Updated Priority           | Calculated priority number           | priority (integer)                                             |
| Updated Status             | New book status                      | status (RESERVED/AVAILABLE)                                    |
| Reservation Confirmation   | Confirmation message to borrower     | reservationId + queuePosition + expiryDate                     |
| Mark Book Available        | Librarian indicates book ready       | reservationId                                                  |
| Ready Notification         | Book ready for pickup                | reservationId + pickupDeadline                                 |
| Cancellation Request       | User cancels reservation             | reservationId + reason                                         |
| Next Borrower Notification | Alert to next in queue               | reservationId + bookDetails                                    |

#### Process Renewal Requests (9.0):

| Data Flow Name       | Description                   | Composition                                                   |
| -------------------- | ----------------------------- | ------------------------------------------------------------- |
| Renewal Request Data | Borrower's renewal request    | transactionId + userId + reason + requestedDate               |
| Request Details      | Processed request information | transactionId + requestDate + notes                           |
| Current Transaction  | Active borrow record          | transactionId + bookId + userId + currentDueDate + borrowDate |
| Active Reservations  | Reservations on the book      | count + reservationDetails                                    |
| Outstanding Fines    | User's unpaid fines           | fineId + amount + status                                      |
| Eligibility Status   | Can renew or not              | eligible + reason                                             |
| Validation Result    | Business rule check result    | valid + maxRenewalsReached                                    |
| New Renewal Record   | Complete renewal request      | renewalId + transactionId + userId + requestDate + status     |
| Pending Renewal List | All pending renewals          | renewalId[] + requestDetails[]                                |
| Approval Required    | Notification to librarian     | renewalId + borrowerDetails + bookDetails                     |
| Approval Decision    | Librarian's decision          | approve/reject + reason                                       |
| Renewal Request      | Request being reviewed        | renewalId + transactionId + requestDate                       |
| Borrower History     | Past borrowing behavior       | transactionCount + overdueCount + fineHistory                 |
| Review Result        | Librarian's assessment        | decision + notes                                              |
| New Due Date         | Extended due date             | newDueDate                                                    |
| Approved Status      | Approval confirmation         | renewalId + approvedDate + approvedBy                         |
| Rejection Data       | Rejection details             | renewalId + rejectionReason + rejectedBy                      |

---

## Business Rules

### Manage Reservations:

1. A borrower can only reserve books that are currently borrowed or reserved
2. Maximum 3 active reservations per borrower
3. Reservations expire after 48 hours if not picked up
4. Priority is first-come, first-served (FIFO)
5. Borrowers with overdue books or unpaid fines cannot make reservations
6. When a book is returned, the first person in queue is notified

### Process Renewal Requests:

1. Maximum 1 renewal per book (students: 3 days → 6 days total)
2. Cannot renew if the book is reserved by another borrower
3. Cannot renew if borrower has overdue books or unpaid fines
4. Renewal requests must be submitted before the due date
5. Librarian must approve all renewal requests manually
6. Renewal extends the due date by the original borrowing period (3 days for students)

---

## Process Timing

### Manage Reservations (10.0):

- **10.1-10.7:** Real-time (< 5 seconds)
- **10.8-10.9:** Within 1 hour of book return
- **10.10-10.12:** Real-time for cancellation, batch for expiry (daily check)

### Process Renewal Requests (9.0):

- **9.1-9.6:** Real-time (< 5 seconds)
- **9.7-9.12:** Within 24 hours (librarian review required)

---

## Error Handling

### Manage Reservations:

- **Book Not Found:** Display error, log incident
- **Already Reserved:** Show current reservation status and queue position
- **Maximum Reservations Reached:** Display limit message
- **Eligibility Check Failed:** Display specific reason (overdue/fines)
- **Expiry Notification Failed:** Retry 3 times, then log

### Process Renewal Requests:

- **Transaction Not Found:** Display error, redirect to My Books
- **Already Renewed:** Display current due date and renewal status
- **Book Reserved:** Show reservation conflict message
- **Overdue/Fines:** Display outstanding amounts and restriction message
- **System Error:** Log error, notify librarian, display user-friendly message

---

**Document Version:** 1.0  
**Last Updated:** October 22, 2025  
**Created By:** System Analysis Team
