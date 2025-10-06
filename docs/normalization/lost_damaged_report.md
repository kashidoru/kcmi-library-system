# Normalization: `lost_damaged_report`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- Attributes: `reportType`, `bookId`, `bookCopyId`, `userId`, `transactionId`, `reportDate?`, `reportedBy`, `description`, `replacementCost?`, `fineAmount?`, `status?`, `resolutionDate?`, `resolutionType?`, `resolutionNotes?`, `librarianId?`, timestamps.

## UNF

- Incident reports embedded within `borrowtransaction` or `bookcopy` as arrays.

## 1NF

- One row per incident report; atomic attributes.

## 2NF

- Single-column PK.

## 3NF

- Reference related entities via IDs; do not embed their details.

## Mapping to Prisma

- Enums: `lost_damaged_reportType`, `lost_damaged_reportedBy`, `lost_damaged_report_status`, `lost_damaged_report_resolutionType`
- Indexes on book, date, status, user.
