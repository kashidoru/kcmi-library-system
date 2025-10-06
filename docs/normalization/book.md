# Normalization: `book`

This document explains how the final 3NF `book` table could be derived through normalization steps (UNF → 1NF → 2NF → 3NF). It does not change the existing schema; it documents the reasoning that leads to the current design.

## Final table (in use)

- Primary key: `id`
- Candidate keys and constraints: `isbn` unique, `qrCode` unique
- Notable attributes: `title`, `subtitle?`, `author`, `publisher`, `year`, `edition`, `category`, `ddcClassification`, `callNumber`, `shelfLocation`, `pages`, `condition`, `availabilityStatus`, `dateAdded`, `totalCopies`, `availableCopies`, `deletionDate?`, `deletionReason?`, `isArchived`, `shelfLocationPrefix`, `courseProgram?`, `isBorrowable`

## Assumed business rules

- One row represents a distinct intellectual work (book record). Multiple physical copies are modeled in `bookcopy`.
- `isbn` identifies an edition uniquely across the catalog and is enforced unique.
- Availability of individual copies is tracked in `bookcopy`; aggregated counts live here for performance.

## UNF (Unnormalized Form)

- Potential UNF design would allow repeating groups like multiple authors, multiple categories, multiple copy records embedded, e.g. attributes: `authors[]`, `categories[]`, `copies[]` with nested structures, and free-form combined fields like `"DDC:123.4 | Call:QA76"`.

## 1NF (Eliminate repeating groups, atomic values)

- Split repeating groups into separate rows/relations:
  - Move physical copy details to a separate relation → `bookcopy`.
  - Keep atomic scalar attributes in `book` (single `author`, `category`). If multi-author is needed, a junction table would be used, but current model keeps single `author`.
- Ensure each attribute is atomic: `ddcClassification`, `callNumber`, `shelfLocation` stored separately.
- Define primary key: `id`.

## 2NF (Eliminate partial dependency on part of a composite key)

- Since the chosen primary key is a single attribute (`id`), 2NF violations via composite keys do not apply.
- Note: if `(isbn, edition)` had been the key, attributes like `title`, `publisher`, `year` might depend partially on `isbn`. Using surrogate key avoids this issue.

## 3NF (Eliminate transitive dependencies)

- Avoid attributes depending on non-key attributes:
  - Copy state is not stored here; it’s in `bookcopy` to avoid transitive dependency of availability on copy.
  - Aggregations `totalCopies` and `availableCopies` are derived from `bookcopy` but may be materialized here. This is a controlled denormalization for performance; they are functionally dependent on `id` via business logic, not on another non-key.
  - `shelfLocationPrefix` is treated as independent cataloging metadata rather than computed from `shelfLocation` to avoid hidden dependencies.

## Functional dependencies (representative)

- `id → {isbn, title, subtitle, author, publisher, year, edition, category, ddcClassification, callNumber, shelfLocation, pages, condition, availabilityStatus, qrCode, dateAdded, totalCopies, availableCopies, deletionDate, deletionReason, isArchived, shelfLocationPrefix, courseProgram, isBorrowable}`
- `isbn → {title, author, publisher, year, edition}` often holds in practice but can vary by data quality; enforced uniqueness prevents duplicates.

## Mapping to Prisma model

- Keys: `id` (PK), `isbn` (unique), `qrCode` (unique)
- Relations: one-to-many to `bookcopy`, `bookreservation`, `borrowrequest`, `borrowtransaction`, `return_transaction`
- Enums: `condition` uses `book_condition`, `availabilityStatus` uses `book_availabilityStatus`
