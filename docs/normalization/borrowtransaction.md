# Normalization: `borrowtransaction`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- FKs: `userId → user(id)`, `bookId → book(id)`, `bookCopyId → bookcopy(id)`, `librarianId? → user(id)`
- Attributes: `borrowDate`, `dueDate`, `returnDate?`, `initialCondition`, `returnCondition?`, `status`, `notes`, timestamps.

## UNF

- Borrow events embedded in `user` or `bookcopy` with arrays of actions and conditions.

## 1NF

- One row per borrow transaction; atomic attributes.
- Surrogate PK `id`.

## 2NF

- Single-column PK; no partial dependency issues.

## 3NF

- Return info split to `return_transaction` to avoid nested groups; fines in `fine`.
- All non-key attributes depend on transaction `id` only.

## Mapping to Prisma

- Enums: `borrowtransaction_status`
- Relations: `bookcopy`, `book`, `user`, `librarian?`, `fine?`, `return_transaction?`
