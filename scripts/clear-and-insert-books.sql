-- Clear existing book data and insert properly organized library books
-- This script will first remove existing books and then insert the new organized system

-- Step 1: Clear existing book copies (due to foreign key constraints)
DELETE FROM bookcopy WHERE bookId IN (
  'book-lang-lit-8-001',
  'book-pagpapahalaga-002', 
  'book-cyber-science-003',
  'book-bagong-filipino-004',
  'book-bahaghari-005'
);

-- Step 2: Clear existing books
DELETE FROM book WHERE id IN (
  'book-lang-lit-8-001',
  'book-pagpapahalaga-002', 
  'book-cyber-science-003',
  'book-bagong-filipino-004',
  'book-bahaghari-005'
);

-- Step 3: Insert properly organized library books
-- Using the correct classification system: Fi-college, Fi/senH, Fi/HS, Fi/E

-- 1. Language in Literature 8: Afro-Asian Literature (High School)
INSERT INTO book (id, title, author, isbn, publisher, year, edition, category, ddcClassification, callNumber, shelfLocation, shelfLocationPrefix, pages, `condition`, availabilityStatus, qrCode, totalCopies, availableCopies, isBorrowable) VALUES
('book-lang-lit-8-001', 'Language in Literature 8: Afro-Asian Literature', 'Galvez, Nicolas M. [et.al.]', '978-971-07-3791-8', 'VIBAL Group, Inc.', '2016', 'Revised Edition', 'Literature', '800', 'HS 892 L269 2016', 'Shelf HS-1', 'Fi/HS', 624, 'GOOD', 'AVAILABLE', 'qr-lang-lit-8-001', 2, 2, true);

-- Insert 2 copies for Language in Literature 8
INSERT INTO bookcopy (id, bookId, copyNumber, `condition`, status, location, qr, dateAcquired, lastUpdated) VALUES
('copy-lang-lit-8-001', 'book-lang-lit-8-001', 1, 'GOOD', 'AVAILABLE', 'Shelf HS-1', 'qr-copy-lang-lit-8-001', NOW(), NOW()),
('copy-lang-lit-8-002', 'book-lang-lit-8-001', 2, 'GOOD', 'AVAILABLE', 'Shelf HS-1', 'qr-copy-lang-lit-8-002', NOW(), NOW());

-- 2. Pagpapahalaga sa Aking Kapwa II (High School)
INSERT INTO book (id, title, author, isbn, publisher, year, edition, category, ddcClassification, callNumber, shelfLocation, shelfLocationPrefix, pages, `condition`, availabilityStatus, qrCode, totalCopies, availableCopies, isBorrowable) VALUES
('book-pagpapahalaga-002', 'Pagpapahalaga sa Aking Kapwa II: Batayang Aklat sa Ikalawang Taon', 'Gabuya, Romeo S. [et.al.]', '971-07-1528-3', 'LG&M Corporation', '2000', 'Bagong Edisyon', 'Values Education', '100', 'Fi HS 179.9 P149 2000', 'Shelf HS-2', 'Fi/HS', 250, 'GOOD', 'AVAILABLE', 'qr-pagpapahalaga-002', 1, 1, true);

-- Insert 1 copy for Pagpapahalaga sa Aking Kapwa II
INSERT INTO bookcopy (id, bookId, copyNumber, `condition`, status, location, qr, dateAcquired, lastUpdated) VALUES
('copy-pagpapahalaga-001', 'book-pagpapahalaga-002', 1, 'GOOD', 'AVAILABLE', 'Shelf HS-2', 'qr-copy-pagpapahalaga-001', NOW(), NOW());

-- 3. CYBER SCIENCE.rev 6 (Elementary)
INSERT INTO book (id, title, author, isbn, publisher, year, edition, category, ddcClassification, callNumber, shelfLocation, shelfLocationPrefix, pages, `condition`, availabilityStatus, qrCode, totalCopies, availableCopies, isBorrowable) VALUES
('book-cyber-science-003', 'CYBER SCIENCE.rev 6: Worktext in Science and Technology', 'Adduru, Myrna Quilang', '978-971-23-9230-6', 'REX Book Store, Inc.', '2018', 'Revised Edition', 'Science', '500', 'Fi E 500 Ad29 2018', 'Shelf E-1', 'Fi/E', 395, 'GOOD', 'AVAILABLE', 'qr-cyber-science-003', 3, 3, true);

-- Insert 3 copies for CYBER SCIENCE.rev 6
INSERT INTO bookcopy (id, bookId, copyNumber, `condition`, status, location, qr, dateAcquired, lastUpdated) VALUES
('copy-cyber-science-001', 'book-cyber-science-003', 1, 'GOOD', 'AVAILABLE', 'Shelf E-1', 'qr-copy-cyber-science-001', NOW(), NOW()),
('copy-cyber-science-002', 'book-cyber-science-003', 2, 'GOOD', 'AVAILABLE', 'Shelf E-1', 'qr-copy-cyber-science-002', NOW(), NOW()),
('copy-cyber-science-003', 'book-cyber-science-003', 3, 'GOOD', 'AVAILABLE', 'Shelf E-1', 'qr-copy-cyber-science-003', NOW(), NOW());

-- 4. Bagong Filipino tungo sa globalisasyon K (Elementary - Kindergarten)
INSERT INTO book (id, title, author, isbn, publisher, year, edition, category, ddcClassification, callNumber, shelfLocation, shelfLocationPrefix, pages, `condition`, availabilityStatus, qrCode, totalCopies, availableCopies, isBorrowable) VALUES
('book-bagong-filipino-004', 'Bagong Filipino tungo sa globalisasyon K: Aklat sa wika at pagbasa', 'Trino, Rosemarie L. [et.al.]', 'N/A-004', 'Vibal Publishing', '2016', 'First Edition', 'Language', '400', 'Fi K 499.2110 T737 2016', 'Shelf E-K', 'Fi/E', 186, 'GOOD', 'AVAILABLE', 'qr-bagong-filipino-004', 2, 2, true);

-- Insert 2 copies for Bagong Filipino tungo sa globalisasyon K
INSERT INTO bookcopy (id, bookId, copyNumber, `condition`, status, location, qr, dateAcquired, lastUpdated) VALUES
('copy-bagong-filipino-001', 'book-bagong-filipino-004', 1, 'GOOD', 'AVAILABLE', 'Shelf E-K', 'qr-copy-bagong-filipino-001', NOW(), NOW()),
('copy-bagong-filipino-002', 'book-bagong-filipino-004', 2, 'GOOD', 'AVAILABLE', 'Shelf E-K', 'qr-copy-bagong-filipino-002', NOW(), NOW());

-- 5. Bahaghari 4 (Pagbasa) (Elementary - Grade 4)
INSERT INTO book (id, title, author, isbn, publisher, year, edition, category, ddcClassification, callNumber, shelfLocation, shelfLocationPrefix, pages, `condition`, availabilityStatus, qrCode, totalCopies, availableCopies, isBorrowable) VALUES
('book-bahaghari-005', 'Bahaghari 4 (Pagbasa): Batayang aklat sa Filipino 4', 'Milambiling, Ruben M. [et.al.]', 'N/A-005', 'Students'' Power Publishing', '2013', 'First Edition', 'Language', '400', 'Fi E 499.2110 M590 2013', 'Shelf E-4', 'Fi/E', 298, 'GOOD', 'AVAILABLE', 'qr-bahaghari-005', 1, 1, true);

-- Insert 1 copy for Bahaghari 4 (Pagbasa)
INSERT INTO bookcopy (id, bookId, copyNumber, `condition`, status, location, qr, dateAcquired, lastUpdated) VALUES
('copy-bahaghari-001', 'book-bahaghari-005', 1, 'GOOD', 'AVAILABLE', 'Shelf E-4', 'qr-copy-bahaghari-001', NOW(), NOW());

-- 6. Additional Book: Mathematics for Senior High School (Senior High)
INSERT INTO book (id, title, author, isbn, publisher, year, edition, category, ddcClassification, callNumber, shelfLocation, shelfLocationPrefix, pages, `condition`, availabilityStatus, qrCode, totalCopies, availableCopies, isBorrowable) VALUES
('book-math-senior-006', 'General Mathematics for Senior High School', 'Santos, Maria L. [et.al.]', '978-971-07-4000-1', 'Phoenix Publishing House', '2020', 'First Edition', 'Mathematics', '510', 'Fi/senH 510 S237 2020', 'Shelf senH-1', 'Fi/senH', 450, 'GOOD', 'AVAILABLE', 'qr-math-senior-006', 2, 2, true);

-- Insert 2 copies for Mathematics Senior High
INSERT INTO bookcopy (id, bookId, copyNumber, `condition`, status, location, qr, dateAcquired, lastUpdated) VALUES
('copy-math-senior-001', 'book-math-senior-006', 1, 'GOOD', 'AVAILABLE', 'Shelf senH-1', 'qr-copy-math-senior-001', NOW(), NOW()),
('copy-math-senior-002', 'book-math-senior-006', 2, 'GOOD', 'AVAILABLE', 'Shelf senH-1', 'qr-copy-math-senior-002', NOW(), NOW());

-- 7. Additional Book: College English (College Level)
INSERT INTO book (id, title, author, isbn, publisher, year, edition, category, ddcClassification, callNumber, shelfLocation, shelfLocationPrefix, pages, `condition`, availabilityStatus, qrCode, totalCopies, availableCopies, isBorrowable) VALUES
('book-college-english-007', 'College English: Communication Skills', 'Cruz, Juan P. [et.al.]', '978-971-07-4500-5', 'C & E Publishing', '2019', 'Second Edition', 'Language', '400', 'Fi-college 400 C957 2019', 'Shelf College-1', 'Fi-college', 380, 'GOOD', 'AVAILABLE', 'qr-college-english-007', 3, 3, true);

-- Insert 3 copies for College English
INSERT INTO bookcopy (id, bookId, copyNumber, `condition`, status, location, qr, dateAcquired, lastUpdated) VALUES
('copy-college-english-001', 'book-college-english-007', 1, 'GOOD', 'AVAILABLE', 'Shelf College-1', 'qr-copy-college-english-001', NOW(), NOW()),
('copy-college-english-002', 'book-college-english-007', 2, 'GOOD', 'AVAILABLE', 'Shelf College-1', 'qr-copy-college-english-002', NOW(), NOW()),
('copy-college-english-003', 'book-college-english-007', 3, 'GOOD', 'AVAILABLE', 'Shelf College-1', 'qr-copy-college-english-003', NOW(), NOW());

-- Summary of inserted books with proper shelf classification:
-- 1. Language in Literature 8: Afro-Asian Literature - 2 copies (Fi/HS - High School)
-- 2. Pagpapahalaga sa Aking Kapwa II - 1 copy (Fi/HS - High School)  
-- 3. CYBER SCIENCE.rev 6 - 3 copies (Fi/E - Elementary)
-- 4. Bagong Filipino tungo sa globalisasyon K - 2 copies (Fi/E - Elementary - Kindergarten)
-- 5. Bahaghari 4 (Pagbasa) - 1 copy (Fi/E - Elementary - Grade 4)
-- 6. General Mathematics for Senior High School - 2 copies (Fi/senH - Senior High)
-- 7. College English: Communication Skills - 3 copies (Fi-college - College Level)
-- Total: 7 books, 14 copies
-- Shelf Organization: HS-1, HS-2, E-1, E-K, E-4, senH-1, College-1
-- Classification System: Fi/HS (High School), Fi/senH (Senior High), Fi/E (Elementary), Fi-college (College)
