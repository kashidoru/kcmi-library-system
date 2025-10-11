-- AlterTable
ALTER TABLE `book` ADD COLUMN `courseProgram` VARCHAR(191) NULL,
    ADD COLUMN `isBorrowable` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `shelfLocationPrefix` VARCHAR(191) NOT NULL DEFAULT 'Fi';

-- AlterTable
ALTER TABLE `user` ADD COLUMN `idPhotoApproved` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `idPhotoApprovedAt` DATETIME(3) NULL,
    ADD COLUMN `idPhotoApprovedBy` VARCHAR(191) NULL,
    ADD COLUMN `idPhotoRejected` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `idPhotoRejectionReason` VARCHAR(191) NULL,
    ADD COLUMN `studentPhotoApproved` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `studentPhotoApprovedAt` DATETIME(3) NULL,
    ADD COLUMN `studentPhotoApprovedBy` VARCHAR(191) NULL,
    ADD COLUMN `studentPhotoRejected` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `studentPhotoRejectionReason` VARCHAR(191) NULL;
