# Normalization: `conditionchange`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- FK: `bookCopyId → bookcopy(id)`
- Attributes: `date`, `previousCondition`, `newCondition`, `reason`, `librarianId`

## UNF

- Multiple condition changes stored as a list inside `bookcopy`.

## 1NF

- One row per condition change; atomic attributes.
- Surrogate PK `id`.

## 2NF

- Single-column PK avoids partial dependencies.

## 3NF

- Links to `bookcopy` by FK; no embedding of copy or librarian details.
- All non-key attributes depend only on `id`.

## Mapping to Prisma

- Enums: `conditionchange_previousCondition`, `conditionchange_newCondition`
- Relation: `bookcopy`
