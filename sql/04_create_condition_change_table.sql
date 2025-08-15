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
