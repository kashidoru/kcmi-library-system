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
