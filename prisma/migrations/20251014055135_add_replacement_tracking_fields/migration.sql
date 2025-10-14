-- AlterTable
ALTER TABLE `borrowrequest` MODIFY `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE `lost_damaged_report` ADD COLUMN `replacementBookCopyId` VARCHAR(191) NULL,
    ADD COLUMN `replacementStatus` ENUM('PENDING_REPLACEMENT', 'REPLACEMENT_BROUGHT', 'REPLACEMENT_VERIFIED') NULL,
    ADD COLUMN `replacementVerifiedBy` VARCHAR(191) NULL,
    ADD COLUMN `replacementVerifiedDate` DATETIME(3) NULL,
    ADD COLUMN `resolutionChoice` ENUM('PAY', 'REPLACE') NULL;

-- CreateIndex
CREATE INDEX `resolutionChoice` ON `lost_damaged_report`(`resolutionChoice`);

-- CreateIndex
CREATE INDEX `replacementStatus` ON `lost_damaged_report`(`replacementStatus`);

-- CreateIndex
CREATE INDEX `replacementBookCopyId` ON `lost_damaged_report`(`replacementBookCopyId`);

-- AddForeignKey
ALTER TABLE `lost_damaged_report` ADD CONSTRAINT `lost_damaged_report_replacementBookCopyId_fkey` FOREIGN KEY (`replacementBookCopyId`) REFERENCES `bookcopy`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lost_damaged_report` ADD CONSTRAINT `lost_damaged_report_replacementVerifiedBy_fkey` FOREIGN KEY (`replacementVerifiedBy`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
