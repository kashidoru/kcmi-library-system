# Normalization: `borrowrequest`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- FKs: `bookId → book(id)`, `userId → user(id)`, `processedBy? → user(id)`
- Attributes: `requestDate`, `expectedReturnDate`, `status`, `initialCondition?`, `conditionNotes?`, `requestNotes?`, `processedDate?`, `rejectionReason?`

## UNF

- Requests listed as arrays inside `book` or `user` with nested actions.

## 1NF

- One row per borrow request; atomic attributes only.
- Surrogate PK `id`.

## 2NF

- Single-column PK; no partial dependencies.

## 3NF

- Processor stored via FK (not embedded details).
- Book and user details referenced via FKs, not duplicated.

## Mapping to Prisma

- Enums: `borrowrequest_status`
- Relations: `book`, `user`, `processedByUser?`
