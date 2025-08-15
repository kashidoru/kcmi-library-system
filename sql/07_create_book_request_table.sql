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

-- Insert sample book requests
INSERT INTO `BookRequest` (`id`, `userId`, `bookTitle`, `author`, `publisher`, `estimatedPrice`, `justification`, `priority`, `status`) VALUES
('req_001', 'user_003', 'Advanced Computer Science', 'Dr. Smith', 'Tech Books Inc', 1500.00, 'Required for new curriculum', 'HIGH', 'PENDING');
