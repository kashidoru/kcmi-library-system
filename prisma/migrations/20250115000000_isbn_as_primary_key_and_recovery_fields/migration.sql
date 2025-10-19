-- AlterTable
ALTER TABLE `book` MODIFY `isbn` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `book` ADD COLUMN `isSpecialBook` BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN `specialBookType` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `lost_damaged_report` ADD COLUMN `recoveryDate` DATETIME(3) NULL,
ADD COLUMN `recoveryCondition` VARCHAR(191) NULL,
ADD COLUMN `recoveryNotes` VARCHAR(191) NULL,
ADD COLUMN `recoveredBy` VARCHAR(191) NULL;
