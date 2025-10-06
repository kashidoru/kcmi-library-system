# Normalization: `fine`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- Unique: `transactionId` (1:1 to borrow transaction)
- FKs: `transactionId → borrowtransaction(id)`, `userId → user(id)`
- Attributes: `amount`, `amountPaid`, `amountDue`, `fineType`, `daysOverdue`, `status`, `dates`, `paymentMethod?`, `notes?`

## UNF

- Fine details embedded inside `borrowtransaction` with nested payment logs.

## 1NF

- One row per fine; payment logs separated to `transaction_log`.
- Atomic attributes.

## 2NF

- Single-column PK.

## 3NF

- Reference `borrowtransaction` and `user` via FKs; no duplication of their data.
- All attributes depend on fine `id`.

## Mapping to Prisma

- Enums: `fine_status`
- Relations: `borrowtransaction`, `user`, `transactionLogs[]`
