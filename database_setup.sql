-- School Library Management System Database Setup
-- Run these queries in phpMyAdmin or MySQL command line

-- Create the database if it doesn't exist
CREATE DATABASE IF NOT EXISTS school_library_db;
USE school_library_db;

-- Drop tables if they exist (for clean setup)
DROP TABLE IF EXISTS `ConditionChange`;
DROP TABLE IF EXISTS `BorrowTransaction`;
DROP TABLE IF EXISTS `Fine`;
DROP TABLE IF EXISTS `BookReservation`;
DROP TABLE IF EXISTS `BookRequest`;
DROP TABLE IF EXISTS `BookCopy`;
DROP TABLE IF EXISTS `Book`;
DROP TABLE IF EXISTS `User`;

-- Create User table
CREATE TABLE `User` (
  `id` VARCHAR(191) NOT NULL,
  `firstName` VARCHAR(191) NOT NULL,
  `middleInitial` VARCHAR(191) NULL,
  `lastName` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `role` ENUM('STUDENT', 'TEACHER', 'LIBRARIAN') NOT NULL,
  `status` ENUM('ACTIVE', 'INACTIVE', 'PENDING') NOT NULL,
  `dateCreated` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `lastLogin` DATETIME(3) NULL,
  `gradeLevel` VARCHAR(191) NULL,
  `course` VARCHAR(191) NULL,
  `department` VARCHAR(191) NULL,
  `librarianRole` VARCHAR(191) NULL,
  `studentPhoto` VARCHAR(191) NULL,
  `idPhoto` VARCHAR(191) NULL,
  `deactivationReason` VARCHAR(191) NULL,
  `deactivationDate` DATETIME(3) NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create Book table
CREATE TABLE `Book` (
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
  `pages` INT NOT NULL,
  `condition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
  `availabilityStatus` ENUM('AVAILABLE', 'BORROWED', 'RESERVED', 'LOST', 'DAMAGED') NOT NULL,
  `qrCode` VARCHAR(191) NOT NULL,
  `dateAdded` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `totalCopies` INT NOT NULL,
  `availableCopies` INT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `Book_isbn_key` (`isbn`),
  UNIQUE INDEX `Book_qrCode_key` (`qrCode`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create BookCopy table
CREATE TABLE `BookCopy` (
  `id` VARCHAR(191) NOT NULL,
  `bookId` VARCHAR(191) NOT NULL,
  `copyNumber` INT NOT NULL,
  `condition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
  `status` ENUM('AVAILABLE', 'BORROWED', 'RESERVED', 'LOST', 'DAMAGED') NOT NULL,
  `location` VARCHAR(191) NOT NULL,
  `dateAcquired` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `lastUpdated` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `BookCopy_bookId_fkey` (`bookId`),
  CONSTRAINT `BookCopy_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create ConditionChange table
CREATE TABLE `ConditionChange` (
  `id` VARCHAR(191) NOT NULL,
  `bookCopyId` VARCHAR(191) NOT NULL,
  `date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `previousCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
  `newCondition` ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
  `reason` VARCHAR(191) NOT NULL,
  `librarianId` VARCHAR(191) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `ConditionChange_bookCopyId_fkey` (`bookCopyId`),
  CONSTRAINT `ConditionChange_bookCopyId_fkey` FOREIGN KEY (`bookCopyId`) REFERENCES `BookCopy` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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

-- Create BookRequest table
CREATE TABLE `BookRequest` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `bookTitle` VARCHAR(191) NOT NULL,
  `author` VARCHAR(191) NOT NULL,
  `isbn` VARCHAR(191) NULL,
  `publisher` VARCHAR(191) NOT NULL,
  `edition` VARCHAR(191) NULL,
  `estimatedPrice` DOUBLE PRECISION NOT NULL,
  `justification` VARCHAR(191) NOT NULL,
  `priority` ENUM('HIGH', 'MEDIUM', 'LOW') NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL,
  `dateRequested` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `dateReviewed` DATETIME(3) NULL,
  `reviewedBy` VARCHAR(191) NULL,
  `adminStatus` VARCHAR(191) NULL,
  `notes` VARCHAR(191) NULL,
  PRIMARY KEY (`id`),
  INDEX `BookRequest_userId_fkey` (`userId`),
  CONSTRAINT `BookRequest_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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

-- Insert sample data for testing

-- Insert sample users
INSERT INTO `User` (`id`, `firstName`, `lastName`, `email`, `role`, `status`, `gradeLevel`, `course`, `department`) VALUES
('user_001', 'John', 'Doe', 'admin@school.edu', 'LIBRARIAN', 'ACTIVE', NULL, NULL, 'Library'),
('user_002', 'Jane', 'Smith', 'librarian@school.edu', 'LIBRARIAN', 'ACTIVE', NULL, NULL, 'Library'),
('user_003', 'Mike', 'Johnson', 'teacher@school.edu', 'TEACHER', 'ACTIVE', NULL, 'Computer Science', 'Engineering'),
('user_004', 'Sarah', 'Wilson', 'student@school.edu', 'STUDENT', 'ACTIVE', 'Grade 10', 'Computer Science', NULL);

-- Insert sample books
INSERT INTO `Book` (`id`, `isbn`, `title`, `author`, `publisher`, `year`, `edition`, `category`, `ddcClassification`, `callNumber`, `shelfLocation`, `pages`, `condition`, `availabilityStatus`, `qrCode`, `totalCopies`, `availableCopies`) VALUES
('book_001', '978-0-7475-3269-9', 'Harry Potter and the Philosopher\'s Stone', 'J.K. Rowling', 'Bloomsbury', '1997', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-01', 223, 'GOOD', 'AVAILABLE', 'QR001', 5, 3),
('book_002', '978-0-7475-3849-3', 'Harry Potter and the Chamber of Secrets', 'J.K. Rowling', 'Bloomsbury', '1998', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-02', 251, 'EXCELLENT', 'AVAILABLE', 'QR002', 3, 2),
('book_003', '978-0-7475-4215-5', 'Harry Potter and the Prisoner of Azkaban', 'J.K. Rowling', 'Bloomsbury', '1999', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-03', 317, 'GOOD', 'AVAILABLE', 'QR003', 4, 1),
('book_004', '978-0-7475-4624-5', 'Harry Potter and the Goblet of Fire', 'J.K. Rowling', 'Bloomsbury', '2000', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-04', 636, 'FAIR', 'AVAILABLE', 'QR004', 2, 1),
('book_005', '978-0-7475-5100-3', 'Harry Potter and the Order of the Phoenix', 'J.K. Rowling', 'Bloomsbury', '2003', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-05', 766, 'GOOD', 'AVAILABLE', 'QR005', 3, 2);

-- Insert sample book copies
INSERT INTO `BookCopy` (`id`, `bookId`, `copyNumber`, `condition`, `status`, `location`) VALUES
('copy_001', 'book_001', 1, 'GOOD', 'AVAILABLE', 'A1-01-01'),
('copy_002', 'book_001', 2, 'EXCELLENT', 'AVAILABLE', 'A1-01-02'),
('copy_003', 'book_001', 3, 'FAIR', 'AVAILABLE', 'A1-01-03'),
('copy_004', 'book_002', 1, 'EXCELLENT', 'AVAILABLE', 'A1-02-01'),
('copy_005', 'book_002', 2, 'GOOD', 'AVAILABLE', 'A1-02-02'),
('copy_006', 'book_003', 1, 'GOOD', 'AVAILABLE', 'A1-03-01'),
('copy_007', 'book_004', 1, 'FAIR', 'AVAILABLE', 'A1-04-01'),
('copy_008', 'book_005', 1, 'GOOD', 'AVAILABLE', 'A1-05-01'),
('copy_009', 'book_005', 2, 'EXCELLENT', 'AVAILABLE', 'A1-05-02');

-- Insert sample borrow transactions
INSERT INTO `BorrowTransaction` (`id`, `userId`, `bookId`, `bookCopyId`, `borrowDate`, `dueDate`, `initialCondition`) VALUES
('trans_001', 'user_004', 'book_001', 'copy_001', '2024-01-15 10:00:00', '2024-02-15 10:00:00', 'GOOD'),
('trans_002', 'user_003', 'book_002', 'copy_004', '2024-01-20 14:30:00', '2024-02-20 14:30:00', 'EXCELLENT');

-- Insert sample fines
INSERT INTO `Fine` (`id`, `transactionId`, `userId`, `amount`, `status`, `dateIssued`) VALUES
('fine_001', 'trans_001', 'user_004', 50.00, 'UNPAID', '2024-02-16 10:00:00');

-- Insert sample book requests
INSERT INTO `BookRequest` (`id`, `userId`, `bookTitle`, `author`, `publisher`, `estimatedPrice`, `justification`, `priority`, `status`) VALUES
('req_001', 'user_003', 'Advanced Computer Science', 'Dr. Smith', 'Tech Books Inc', 1500.00, 'Required for new curriculum', 'HIGH', 'PENDING');

-- Insert sample book reservations
INSERT INTO `BookReservation` (`id`, `bookId`, `userId`, `reservationDate`, `expiryDate`, `status`, `priority`) VALUES
('res_001', 'book_003', 'user_004', '2024-01-25 09:00:00', '2024-02-01 09:00:00', 'ACTIVE', 1);

-- Update book available copies based on transactions
UPDATE `Book` SET `availableCopies` = `totalCopies` - (
  SELECT COUNT(*) FROM `BorrowTransaction` 
  WHERE `Book`.`id` = `BorrowTransaction`.`bookId` 
  AND `returnDate` IS NULL
);

-- Create indexes for better performance
CREATE INDEX `idx_user_email` ON `User` (`email`);
CREATE INDEX `idx_user_role` ON `User` (`role`);
CREATE INDEX `idx_user_status` ON `User` (`status`);
CREATE INDEX `idx_book_isbn` ON `Book` (`isbn`);
CREATE INDEX `idx_book_title` ON `Book` (`title`);
CREATE INDEX `idx_book_author` ON `Book` (`author`);
CREATE INDEX `idx_book_category` ON `Book` (`category`);
CREATE INDEX `idx_borrow_transaction_user` ON `BorrowTransaction` (`userId`);
CREATE INDEX `idx_borrow_transaction_book` ON `BorrowTransaction` (`bookId`);
CREATE INDEX `idx_borrow_transaction_due_date` ON `BorrowTransaction` (`dueDate`);
CREATE INDEX `idx_fine_user` ON `Fine` (`userId`);
CREATE INDEX `idx_fine_status` ON `Fine` (`status`);
CREATE INDEX `idx_book_request_user` ON `BookRequest` (`userId`);
CREATE INDEX `idx_book_request_status` ON `BookRequest` (`status`);
CREATE INDEX `idx_book_reservation_book` ON `BookReservation` (`bookId`);
CREATE INDEX `idx_book_reservation_user` ON `BookReservation` (`userId`);
CREATE INDEX `idx_book_reservation_status` ON `BookReservation` (`status`);

-- Show all tables
SHOW TABLES;

-- Show table structures
DESCRIBE `User`;
DESCRIBE `Book`;
DESCRIBE `BookCopy`;
DESCRIBE `ConditionChange`;
DESCRIBE `BorrowTransaction`;
DESCRIBE `Fine`;
DESCRIBE `BookRequest`;
DESCRIBE `BookReservation`;
