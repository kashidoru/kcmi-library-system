# Normalization: `userSession`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- Unique: `sessionId`
- FK: `userId → user(id)`
- Attributes: `deviceInfo`, `loginTime`, `logoutTime?`, `lastActivity`, `isActive`

## UNF

- Sessions embedded as an array under `user`.

## 1NF

- One row per session; atomic attributes.

## 2NF

- Single-column PK.

## 3NF

- Reference `user` via FK; do not embed user profile fields.

## Mapping to Prisma

- Indexes on `userId`, `sessionId`, `isActive`, `lastActivity`
