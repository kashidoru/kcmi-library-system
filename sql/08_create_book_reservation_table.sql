-- Create BookReservation table
CREATE TABLE `BookReservation` (
  `id` VARCHAR(191) NOT NULL,
  `bookId` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `reservationDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expiryDate` DATETIME(3) NOT NULL,
  `status` ENUM('ACTIVE', 'READY', 'EXPIRED', 'FULFILLED', 'CANCELLED') NOT NULL,
  `priority` INT NOT NULL,
  `notificationsSent` INT NOT NULL DEFAULT 0,
  `notes` VARCHAR(191) NULL,
  PRIMARY KEY (`id`),
  INDEX `BookReservation_bookId_fkey` (`bookId`),
  INDEX `BookReservation_userId_fkey` (`userId`),
  CONSTRAINT `BookReservation_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `BookReservation_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Insert sample book reservations
INSERT INTO `BookReservation` (`id`, `bookId`, `userId`, `reservationDate`, `expiryDate`, `status`, `priority`) VALUES
('res_001', 'book_003', 'user_004', '2024-01-25 09:00:00', '2024-02-01 09:00:00', 'ACTIVE', 1);
