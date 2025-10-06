# Normalization: `transaction_log`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- FKs: `fineId → fine(id)`, `userId → user(id)`, `librarianId? → user(id)`
- Attributes: `type`, `amount`, `action`, `notes?`, `timestamp`

## UNF

- Payment events embedded within `fine` as an array of entries.

## 1NF

- One row per transaction log entry with atomic attributes.

## 2NF

- Single-column PK.

## 3NF

- Reference `fine`/`user` via FKs; no duplication of their data.

## Mapping to Prisma

- Indexes on `fineId`, `userId`, `timestamp`, `librarianId`
