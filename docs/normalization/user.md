# Normalization: `user`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- Unique: `email`
- Attributes: identity, roles, statuses, academic fields, photo fields, auth fields, approval fields, and audit timestamps.

## UNF

- A single user profile might include nested arrays of sessions, transactions, requests, and photos.

## 1NF

- Keep the `user` row atomic; move repeating groups to separate tables (`userSession`, `borrowtransaction`, etc.).
- Surrogate PK `id`.

## 2NF

- Single-column PK; no partial dependencies.

## 3NF

- Photos stored as scalar URLs/paths; no duplication of related entity data.
- All non-key attributes depend on the user `id`.

## Mapping to Prisma

- Enums: `user_role`, `user_status`
- Relations: multiple one-to-many navigations to requests, transactions, fines, sessions, logs.
