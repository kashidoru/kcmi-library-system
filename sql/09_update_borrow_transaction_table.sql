-- Update BorrowTransaction table to add missing fields
-- This script adds the status and librarianId fields that are expected by the Prisma schema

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
