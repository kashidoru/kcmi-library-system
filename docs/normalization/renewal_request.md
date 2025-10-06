# Normalization: `renewal_request`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- Attributes: `borrowTransactionId`, `userId`, `bookId`, `bookCopyId`, `currentDueDate`, `requestedDueDate`, `reason?`, `notes?`, `status?`, `requestDate?`, `approvedDate?`, `approvedBy?`, `rejectionReason?`, timestamps.

## UNF

- Renewal attempts embedded in `borrowtransaction` as nested arrays.

## 1NF

- One row per renewal request; atomic attributes.

## 2NF

- Single-column PK.

## 3NF

- Use references to related entities (ids only); do not embed their details.

## Mapping to Prisma

- Enum: `renewal_request_status`
- Indexes on date, status, user
