# Database Setup Guide

## Prerequisites

1. **MySQL Server**: Make sure you have MySQL server installed and running
2. **Node.js**: Ensure you have Node.js installed (version 16 or higher)
3. **Prisma CLI**: This should be installed as a dev dependency

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Database Configuration

1. **Create/Update .env file** in the root directory:

```env
# Database
DATABASE_URL="mysql://username:password@localhost:3306/library_db"

# Next.js
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

Replace `username`, `password`, and `library_db` with your actual MySQL credentials and database name.

### 3. Database Setup

1. **Create the database** (if it doesn't exist):

   ```sql
   CREATE DATABASE library_db;
   ```

2. **Generate Prisma client**:

   ```bash
   npx prisma generate
   ```

3. **Push the schema to the database**:
   ```bash
   npx prisma db push
   ```

### 4. Verify Setup

1. **Check database connection**:
   ```bash
   npx prisma studio
   ```
   This will open Prisma Studio in your browser where you can view and manage your database.

### 5. Start the Application

```bash
npm run dev
```

## Troubleshooting

### Database Connection Issues

If you get "Can't reach database server" error:

1. **Check if MySQL is running**:

   - Windows: Check Services app for "MySQL" service
   - macOS: `brew services list | grep mysql`
   - Linux: `sudo systemctl status mysql`

2. **Verify connection string**:

   - Make sure the DATABASE_URL in .env is correct
   - Check if the database exists
   - Verify username and password

3. **Test connection manually**:
   ```bash
   mysql -u username -p -h localhost library_db
   ```

### Common Issues

1. **Port 3306 not available**: Make sure MySQL is running on port 3306
2. **Access denied**: Check if the user has proper permissions
3. **Database doesn't exist**: Create the database first
4. **Schema not migrated**: Run `npx prisma db push`

## Database Schema

The application uses the following main tables:

- **User**: Stores user accounts (students, teachers, librarians)
- **Book**: Stores book information
- **BookCopy**: Stores individual book copies
- **BorrowTransaction**: Stores borrowing records
- **Fine**: Stores fine records
- **BookRequest**: Stores book requests
- **BookReservation**: Stores book reservations

## Development

- **View database**: `npx prisma studio`
- **Reset database**: `npx prisma db push --force-reset`
- **Generate client**: `npx prisma generate`
- **Format schema**: `npx prisma format`
