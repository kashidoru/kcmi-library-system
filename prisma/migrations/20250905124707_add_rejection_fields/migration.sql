-- AlterTable
ALTER TABLE `user` ADD COLUMN `rejectionReason` VARCHAR(191) NULL,
ADD COLUMN `rejectionDate` DATETIME(3) NULL;
