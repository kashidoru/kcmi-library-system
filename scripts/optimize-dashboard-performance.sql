-- Dashboard Performance Optimization Script
-- This script adds database indexes to improve query performance

-- Add indexes for book reservations
CREATE INDEX IF NOT EXISTS idx_book_reservation_priority ON bookreservation(priority);
CREATE INDEX IF NOT EXISTS idx_book_reservation_book_status ON bookreservation(bookId, status);
CREATE INDEX IF NOT EXISTS idx_book_reservation_user_status ON bookreservation(userId, status);

-- Add indexes for users
CREATE INDEX IF NOT EXISTS idx_user_role ON user(role);
CREATE INDEX IF NOT EXISTS idx_user_status ON user(status);
CREATE INDEX IF NOT EXISTS idx_user_academic_level ON user(academicLevelType);
CREATE INDEX IF NOT EXISTS idx_user_name ON user(firstName, lastName);
CREATE INDEX IF NOT EXISTS idx_user_email ON user(email);
CREATE INDEX IF NOT EXISTS idx_user_role_status ON user(role, status);
CREATE INDEX IF NOT EXISTS idx_user_academic_status ON user(academicLevelType, status);

-- Add indexes for borrow transactions
CREATE INDEX IF NOT EXISTS idx_borrow_transaction_due_date ON borrowtransaction(dueDate);
CREATE INDEX IF NOT EXISTS idx_borrow_transaction_status_due ON borrowtransaction(status, dueDate);
CREATE INDEX IF NOT EXISTS idx_borrow_transaction_user_status ON borrowtransaction(userId, status);

-- Add composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_book_reservation_composite ON bookreservation(bookId, status, reservationDate);
CREATE INDEX IF NOT EXISTS idx_user_search_composite ON user(firstName, lastName, email, role, status);

-- Analyze tables to update statistics
ANALYZE TABLE bookreservation;
ANALYZE TABLE user;
ANALYZE TABLE borrowtransaction;
ANALYZE TABLE book;
ANALYZE TABLE bookcopy;

-- Show current indexes for verification
SHOW INDEX FROM bookreservation;
SHOW INDEX FROM user;
SHOW INDEX FROM borrowtransaction;
