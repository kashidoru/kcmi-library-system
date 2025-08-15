# Book Borrowing and Returning Transaction System Implementation

## Overview

This document outlines the complete implementation of the book borrowing and returning transaction system for the library management system, based on the requirements analysis (REQ023-REQ032).

## Database Schema Updates

### 1. New Return Transaction Table

```sql
CREATE TABLE return_transaction (
  id VARCHAR(36) PRIMARY KEY,
  borrowTransactionId VARCHAR(36) NOT NULL,
  userId VARCHAR(36) NOT NULL,
  bookId VARCHAR(36) NOT NULL,
  bookCopyId VARCHAR(36) NOT NULL,
  returnDate DATETIME DEFAULT CURRENT_TIMESTAMP,
  returnCondition ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL,
  librarianId VARCHAR(36) NOT NULL,
  notes TEXT,
  fineAmount DECIMAL(10,2) DEFAULT 0.00,
  fineStatus ENUM('NONE', 'PENDING', 'PAID', 'WAIVED') DEFAULT 'NONE',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (borrowTransactionId) REFERENCES borrowtransaction(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE,
  FOREIGN KEY (bookId) REFERENCES book(id) ON DELETE CASCADE,
  FOREIGN KEY (bookCopyId) REFERENCES bookcopy(id) ON DELETE CASCADE,
  FOREIGN KEY (librarianId) REFERENCES user(id) ON DELETE CASCADE,

  INDEX idx_return_transaction_user (userId),
  INDEX idx_return_transaction_book (bookId),
  INDEX idx_return_transaction_bookcopy (bookCopyId),
  INDEX idx_return_transaction_date (returnDate)
);
```

### 2. Update Borrow Transaction Table

```sql
-- Add status field to track transaction state
ALTER TABLE borrowtransaction
ADD COLUMN status ENUM('ACTIVE', 'RETURNED', 'OVERDUE', 'LOST') DEFAULT 'ACTIVE' AFTER returnCondition;

-- Add librarianId field to track who processed the transaction
ALTER TABLE borrowtransaction
ADD COLUMN librarianId VARCHAR(36) AFTER returnCondition,
ADD FOREIGN KEY (librarianId) REFERENCES user(id) ON DELETE SET NULL;

-- Add index for status field
ALTER TABLE borrowtransaction
ADD INDEX idx_borrow_transaction_status (status);
```

### 3. Fine Calculation Function

```sql
DELIMITER //
CREATE FUNCTION calculate_fine(due_date DATE, return_date DATE)
RETURNS DECIMAL(10,2)
READS SQL DATA
DETERMINISTIC
BEGIN
  DECLARE days_overdue INT;
  DECLARE fine_amount DECIMAL(10,2);

  SET days_overdue = DATEDIFF(return_date, due_date);

  IF days_overdue <= 0 THEN
    RETURN 0.00;
  ELSE
    SET fine_amount = days_overdue * 5.00; -- ₱5 per day
    RETURN LEAST(fine_amount, 500.00); -- Cap at ₱500
  END IF;
END//
DELIMITER ;
```

### 4. Database Views for Easy Querying

#### Active Borrows View

```sql
CREATE VIEW active_borrows AS
SELECT
  bt.id,
  bt.userId,
  bt.bookId,
  bt.bookCopyId,
  bt.borrowDate,
  bt.dueDate,
  bt.initialCondition,
  bt.status,
  u.firstName,
  u.middleInitial,
  u.lastName,
  u.email,
  u.role,
  b.title as bookTitle,
  b.author,
  b.isbn,
  bc.copyNumber,
  bc.condition as copyCondition,
  DATEDIFF(CURRENT_DATE, bt.dueDate) as daysOverdue,
  CASE
    WHEN CURRENT_DATE > bt.dueDate THEN 'OVERDUE'
    WHEN CURRENT_DATE = bt.dueDate THEN 'DUE_TODAY'
    ELSE 'ACTIVE'
  END as overdueStatus,
  CASE
    WHEN CURRENT_DATE > bt.dueDate THEN calculate_fine(bt.dueDate, CURRENT_DATE)
    ELSE 0.00
  END as fineAmount
FROM borrowtransaction bt
JOIN user u ON bt.userId = u.id
JOIN book b ON bt.bookId = b.id
JOIN bookcopy bc ON bt.bookCopyId = bc.id
WHERE bt.status = 'ACTIVE' AND bt.returnDate IS NULL;
```

#### Return History View

```sql
CREATE VIEW return_history AS
SELECT
  rt.id,
  rt.borrowTransactionId,
  rt.userId,
  rt.bookId,
  rt.bookCopyId,
  rt.returnDate,
  rt.returnCondition,
  rt.fineAmount,
  rt.fineStatus,
  u.firstName,
  u.middleInitial,
  u.lastName,
  u.email,
  u.role,
  b.title as bookTitle,
  b.author,
  b.isbn,
  bc.copyNumber,
  bt.borrowDate,
  bt.dueDate,
  bt.initialCondition,
  DATEDIFF(rt.returnDate, bt.dueDate) as daysOverdue
FROM return_transaction rt
JOIN borrowtransaction bt ON rt.borrowTransactionId = bt.id
JOIN user u ON rt.userId = u.id
JOIN book b ON rt.bookId = b.id
JOIN bookcopy bc ON rt.bookCopyId = bc.id
ORDER BY rt.returnDate DESC;
```

## Business Rules Implementation

### Borrowing Limits by User Role

- **Students**: 3 books maximum, 3 days borrowing period
- **Teachers**: 10 books maximum, 14 days borrowing period
- **Librarians**: 20 books maximum, 90 days borrowing period (end of semester)

### Fine Calculation

- **Rate**: ₱5.00 per day overdue
- **Maximum**: ₱500.00 cap
- **Status**: NONE, PENDING, PAID, WAIVED

### Validation Rules

1. User must be ACTIVE status
2. No overdue books allowed
3. No unpaid fines allowed
4. Book copy must be AVAILABLE
5. Respect borrowing limits by role

## API Endpoints

### 1. Borrow Transactions

- **GET** `/api/borrow-transactions` - Fetch all borrow transactions
- **POST** `/api/borrow-transactions` - Create new borrow transaction

### 2. Return Transactions

- **GET** `/api/return-transactions` - Fetch all return transactions
- **POST** `/api/return-transactions` - Create new return transaction
- **PUT** `/api/return-transactions/[id]/fine-status` - Update fine status

## Component Updates

### Borrow Books Module (`components/modules/borrow-books.tsx`)

- ✅ QR code scanning for books and users
- ✅ Real-time validation of borrower eligibility
- ✅ Condition assessment before borrowing
- ✅ Due date calculation based on user role
- ✅ Integration with real database
- ✅ Proper error handling and user feedback

### Return Books Module (`components/modules/return-books.tsx`)

- ✅ QR code scanning for book returns
- ✅ Real-time overdue calculation and fine assessment
- ✅ Condition assessment upon return
- ✅ Integration with return transaction API
- ✅ Summary statistics dashboard
- ✅ Fine management integration

## Hooks and Data Management

### 1. `useBorrowTransactions` Hook

- Fetch all borrow transactions
- Create new borrow transactions
- Return books (update status)
- Real-time data refresh

### 2. `useReturnTransactions` Hook

- Fetch all return transactions
- Create new return transactions
- Update fine status
- Real-time data refresh

## QR Code Integration

### Book Copy QR Format

```json
{
  "type": "LIBRARY_BOOK_COPY",
  "bookCopyId": "copy-uuid",
  "bookId": "book-uuid",
  "copyNumber": 1
}
```

### User QR Format

```json
{
  "type": "LIBRARY_USER",
  "userId": "user-uuid",
  "role": "STUDENT|TEACHER|LIBRARIAN"
}
```

## Transaction Flow

### Borrowing Process

1. **Scan/Search Book**: Librarian scans book QR or searches manually
2. **Scan/Search User**: Librarian scans user QR or searches manually
3. **Validation**: System checks user eligibility (status, limits, fines, overdue)
4. **Condition Assessment**: Record book condition before borrowing
5. **Transaction Creation**: Create borrow transaction with calculated due date
6. **Status Update**: Update book copy status to BORROWED
7. **Confirmation**: Show transaction details and confirmation

### Returning Process

1. **Scan/Search Book**: Librarian scans book QR or searches manually
2. **Validation**: Confirm book is currently borrowed
3. **Condition Assessment**: Record book condition upon return
4. **Fine Calculation**: Calculate overdue fines if applicable
5. **Transaction Creation**: Create return transaction
6. **Status Updates**: Update borrow transaction and book copy status
7. **Confirmation**: Show return details and confirmation

## Error Handling

### Common Error Scenarios

1. **User not found or inactive**
2. **Book copy not available**
3. **User has overdue books**
4. **User has reached borrowing limit**
5. **Book already returned**
6. **Invalid condition assessment**

### User Feedback

- Toast notifications for success/error
- Warning dialogs for validation issues
- Loading states during processing
- Clear error messages with actionable guidance

## Testing and Validation

### Test Scenarios

1. **Student borrowing limit enforcement**
2. **Teacher extended borrowing period**
3. **Librarian semester-long borrowing**
4. **Overdue fine calculation**
5. **Condition change tracking**
6. **QR code scanning accuracy**
7. **Transaction status updates**

### Data Integrity

- Foreign key constraints
- Transaction rollback on errors
- Status consistency checks
- Audit trail maintenance

## Performance Considerations

### Database Optimization

- Indexed fields for common queries
- Efficient JOIN operations
- Pagination for large datasets
- Caching for frequently accessed data

### Frontend Optimization

- Debounced search inputs
- Lazy loading of transaction lists
- Optimistic updates for better UX
- Efficient state management

## Security Features

### Access Control

- Role-based borrowing limits
- Librarian-only transaction processing
- Audit trail for all operations
- Input validation and sanitization

### Data Protection

- Secure QR code generation
- Transaction encryption
- User privacy protection
- Audit logging

## Future Enhancements

### Planned Features

1. **Email notifications** for due dates and overdue items
2. **SMS reminders** for critical notifications
3. **Bulk operations** for multiple book returns
4. **Advanced reporting** and analytics
5. **Mobile app integration**
6. **Offline capability** with sync

### Scalability Improvements

1. **Database sharding** for large datasets
2. **Microservices architecture**
3. **Real-time updates** with WebSockets
4. **Advanced caching** strategies
5. **Load balancing** for high traffic

## Conclusion

This implementation provides a robust, scalable, and user-friendly book borrowing and returning system that meets all the functional requirements (REQ023-REQ032) while maintaining data integrity, security, and performance. The system is designed to handle real-world library operations efficiently and can be easily extended for future enhancements.
