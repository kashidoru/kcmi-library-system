-- Create lost and damaged books reports table
CREATE TABLE IF NOT EXISTS lost_damaged_report (
  id VARCHAR(255) PRIMARY KEY,
  reportType ENUM('LOST', 'DAMAGED') NOT NULL,
  bookId VARCHAR(255) NOT NULL,
  bookCopyId VARCHAR(255) NOT NULL,
  userId VARCHAR(255) NOT NULL,
  transactionId VARCHAR(255) NOT NULL,
  reportDate DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  reportedBy ENUM('BORROWER', 'LIBRARIAN') NOT NULL,
  description TEXT NOT NULL,
  replacementCost DECIMAL(10,2) DEFAULT 0.00,
  fineAmount DECIMAL(10,2) DEFAULT 0.00,
  status ENUM('PENDING', 'RESOLVED', 'CANCELLED') DEFAULT 'PENDING',
  resolutionDate DATETIME(3) NULL,
  resolutionType ENUM('REPLACEMENT', 'FINE_PAID', 'WAIVED', 'PARTIAL_PAYMENT') NULL,
  resolutionNotes TEXT NULL,
  librarianId VARCHAR(255) NULL,
  createdAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  
  FOREIGN KEY (bookId) REFERENCES book(id) ON DELETE CASCADE,
  FOREIGN KEY (bookCopyId) REFERENCES bookcopy(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE,
  FOREIGN KEY (transactionId) REFERENCES borrowtransaction(id) ON DELETE CASCADE,
  FOREIGN KEY (librarianId) REFERENCES user(id) ON DELETE SET NULL,
  
  INDEX idx_lost_damaged_book (bookId),
  INDEX idx_lost_damaged_user (userId),
  INDEX idx_lost_damaged_status (status),
  INDEX idx_lost_damaged_date (reportDate)
);
