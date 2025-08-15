-- CreateTable
CREATE TABLE `book` (
    `id` VARCHAR(191) NOT NULL,
    `isbn` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `subtitle` VARCHAR(191) NULL,
    `author` VARCHAR(191) NOT NULL,
    `publisher` VARCHAR(191) NOT NULL,
    `year` VARCHAR(191) NOT NULL,
    `edition` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `ddcClassification` VARCHAR(191) NOT NULL,
    `callNumber` VARCHAR(191) NOT NULL,
    `shelfLocation` VARCHAR(191) NOT NULL,
    `pages` INTEGER NOT NULL,
    `condition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
    `availabilityStatus` ENUM('AVAILABLE', 'BORROWED', 'RESERVED', 'LOST', 'DAMAGED') NOT NULL,
    `qrCode` VARCHAR(191) NOT NULL,
    `dateAdded` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `totalCopies` INTEGER NOT NULL,
    `availableCopies` INTEGER NOT NULL,
    `deletionDate` DATETIME(3) NULL,
    `deletionReason` VARCHAR(191) NULL,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `Book_isbn_key`(`isbn`),
    UNIQUE INDEX `Book_qrCode_key`(`qrCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bookcopy` (
    `id` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `copyNumber` INTEGER NOT NULL,
    `condition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
    `status` ENUM('AVAILABLE', 'BORROWED', 'RESERVED', 'LOST', 'DAMAGED') NOT NULL,
    `location` VARCHAR(191) NOT NULL,
    `qr` VARCHAR(191) NULL,
    `dateAcquired` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastUpdated` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BookCopy_qr_key`(`qr`),
    INDEX `BookCopy_bookId_fkey`(`bookId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bookrequest` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `bookTitle` VARCHAR(191) NOT NULL,
    `author` VARCHAR(191) NOT NULL,
    `isbn` VARCHAR(191) NULL,
    `publisher` VARCHAR(191) NOT NULL,
    `edition` VARCHAR(191) NULL,
    `estimatedPrice` DOUBLE NOT NULL,
    `justification` VARCHAR(191) NOT NULL,
    `priority` ENUM('HIGH', 'MEDIUM', 'LOW') NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL,
    `dateRequested` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `dateReviewed` DATETIME(3) NULL,
    `reviewedBy` VARCHAR(191) NULL,
    `adminStatus` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,

    INDEX `BookRequest_userId_fkey`(`userId`),
    INDEX `idx_book_request_user`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bookreservation` (
    `id` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `reservationDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiryDate` DATETIME(3) NOT NULL,
    `status` ENUM('ACTIVE', 'READY', 'EXPIRED', 'FULFILLED', 'CANCELLED') NOT NULL,
    `priority` INTEGER NOT NULL,
    `notificationsSent` INTEGER NOT NULL DEFAULT 0,
    `notes` VARCHAR(191) NULL,

    INDEX `BookReservation_bookId_fkey`(`bookId`),
    INDEX `BookReservation_userId_fkey`(`userId`),
    INDEX `idx_book_reservation_book`(`bookId`),
    INDEX `idx_book_reservation_user`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `borrowtransaction` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `bookCopyId` VARCHAR(191) NOT NULL,
    `borrowDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `dueDate` DATETIME(3) NOT NULL,
    `returnDate` DATETIME(3) NULL,
    `initialCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
    `returnCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NULL,
    `status` ENUM('ACTIVE', 'RETURNED', 'OVERDUE', 'LOST') NOT NULL DEFAULT 'ACTIVE',
    `librarianId` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,

    INDEX `BorrowTransaction_bookCopyId_fkey`(`bookCopyId`),
    INDEX `BorrowTransaction_bookId_fkey`(`bookId`),
    INDEX `BorrowTransaction_userId_fkey`(`userId`),
    INDEX `idx_borrow_transaction_book`(`bookId`),
    INDEX `idx_borrow_transaction_user`(`userId`),
    INDEX `idx_borrow_transaction_status`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `conditionchange` (
    `id` VARCHAR(191) NOT NULL,
    `bookCopyId` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `previousCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
    `newCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
    `reason` VARCHAR(191) NOT NULL,
    `librarianId` VARCHAR(191) NOT NULL,

    INDEX `ConditionChange_bookCopyId_fkey`(`bookCopyId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fine` (
    `id` VARCHAR(191) NOT NULL,
    `transactionId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `amount` DOUBLE NOT NULL,
    `amountPaid` DOUBLE NOT NULL DEFAULT 0,
    `amountDue` DOUBLE NOT NULL DEFAULT 0,
    `fineType` VARCHAR(191) NOT NULL DEFAULT 'Overdue fine',
    `daysOverdue` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('UNPAID', 'PARTIAL', 'PAID', 'WAIVED') NOT NULL,
    `dateIssued` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `datePaid` DATETIME(3) NULL,
    `paymentMethod` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,

    UNIQUE INDEX `Fine_transactionId_key`(`transactionId`),
    INDEX `Fine_userId_fkey`(`userId`),
    INDEX `idx_fine_user`(`userId`),
    INDEX `fine_status_idx`(`status`),
    INDEX `fine_amountDue_idx`(`amountDue`),
    INDEX `fine_dateIssued_idx`(`dateIssued`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user` (
    `id` VARCHAR(191) NOT NULL,
    `firstName` VARCHAR(191) NOT NULL,
    `middleInitial` VARCHAR(191) NULL,
    `lastName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `role` ENUM('STUDENT', 'TEACHER', 'LIBRARIAN') NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'PENDING', 'GRADUATED', 'TRANSFERRED', 'SUSPENDED', 'TERMINATED', 'RETIRED', 'RESIGNED') NOT NULL,
    `dateCreated` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastLogin` DATETIME(3) NULL,
    `academicLevelType` VARCHAR(191) NULL,
    `gradeLevel` VARCHAR(191) NULL,
    `course` VARCHAR(191) NULL,
    `department` VARCHAR(191) NULL,
    `librarianRole` VARCHAR(191) NULL,
    `studentPhoto` VARCHAR(191) NULL,
    `idPhoto` VARCHAR(191) NULL,
    `deactivationReason` VARCHAR(191) NULL,
    `deactivationDate` DATETIME(3) NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `return_transaction` (
    `id` VARCHAR(191) NOT NULL,
    `borrowTransactionId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `bookCopyId` VARCHAR(191) NOT NULL,
    `returnDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `returnCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
    `librarianId` VARCHAR(191) NOT NULL,
    `notes` VARCHAR(191) NULL,
    `fineAmount` DOUBLE NOT NULL DEFAULT 0,
    `fineStatus` ENUM('NONE', 'PENDING', 'PAID', 'WAIVED') NOT NULL DEFAULT 'NONE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `return_transaction_borrowTransactionId_key`(`borrowTransactionId`),
    INDEX `idx_return_transaction_user`(`userId`),
    INDEX `idx_return_transaction_book`(`bookId`),
    INDEX `idx_return_transaction_bookcopy`(`bookCopyId`),
    INDEX `idx_return_transaction_date`(`returnDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transaction_log` (
    `id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `fineId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `amount` DOUBLE NOT NULL DEFAULT 0,
    `action` VARCHAR(191) NOT NULL,
    `notes` VARCHAR(191) NULL,
    `librarianId` VARCHAR(191) NULL,
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `transaction_log_fineId_idx`(`fineId`),
    INDEX `transaction_log_userId_idx`(`userId`),
    INDEX `transaction_log_timestamp_idx`(`timestamp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `bookcopy` ADD CONSTRAINT `BookCopy_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bookrequest` ADD CONSTRAINT `BookRequest_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bookreservation` ADD CONSTRAINT `BookReservation_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bookreservation` ADD CONSTRAINT `BookReservation_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `borrowtransaction` ADD CONSTRAINT `BorrowTransaction_bookCopyId_fkey` FOREIGN KEY (`bookCopyId`) REFERENCES `bookcopy`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `borrowtransaction` ADD CONSTRAINT `BorrowTransaction_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `borrowtransaction` ADD CONSTRAINT `BorrowTransaction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `borrowtransaction` ADD CONSTRAINT `borrowtransaction_librarianId_fkey` FOREIGN KEY (`librarianId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conditionchange` ADD CONSTRAINT `ConditionChange_bookCopyId_fkey` FOREIGN KEY (`bookCopyId`) REFERENCES `bookcopy`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fine` ADD CONSTRAINT `Fine_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `borrowtransaction`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fine` ADD CONSTRAINT `Fine_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_borrowTransactionId_fkey` FOREIGN KEY (`borrowTransactionId`) REFERENCES `borrowtransaction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `book`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_bookCopyId_fkey` FOREIGN KEY (`bookCopyId`) REFERENCES `bookcopy`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_librarianId_fkey` FOREIGN KEY (`librarianId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_log` ADD CONSTRAINT `transaction_log_fineId_fkey` FOREIGN KEY (`fineId`) REFERENCES `fine`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_log` ADD CONSTRAINT `transaction_log_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_log` ADD CONSTRAINT `transaction_log_librarianId_fkey` FOREIGN KEY (`librarianId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
