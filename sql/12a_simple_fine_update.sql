-- =====================================================
-- SIMPLE FINE TABLE UPDATE (Step by Step)
-- Run these commands one by one to avoid errors
-- =====================================================

-- Step 1: Add amountPaid column
ALTER TABLE `Fine` ADD COLUMN `amountPaid` DOUBLE PRECISION DEFAULT 0.00 AFTER `amount`;

-- Step 2: Add amountDue column  
ALTER TABLE `Fine` ADD COLUMN `amountDue` DOUBLE PRECISION DEFAULT 0.00 AFTER `amountPaid`;

-- Step 3: Add fineType column
ALTER TABLE `Fine` ADD COLUMN `fineType` VARCHAR(191) DEFAULT 'Overdue fine' AFTER `amountDue`;

-- Step 4: Add daysOverdue column
ALTER TABLE `Fine` ADD COLUMN `daysOverdue` INT DEFAULT 0 AFTER `fineType`;

-- Step 5: Update existing fines
UPDATE `Fine` SET `amountPaid` = 0.00 WHERE `amountPaid` IS NULL;
UPDATE `Fine` SET `amountDue` = `amount` WHERE `amountDue` IS NULL;
UPDATE `Fine` SET `fineType` = 'Overdue fine' WHERE `fineType` IS NULL;
UPDATE `Fine` SET `daysOverdue` = 0 WHERE `daysOverdue` IS NULL;

-- Step 6: Verify the structure
DESCRIBE `Fine`;

-- Step 7: Check the data
SELECT * FROM `Fine` LIMIT 3;
