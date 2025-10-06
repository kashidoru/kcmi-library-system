# Normalization: `notification`

UNF → 1NF → 2NF → 3NF leading to the current table.

## Final table (in use)

- PK: `id`
- Attributes: `type`, `title`, `message`, `module`, `submodule?`, `data?`, `target`, `timestamp`, `read`

## UNF

- Notifications stored as arrays under users or modules.

## 1NF

- One row per notification; atomic attributes.

## 2NF

- Single-column PK.

## 3NF

- Avoid embedding target entity data; carry only identifiers or scalar context.

## Mapping to Prisma

- Indexes on `type`, `read`, `timestamp`, `target`
