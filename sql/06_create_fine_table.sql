-- Create Fine table
CREATE TABLE `Fine` (
  `id` VARCHAR(191) NOT NULL,
  `transactionId` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `amount` DOUBLE PRECISION NOT NULL,
  `status` ENUM('UNPAID', 'PARTIAL', 'PAID', 'WAIVED') NOT NULL,
  `dateIssued` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `datePaid` DATETIME(3) NULL,
  `paymentMethod` VARCHAR(191) NULL,
  `notes` VARCHAR(191) NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `Fine_transactionId_key` (`transactionId`),
  INDEX `Fine_userId_fkey` (`userId`),
  CONSTRAINT `Fine_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `BorrowTransaction` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `Fine_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Insert sample fines
INSERT INTO `Fine` (`id`, `transactionId`, `userId`, `amount`, `status`, `dateIssued`) VALUES
('fine_001', 'trans_001', 'user_004', 50.00, 'UNPAID', '2024-02-16 10:00:00');
