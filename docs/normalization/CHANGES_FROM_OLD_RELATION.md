# Changes from Old Final Relation to Current Schema

This document maps your old final relation (entities/attributes) to the current Prisma models and summarizes what changed or was added. No schema changes were made by this document.

## Quick mapping (Old → Current)

- UserType → Folded into `user.role` (enum `user_role`) and business rules; no separate table.
- Borrower → `user`
- BookCategory → Inlined as `book.category` (string); no separate table.
- Books → `book`
- BookInventory → `bookcopy` (FK to `book` via `bookId`, not via `ISBN`)
- CurrentCondition → Represented by enums (`book_condition`, `bookcopy_condition`) and change history in `conditionchange`
- BookInventoryStatus → Enum `bookcopy_status`
- Location → Stored as string fields (`book.shelfLocation`, `bookcopy.location`); no table
- BorrowedBooksTransaction → `borrowtransaction`
- TransactionStatus → Enum `borrowtransaction_status`
- RequestType → No dedicated table; request flows are modeled via `borrowrequest` and `renewal_request`
- ReturnedBooksTransaction → `return_transaction`
- OverdueBooks → No table; modeled via `borrowtransaction.status = OVERDUE` and fines in `fine`
- BookReservation → `bookreservation`
- ReservationStatus → Enum `bookreservation_status`
- BookRequestTransactions → `bookrequest`
- RequestStatus → Enum `bookrequest_status`
- BookReports → `lost_damaged_report`
- ReportTypes → Enum `lost_damaged_reportType`
- ReportStatus → Enum `lost_damaged_report_status` (+ `lost_damaged_report_resolutionType`)

## What was added (new tables/models)

- `fine`: Tracks amounts, paid/due, status; 1:1 with `borrowtransaction` (via `transactionId`).
- `transaction_log`: Line items/history for fines and librarian actions.
- `userSession`: Active sessions per user with activity timestamps.
- `borrowrequest`: Explicit pre-borrow approval flow with statuses and processing metadata.
- `return_transaction`: Return event separated from borrow transaction; includes condition on return and fine summary fields.
- `conditionchange`: Per-copy condition history.
- `notification`: Generic notifications with type/module targeting.
- `renewal_request`: Separate workflow for due date extension.

## What was removed or merged into enums/fields

- Tables for simple statuses/types consolidated into enums:
  - `TransactionStatus` → `borrowtransaction_status`
  - `ReservationStatus` → `bookreservation_status`
  - `RequestStatus` → `bookrequest_status`
  - `ReportTypes` → `lost_damaged_reportType`
  - `ReportStatus` → `lost_damaged_report_status` (+ resolution type as `lost_damaged_report_resolutionType`)
- `UserType` removed as a table; role is `user.role` (enum). Borrow limits/durations are not columns in the current schema.
- `BookCategory` removed as a table; category is a string in `book.category`.
- `CurrentCondition` and `BookInventoryStatus` removed as tables; covered by enums and `conditionchange`.
- `Location` removed as a table; stored as strings (`book.shelfLocation`, `bookcopy.location`).
- `OverdueBooks` removed; overdue state represented by `borrowtransaction.status = OVERDUE` and `fine`.
- `RequestType` removed; borrowing vs renewal handled by separate models (`borrowrequest`, `renewal_request`).

## Field-level notable changes (by area)

- Users
  - Old: `Borrower(UserTypeID, StudentIdPhoto, selfiephoto, Password)`
  - New: `user` has `role` (enum), `studentPhoto`, `idPhoto`, optional `passwordHash`, many approval flags and audit fields; `status` (enum) added.
- Books and Category
  - Old: `Books(ISBN, Title, Author, PublicationYear, Publisher, CategoryID, Edition)` with separate `BookCategory`.
  - New: `book(isbn unique, title, author, publisher, year, edition, category string, ddcClassification, callNumber, shelfLocation, pages, availabilityStatus enum, qrCode unique, etc.)` — category is inline; additional cataloging fields added.
- Inventory and Condition/Status
  - Old: `BookInventory(InventoryID, ISBN, CopyNumber, AcquisitionDate, CurrentConditionID, LocationID, StatusID)`, plus separate `CurrentCondition`, `BookInventoryStatus`, `Location`.
  - New: `bookcopy(id, bookId, copyNumber, dateAcquired, condition enum, status enum, location string, qr?, lastUpdated, reservation fields)`; condition/status now enums; location as string; ties to `book` via `bookId` instead of `ISBN`.
- Borrow/Return lifecycle
  - Old: `BorrowedBooksTransaction(..., StatusID, RequestTypeID, ReservationID)` and `ReturnedBooksTransaction(ReturnCondition, PreviousCondition, Fine, ...)` and separate `OverdueBooks`.
  - New: `borrowtransaction(..., status enum, initialCondition, returnCondition?, librarianId?, fine?, return_transaction?)`; returns moved to `return_transaction` (with `fineAmount`, `fineStatus`), overdue via status enum, fines normalized into `fine` + `transaction_log`.
- Reservations
  - Old: `BookReservation(..., StatusID, QueuePosition)` with `ReservationStatus` table.
  - New: `bookreservation(..., status enum, priority, notificationsSent, expectedReturnDate, bookCopyId?, librarianId?)`.
- Requests
  - Old: `BookRequestTransactions(..., StatusID)` and `RequestType`, `RequestStatus`.
  - New: `bookrequest(..., priority enum, status enum, estimatedPrice, review fields)`; borrow vs renew separated (`borrowrequest`, `renewal_request`).
- Reports (Lost/Damaged)
  - Old: `BookReports(..., ReportTypeID, StatusID)` with `ReportTypes`, `ReportStatus` tables.
  - New: `lost_damaged_report(..., reportType enum, status enum, resolutionType enum, amounts, resolution fields)`.

## Relationship/key changes of note

- Inventory now references books by `bookId` (PK) instead of duplicating `ISBN`.
- Status/Type represented as enums throughout, removing multiple small lookup tables.
- Return, fine, renewal are split into dedicated models for clarity and auditability.

## Gaps vs old model (intentionally not present as columns)

- No explicit `UserType` with `BookLimit`/`BorrowDuration` columns.
- No separate tables for `Location`, `Category`, or `OverdueBooks`.
- No `RequestType` table; different workflows have dedicated models.
