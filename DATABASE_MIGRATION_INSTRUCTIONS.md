# Database Migration Instructions

## Problem
The OPAC module is failing because the database schema is missing the new fields that were added to support the enhanced shelf location system.

## Required Fields
The following fields need to be added to the `book` table:
- `shelfLocationPrefix` (VARCHAR(50), default 'Fi')
- `courseProgram` (VARCHAR(50), nullable)
- `isBorrowable` (BOOLEAN, default TRUE)

## Migration Steps

### Step 1: Update Prisma Schema
The schema has been updated in `prisma/schema.prisma` with the new fields uncommented.

### Step 2: Run Database Migration
Execute the SQL script in `sql/add_shelf_location_fields.sql`:

```bash
# Connect to your MySQL database and run:
mysql -h 31.97.191.87 -u [username] -p [database_name] < sql/add_shelf_location_fields.sql
```

### Step 3: Generate Prisma Client
After the database migration, regenerate the Prisma client:

```bash
npx prisma generate
```

### Step 4: Verify Migration
The SQL script includes verification queries to check that the migration was successful.

## What the Migration Does

1. **Adds the new columns** to the book table
2. **Maps existing shelf locations** to appropriate prefixes:
   - CS-*, A1-*, SHELF-* → 'Fi' (College)
   - HS-*, HIGH-* → 'Fi/HS' (High School)
   - ELEM-*, E-* → 'Fi/E' (Elementary)
   - K-*, KINDER-* → 'Fi/K' (Kindergarten)
   - SENH-*, SENIOR-* → 'Fi/senH' (Senior High)

3. **Sets course programs** based on categories:
   - Education/Elementary categories → 'BEED'
   - Secondary/High School categories → 'BSED'

4. **Sets borrowable status**:
   - Reference/Periodical categories → FALSE
   - All others → TRUE

## After Migration
Once the migration is complete, the OPAC module will work properly with:
- ✅ Location browsing by academic level (Fi, Fi/HS, Fi/E, Fi/K, Fi/senH)
- ✅ Course program filtering (BEED, BSED)
- ✅ Borrowable status filtering
- ✅ No more 500 errors

## Rollback (if needed)
If you need to rollback the migration:

```sql
ALTER TABLE `book` 
DROP COLUMN `shelfLocationPrefix`,
DROP COLUMN `courseProgram`,
DROP COLUMN `isBorrowable`;
```
