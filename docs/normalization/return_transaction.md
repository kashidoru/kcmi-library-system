# Normalization: `return_transaction`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- Unique: `borrowTransactionId`
- FKs: `borrowTransactionId → borrowtransaction(id)`, `userId → user(id)`, `bookId → book(id)`, `bookCopyId → bookcopy(id)`, `librarianId → user(id)`
- Attributes: `returnDate`, `returnCondition`, `notes?`, `fineAmount`, `fineStatus`, timestamps.

## UNF

- Return details embedded within `borrowtransaction` as a nested structure.

## 1NF

- One row per return; atomic attributes.

## 2NF

- Single-column PK.

## 3NF

- Use FKs to reference related entities; do not duplicate their details.

## Mapping to Prisma

- Enums: `return_transaction_returnCondition`, `return_transaction_fineStatus`
- Relations: `bookcopy`, `book`, `borrowtransaction`, `librarian`, `user`
