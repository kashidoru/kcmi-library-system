-- Add new fields for enhanced shelf location system
-- Based on Kings College of Marbel library catalog structure

ALTER TABLE book 
ADD COLUMN shelfLocationPrefix VARCHAR(20) DEFAULT 'Fi' COMMENT 'Shelf location prefix: Fi, Fi/HS, Fi/E, Fi/K, Fi/senH',
ADD COLUMN courseProgram VARCHAR(50) NULL COMMENT 'Course program: BEED, BSED, etc.',
ADD COLUMN isBorrowable BOOLEAN DEFAULT TRUE COMMENT 'Whether book can be borrowed (false for reference/periodicals)';

-- Add indexes for better performance
CREATE INDEX idx_book_shelf_location_prefix ON book(shelfLocationPrefix);
CREATE INDEX idx_book_course_program ON book(courseProgram);
CREATE INDEX idx_book_is_borrowable ON book(isBorrowable);

-- Update existing books to have proper shelf location prefix
-- This assumes existing books are in the main collection (Fi)
UPDATE book SET shelfLocationPrefix = 'Fi' WHERE shelfLocationPrefix IS NULL;

-- Update existing books to be borrowable by default
UPDATE book SET isBorrowable = TRUE WHERE isBorrowable IS NULL;
