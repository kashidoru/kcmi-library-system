-- CreateTable
CREATE TABLE `lost_damaged_report` (
    `id` VARCHAR(191) NOT NULL,
    `reportType` ENUM('LOST', 'DAMAGED') NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `bookCopyId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `transactionId` VARCHAR(191) NOT NULL,
    `reportDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reportedBy` ENUM('BORROWER', 'LIBRARIAN') NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `replacementCost` DOUBLE NOT NULL DEFAULT 0,
    `fineAmount` DOUBLE NOT NULL DEFAULT 0,
    `status` ENUM('PENDING', 'ON_PROCESS', 'RESOLVED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `resolutionDate` DATETIME(3) NULL,
    `resolutionType` ENUM('REPLACEMENT', 'FINE_PAID', 'WAIVED', 'PARTIAL_PAYMENT') NULL,
    `resolutionNotes` VARCHAR(191) NULL,
    `librarianId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `bookId`(`bookId`),
    INDEX `userId`(`userId`),
    INDEX `status`(`status`),
    INDEX `reportDate`(`reportDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `lost_damaged_report` ADD CONSTRAINT `lost_damaged_report_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `book`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lost_damaged_report` ADD CONSTRAINT `lost_damaged_report_bookCopyId_fkey` FOREIGN KEY (`bookCopyId`) REFERENCES `bookcopy`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lost_damaged_report` ADD CONSTRAINT `lost_damaged_report_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lost_damaged_report` ADD CONSTRAINT `lost_damaged_report_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `borrowtransaction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lost_damaged_report` ADD CONSTRAINT `lost_damaged_report_librarianId_fkey` FOREIGN KEY (`librarianId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
