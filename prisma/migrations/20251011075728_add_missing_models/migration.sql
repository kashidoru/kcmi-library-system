-- AlterTable
ALTER TABLE `user` MODIFY `role` ENUM('STUDENT', 'TEACHER', 'LIBRARIAN', 'ADMIN') NOT NULL;

-- CreateTable
CREATE TABLE `notification` (
    `id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `message` VARCHAR(191) NOT NULL,
    `module` VARCHAR(191) NOT NULL,
    `submodule` VARCHAR(191) NULL,
    `data` VARCHAR(191) NULL,
    `target` VARCHAR(191) NOT NULL DEFAULT 'both',
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `read` BOOLEAN NOT NULL DEFAULT false,

    INDEX `notification_type_idx`(`type`),
    INDEX `notification_read_idx`(`read`),
    INDEX `notification_timestamp_idx`(`timestamp`),
    INDEX `notification_target_idx`(`target`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `renewal_request` (
    `id` VARCHAR(255) NOT NULL,
    `borrowTransactionId` VARCHAR(255) NOT NULL,
    `userId` VARCHAR(255) NOT NULL,
    `bookId` VARCHAR(255) NOT NULL,
    `bookCopyId` VARCHAR(255) NOT NULL,
    `currentDueDate` DATETIME(3) NOT NULL,
    `requestedDueDate` DATETIME(3) NOT NULL,
    `reason` TEXT NULL,
    `notes` TEXT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NULL DEFAULT 'PENDING',
    `requestDate` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
    `approvedDate` DATETIME(3) NULL,
    `approvedBy` VARCHAR(255) NULL,
    `rejectionReason` TEXT NULL,
    `createdAt` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_renewal_date`(`requestDate`),
    INDEX `idx_renewal_status`(`status`),
    INDEX `idx_renewal_user`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `userSession` (
    `id` VARCHAR(191) NOT NULL,
    `sessionId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `deviceInfo` VARCHAR(191) NOT NULL,
    `loginTime` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `logoutTime` DATETIME(3) NULL,
    `lastActivity` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `userSession_sessionId_key`(`sessionId`),
    INDEX `idx_user_session_user`(`userId`),
    INDEX `idx_user_session_id`(`sessionId`),
    INDEX `idx_user_session_active`(`isActive`),
    INDEX `idx_user_session_activity`(`lastActivity`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `userSession` ADD CONSTRAINT `userSession_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
