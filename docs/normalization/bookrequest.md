# Normalization: `bookrequest`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- FK: `userId → user(id)`
- Attributes: `bookTitle`, `author`, `isbn?`, `publisher`, `edition?`, `estimatedPrice`, `justification`, `priority`, `status`, dates and review fields.

## UNF

- Requests embedded as arrays under `user` with nested reviewer notes.

## 1NF

- One row per request; atomic attributes.
- Surrogate PK `id`.

## 2NF

- Single-column PK eliminates partial dependencies.

## 3NF

- Reviewer and admin metadata stored as scalars or via references (no embedded user profile data).
- All fields depend on request `id`.

## Mapping to Prisma

- Relations: `user`
- Enums: `bookrequest_priority`, `bookrequest_status`
