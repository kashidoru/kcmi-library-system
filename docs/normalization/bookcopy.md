# Normalization: `bookcopy`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- FK: `bookId → book(id)`
- Attributes: `copyNumber`, `condition`, `status`, `location`, `qr?`, `dateAcquired`, `lastUpdated`, `reservedBy?`, `reservationId?`, `reservationDate?`

## UNF

- Repeating groups of copies embedded inside `book` with nested states and reservations.

## 1NF

- One row per physical copy in `bookcopy` (no arrays).
- Atomic attributes only.
- Surrogate PK `id`; keep `copyNumber` for human-friendly labeling.

## 2NF

- Single-column PK avoids partial dependency issues that a composite `(bookId, copyNumber)` would introduce.

## 3NF

- Move condition history to `conditionchange` to avoid repeating groups.
- Keep reservation/user linkage via FKs (no embedded user data).
- All non-keys depend only on `id`.

## Mapping to Prisma

- Relations: `book`, `bookreservation[]`, `borrowtransaction[]`, `conditionchange[]`, `return_transaction[]`
- Enums: `bookcopy_condition`, `bookcopy_status`
