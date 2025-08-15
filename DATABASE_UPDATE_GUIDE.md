# Database Update Guide

## Issue

The borrowing functionality is failing because the database is missing some fields and tables that the Prisma schema expects.

## Required Updates

### 1. Update BorrowTransaction Table

Run this SQL script in phpMyAdmin to add the missing fields:

```sql
-- Add status field with default value
ALTER TABLE `BorrowTransaction`
ADD COLUMN `status` ENUM('ACTIVE', 'RETURNED', 'OVERDUE', 'LOST') NOT NULL DEFAULT 'ACTIVE';

-- Add librarianId field (nullable)
ALTER TABLE `BorrowTransaction`
ADD COLUMN `librarianId` VARCHAR(191) NULL;

-- Add index for status field
CREATE INDEX `idx_borrow_transaction_status` ON `BorrowTransaction` (`status`);

-- Add foreign key constraint for librarianId
ALTER TABLE `BorrowTransaction`
ADD CONSTRAINT `fk_borrow_transaction_librarian`
FOREIGN KEY (`librarianId`) REFERENCES `User` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Update existing records to have proper status
UPDATE `BorrowTransaction` SET `status` = 'ACTIVE' WHERE `status` IS NULL;
```

### 2. Create Return Transaction Table

Run this SQL script to create the return_transaction table:

```sql
CREATE TABLE `return_transaction` (
  `id` VARCHAR(191) NOT NULL,
  `borrowTransactionId` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `bookId` VARCHAR(191) NOT NULL,
  `bookCopyId` VARCHAR(191) NOT NULL,
  `returnDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `returnCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
  `librarianId` VARCHAR(191) NOT NULL,
  `notes` TEXT NULL,
  `fineAmount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `fineStatus` ENUM('NONE', 'PENDING', 'PAID', 'WAIVED') NOT NULL DEFAULT 'NONE',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_return_transaction_borrow` (`borrowTransactionId`),
  INDEX `idx_return_transaction_user` (`userId`),
  INDEX `idx_return_transaction_book` (`bookId`),
  INDEX `idx_return_transaction_bookcopy` (`bookCopyId`),
  INDEX `idx_return_transaction_date` (`returnDate`),
  CONSTRAINT `fk_return_borrow` FOREIGN KEY (`borrowTransactionId`) REFERENCES `BorrowTransaction` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_return_user` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_return_book` FOREIGN KEY (`bookId`) REFERENCES `Book` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_return_bookcopy` FOREIGN KEY (`bookCopyId`) REFERENCES `BookCopy` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_return_librarian` FOREIGN KEY (`librarianId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Steps to Execute

1. **Open phpMyAdmin** in your browser
2. **Select your database** (e.g., `school_library_db`)
3. **Go to the SQL tab**
4. **Copy and paste the first SQL script** (Update BorrowTransaction Table)
5. **Click "Go" to execute**
6. **Copy and paste the second SQL script** (Create Return Transaction Table)
7. **Click "Go" to execute**

## Verification

After running the scripts, you should see:

- `BorrowTransaction` table now has `status` and `librarianId` columns
- New `return_transaction` table exists
- All foreign key constraints are properly set

## After Database Update

1. **Restart your development server**: `npm run dev`
2. **Try the borrowing functionality again**
3. **The transaction details dialog should now work**
4. **Borrowing should save to the database successfully**

## Troubleshooting

If you get foreign key constraint errors:

1. Make sure all referenced tables exist (`User`, `Book`, `BookCopy`)
2. Check that the data types match exactly (`VARCHAR(191)`)
3. Verify that the referenced IDs exist in the parent tables

## Files Created

- `sql/09_update_borrow_transaction_table.sql` - Updates BorrowTransaction table
- `sql/11_create_return_transaction_table.sql` - Creates return_transaction table
- `DATABASE_UPDATE_GUIDE.md` - This guide
