-- CreateTable
CREATE TABLE `borrowrequest` (
    `id` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `requestDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expectedReturnDate` DATETIME(3) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `initialCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NULL,
    `conditionNotes` VARCHAR(191) NULL,
    `requestNotes` VARCHAR(191) NULL,
    `processedDate` DATETIME(3) NULL,
    `processedBy` VARCHAR(191) NULL,
    `rejectionReason` VARCHAR(191) NULL,

    INDEX `BorrowRequest_bookId_fkey`(`bookId`),
    INDEX `BorrowRequest_userId_fkey`(`userId`),
    INDEX `idx_borrow_request_status`(`status`),
    INDEX `idx_borrow_request_date`(`requestDate`),
    INDEX `borrowrequest_processedBy_fkey`(`processedBy`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `borrowrequest` ADD CONSTRAINT `borrowrequest_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `borrowrequest` ADD CONSTRAINT `borrowrequest_processedBy_fkey` FOREIGN KEY (`processedBy`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `borrowrequest` ADD CONSTRAINT `borrowrequest_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
