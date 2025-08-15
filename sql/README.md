# SQL Setup Files for School Library Management System

This directory contains individual SQL files for creating each table in the library management system.

## 📁 Files Overview

1. **`01_create_user_table.sql`** - User table with sample data
2. **`02_create_book_table.sql`** - Book table with sample data
3. **`03_create_book_copy_table.sql`** - BookCopy table with sample data
4. **`04_create_condition_change_table.sql`** - ConditionChange table
5. **`05_create_borrow_transaction_table.sql`** - BorrowTransaction table with sample data
6. **`06_create_fine_table.sql`** - Fine table with sample data
7. **`07_create_book_request_table.sql`** - BookRequest table with sample data
8. **`08_create_book_reservation_table.sql`** - BookReservation table with sample data

## 🚀 Quick Setup

### Option 1: Run All Tables at Once

Use the main `database_setup.sql` file in the root directory:

```sql
-- In phpMyAdmin, go to SQL tab and paste the entire content of database_setup.sql
```

### Option 2: Run Tables Individually

Run the files in order (1-8) in phpMyAdmin:

1. **First, create the database:**

   ```sql
   CREATE DATABASE IF NOT EXISTS school_library_db;
   USE school_library_db;
   ```

2. **Then run each file in sequence:**
   - `01_create_user_table.sql`
   - `02_create_book_table.sql`
   - `03_create_book_copy_table.sql`
   - `04_create_condition_change_table.sql`
   - `05_create_borrow_transaction_table.sql`
   - `06_create_fine_table.sql`
   - `07_create_book_request_table.sql`
   - `08_create_book_reservation_table.sql`

## 📋 Table Descriptions

### User Table

- Stores user information (students, teachers, librarians)
- Includes role-based access control
- Tracks user status and activity

### Book Table

- Main book catalog with metadata
- Includes ISBN, title, author, publisher, etc.
- Tracks availability and condition

### BookCopy Table

- Individual copies of books
- Links to main book record
- Tracks condition and status of each copy

### ConditionChange Table

- History of book condition changes
- Tracks when and why conditions changed
- Links to book copy and librarian

### BorrowTransaction Table

- Records of book borrowing
- Links user, book, and book copy
- Tracks borrow/return dates and conditions

### Fine Table

- Fines for overdue or damaged books
- Links to borrow transaction
- Tracks payment status

### BookRequest Table

- Book purchase requests from users
- Includes justification and priority
- Tracks approval status

### BookReservation Table

- Book reservations by users
- Includes expiry dates and priority
- Tracks reservation status

## 🔧 Important Notes

1. **Run files in order** - Tables have foreign key relationships
2. **Sample data included** - Each file includes test data
3. **Indexes created** - Performance indexes are included
4. **UTF8 encoding** - All tables use utf8mb4 character set

## 🎯 Sample Data

The SQL files include sample data for testing:

- **Users**: admin@school.edu, librarian@school.edu, teacher@school.edu, student@school.edu
- **Books**: Harry Potter series (5 books)
- **Transactions**: Sample borrow transactions
- **Fines**: Sample overdue fine
- **Requests**: Sample book request
- **Reservations**: Sample book reservation

## 🔍 Verification

After running all files, you can verify the setup:

```sql
-- Show all tables
SHOW TABLES;

-- Check sample data
SELECT COUNT(*) as user_count FROM User;
SELECT COUNT(*) as book_count FROM Book;
SELECT COUNT(*) as transaction_count FROM BorrowTransaction;
```

## 🆘 Troubleshooting

If you encounter errors:

1. **Foreign key errors**: Make sure tables are created in order
2. **Duplicate key errors**: Drop tables first if they exist
3. **Character set errors**: Ensure MySQL supports utf8mb4
4. **Permission errors**: Check MySQL user permissions

## 📞 Support

If you need help, check the main `MYSQL_SETUP.md` file in the root directory for detailed setup instructions.
