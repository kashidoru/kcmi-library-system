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
  PRIMARY KEY (`id`),
  UNIQUE INDEX `User_email_key` (`email`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Insert sample users
INSERT INTO `User` (`id`, `firstName`, `lastName`, `email`, `role`, `status`, `gradeLevel`, `course`, `department`) VALUES
('user_001', 'John', 'Doe', 'admin@school.edu', 'LIBRARIAN', 'ACTIVE', NULL, NULL, 'Library'),
('user_002', 'Jane', 'Smith', 'librarian@school.edu', 'LIBRARIAN', 'ACTIVE', NULL, NULL, 'Library'),
('user_003', 'Mike', 'Johnson', 'teacher@school.edu', 'TEACHER', 'ACTIVE', NULL, 'Computer Science', 'Engineering'),
('user_004', 'Sarah', 'Wilson', 'student@school.edu', 'STUDENT', 'ACTIVE', 'Grade 10', 'Computer Science', NULL);
