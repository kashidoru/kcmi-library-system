-- Migration: Add shelf location prefix, course program, and borrowable fields to book table
-- Run this when the database server is accessible

-- Add the new columns to the book table
ALTER TABLE `book` 
ADD COLUMN `shelfLocationPrefix` VARCHAR(50) NOT NULL DEFAULT 'Fi' COMMENT 'Shelf location prefix (Fi, Fi/HS, Fi/E, Fi/K, Fi/senH)',
ADD COLUMN `courseProgram` VARCHAR(50) NULL COMMENT 'Course program (BEED, BSED, etc.)',
ADD COLUMN `isBorrowable` BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Whether book can be borrowed (false for reference/periodicals)';

-- Update existing books to set appropriate shelf location prefixes based on their current shelf locations
-- This is a mapping from existing shelf locations to the new prefix system
UPDATE `book` SET `shelfLocationPrefix` = 'Fi' WHERE `shelfLocation` LIKE 'CS-%' OR `shelfLocation` LIKE 'A1-%' OR `shelfLocation` LIKE 'SHELF-%';
UPDATE `book` SET `shelfLocationPrefix` = 'Fi/HS' WHERE `shelfLocation` LIKE 'HS-%' OR `shelfLocation` LIKE 'HIGH-%';
UPDATE `book` SET `shelfLocationPrefix` = 'Fi/E' WHERE `shelfLocation` LIKE 'ELEM-%' OR `shelfLocation` LIKE 'E-%';
UPDATE `book` SET `shelfLocationPrefix` = 'Fi/K' WHERE `shelfLocation` LIKE 'K-%' OR `shelfLocation` LIKE 'KINDER-%';
UPDATE `book` SET `shelfLocationPrefix` = 'Fi/senH' WHERE `shelfLocation` LIKE 'SENH-%' OR `shelfLocation` LIKE 'SENIOR-%';

-- Set course programs based on categories (you can adjust these mappings as needed)
UPDATE `book` SET `courseProgram` = 'BEED' WHERE `category` LIKE '%Elementary%' OR `category` LIKE '%Education%';
UPDATE `book` SET `courseProgram` = 'BSED' WHERE `category` LIKE '%Secondary%' OR `category` LIKE '%High School%';

-- Set borrowable status (most books should be borrowable, but you can adjust this)
UPDATE `book` SET `isBorrowable` = FALSE WHERE `category` LIKE '%Reference%' OR `category` LIKE '%Periodical%';

-- Verify the changes
SELECT 
    COUNT(*) as total_books,
    COUNT(CASE WHEN shelfLocationPrefix = 'Fi' THEN 1 END) as college_books,
    COUNT(CASE WHEN shelfLocationPrefix = 'Fi/HS' THEN 1 END) as high_school_books,
    COUNT(CASE WHEN shelfLocationPrefix = 'Fi/E' THEN 1 END) as elementary_books,
    COUNT(CASE WHEN shelfLocationPrefix = 'Fi/K' THEN 1 END) as kindergarten_books,
    COUNT(CASE WHEN shelfLocationPrefix = 'Fi/senH' THEN 1 END) as senior_high_books,
    COUNT(CASE WHEN isBorrowable = TRUE THEN 1 END) as borrowable_books,
    COUNT(CASE WHEN isBorrowable = FALSE THEN 1 END) as reference_books
FROM `book` 
WHERE `isArchived` = FALSE;
