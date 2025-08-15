-- Create BorrowTransaction table
CREATE TABLE `BorrowTransaction` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `bookId` VARCHAR(191) NOT NULL,
  `bookCopyId` VARCHAR(191) NOT NULL,
  `borrowDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `dueDate` DATETIME(3) NOT NULL,
  `returnDate` DATETIME(3) NULL,
  `initialCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
  `returnCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NULL,
  PRIMARY KEY (`id`),
  INDEX `BorrowTransaction_userId_fkey` (`userId`),
  INDEX `BorrowTransaction_bookId_fkey` (`bookId`),
  INDEX `BorrowTransaction_bookCopyId_fkey` (`bookCopyId`),
  CONSTRAINT `BorrowTransaction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `BorrowTransaction_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `BorrowTransaction_bookCopyId_fkey` FOREIGN KEY (`bookCopyId`) REFERENCES `BookCopy` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Insert sample borrow transactions
INSERT INTO `BorrowTransaction` (`id`, `userId`, `bookId`, `bookCopyId`, `borrowDate`, `dueDate`, `initialCondition`) VALUES
('trans_001', 'user_004', 'book_001', 'copy_001', '2024-01-15 10:00:00', '2024-02-15 10:00:00', 'GOOD'),
('trans_002', 'user_003', 'book_002', 'copy_004', '2024-01-20 14:30:00', '2024-02-20 14:30:00', 'EXCELLENT');
