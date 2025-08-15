-- Create return_transaction table
-- This table stores information about returned books and their conditions

CREATE TABLE `return_transaction` (
  `id` VARCHAR(191) NOT NULL,
  `borrowTransactionId` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `bookId` VARCHAR(191) NOT NULL,
  `bookCopyId` VARCHAR(191) NOT NULL,
  `returnDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `returnCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
  `librarianId` VARCHAR(191) NOT NULL,
  `notes` TEXT NULL,
  `fineAmount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `fineStatus` ENUM('NONE', 'PENDING', 'PAID', 'WAIVED') NOT NULL DEFAULT 'NONE',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_return_transaction_borrow` (`borrowTransactionId`),
  INDEX `idx_return_transaction_user` (`userId`),
  INDEX `idx_return_transaction_book` (`bookId`),
  INDEX `idx_return_transaction_bookcopy` (`bookCopyId`),
  INDEX `idx_return_transaction_date` (`returnDate`),
  CONSTRAINT `fk_return_borrow` FOREIGN KEY (`borrowTransactionId`) REFERENCES `BorrowTransaction` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_return_user` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_return_book` FOREIGN KEY (`bookId`) REFERENCES `Book` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_return_bookcopy` FOREIGN KEY (`bookCopyId`) REFERENCES `BookCopy` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_return_librarian` FOREIGN KEY (`librarianId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
