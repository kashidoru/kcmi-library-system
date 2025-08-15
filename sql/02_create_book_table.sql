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

-- Insert sample books
INSERT INTO `Book` (`id`, `isbn`, `title`, `author`, `publisher`, `year`, `edition`, `category`, `ddcClassification`, `callNumber`, `shelfLocation`, `pages`, `condition`, `availabilityStatus`, `qrCode`, `totalCopies`, `availableCopies`) VALUES
('book_001', '978-0-7475-3269-9', 'Harry Potter and the Philosopher\'s Stone', 'J.K. Rowling', 'Bloomsbury', '1997', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-01', 223, 'GOOD', 'AVAILABLE', 'QR001', 5, 3),
('book_002', '978-0-7475-3849-3', 'Harry Potter and the Chamber of Secrets', 'J.K. Rowling', 'Bloomsbury', '1998', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-02', 251, 'EXCELLENT', 'AVAILABLE', 'QR002', 3, 2),
('book_003', '978-0-7475-4215-5', 'Harry Potter and the Prisoner of Azkaban', 'J.K. Rowling', 'Bloomsbury', '1999', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-03', 317, 'GOOD', 'AVAILABLE', 'QR003', 4, 1),
('book_004', '978-0-7475-4624-5', 'Harry Potter and the Goblet of Fire', 'J.K. Rowling', 'Bloomsbury', '2000', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-04', 636, 'FAIR', 'AVAILABLE', 'QR004', 2, 1),
('book_005', '978-0-7475-5100-3', 'Harry Potter and the Order of the Phoenix', 'J.K. Rowling', 'Bloomsbury', '2003', '1st', 'Fiction', '823.914', 'FIC ROW', 'A1-05', 766, 'GOOD', 'AVAILABLE', 'QR005', 3, 2);
