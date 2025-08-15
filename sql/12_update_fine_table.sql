-- =====================================================
-- UPDATE FINE TABLE STRUCTURE
-- This script adds missing fields required for payment functionality
-- =====================================================

-- Step 1: Add missing columns to Fine table
ALTER TABLE `Fine` 
ADD COLUMN `amountPaid` DOUBLE PRECISION DEFAULT 0.00 AFTER `amount`,
ADD COLUMN `amountDue` DOUBLE PRECISION DEFAULT 0.00 AFTER `amountPaid`,
ADD COLUMN `fineType` VARCHAR(191) DEFAULT 'Overdue fine' AFTER `amountDue`,
ADD COLUMN `daysOverdue` INT DEFAULT 0 AFTER `fineType`;

-- Step 2: Update existing fines with default values
UPDATE `Fine` SET 
  `amountPaid` = 0.00,
  `amountDue` = `amount`,
  `fineType` = 'Overdue fine',
  `daysOverdue` = 0
WHERE `amountPaid` IS NULL;

-- Step 3: Add performance indexes
CREATE INDEX `Fine_status_idx` ON `Fine` (`status`);
CREATE INDEX `Fine_amountDue_idx` ON `Fine` (`amountDue`);
CREATE INDEX `Fine_dateIssued_idx` ON `Fine` (`dateIssued`);
CREATE INDEX `Fine_fineType_idx` ON `Fine` (`fineType`);

-- Step 4: Verify the updated structure
DESCRIBE `Fine`;

-- Step 5: Show sample data to confirm update
SELECT 
  id, 
  amount, 
  amountPaid, 
  amountDue, 
  fineType, 
  daysOverdue, 
  status, 
  dateIssued 
FROM `Fine` 
LIMIT 5;

-- Step 6: Update any fines that might have incorrect status values
UPDATE `Fine` SET `status` = 'UNPAID' WHERE `status` NOT IN ('UNPAID', 'PARTIAL', 'PAID', 'WAIVED');

-- Step 7: Ensure all fines have proper amountDue calculation
UPDATE `Fine` SET `amountDue` = `amount` - `amountPaid` WHERE `amountDue` IS NULL OR `amountDue` < 0;

-- Step 8: Final verification
SELECT 
  COUNT(*) as total_fines,
  SUM(CASE WHEN status = 'UNPAID' THEN 1 ELSE 0 END) as unpaid_fines,
  SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) as paid_fines,
  SUM(CASE WHEN status = 'WAIVED' THEN 1 ELSE 0 END) as waived_fines,
  SUM(CASE WHEN status = 'PARTIAL' THEN 1 ELSE 0 END) as partial_fines
FROM `Fine`;
