# Normalization: `bookreservation`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- FKs: `bookId → book(id)`, `userId → user(id)`, `bookCopyId? → bookcopy(id)`, `librarianId? → user(id)`
- Attributes: reservation lifecycle fields, `priority`, `notificationsSent`, notes, timestamps, and condition fields.

## UNF

- Reservations stored as repeating groups under `book` with nested events and notifications.

## 1NF

- One row per reservation; atomic attributes.
- Surrogate PK `id`.

## 2NF

- Single-column PK; no partial dependencies.

## 3NF

- Links to `user`, `book`, and `bookcopy` via FKs; no embedded person/book details.
- All non-key attributes depend on reservation `id`.

## Mapping to Prisma

- Enums: `bookreservation_status`
- Relations: `book`, `user`, `bookcopy?`, `librarian?`
