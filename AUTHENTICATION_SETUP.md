# KCMI Library System - Authentication Setup Guide

## Overview
This guide will help you set up the complete authentication system for the KCMI Library System, including:
- Enhanced login functionality
- Admin account creation
- Forgot password with email functionality
- Password reset system

## Prerequisites
1. Node.js and npm installed
2. MySQL database running
3. Gmail account for sending emails

## Step 1: Install Dependencies

```bash
npm install bcryptjs nodemailer @types/bcryptjs @types/nodemailer
```

## Step 2: Database Migration

### Option A: Using Prisma (Recommended)
```bash
npx prisma migrate dev --name add_auth_fields
npx prisma generate
```

### Option B: Manual SQL Migration
If Prisma migration fails, run this SQL manually:

```sql
-- Add authentication fields to user table
ALTER TABLE `user` 
ADD COLUMN `passwordHash` VARCHAR(255) NULL,
ADD COLUMN `resetToken` VARCHAR(255) NULL,
ADD COLUMN `resetTokenExpiry` DATETIME NULL;

-- Update user_role enum to include ADMIN
ALTER TABLE `user` 
MODIFY COLUMN `role` ENUM('STUDENT', 'TEACHER', 'LIBRARIAN', 'ADMIN') NOT NULL;
```

## Step 3: Environment Variables

Create or update your `.env` file:

```env
# Database
DATABASE_URL="mysql://username:password@localhost:3306/school_library_db"

# Email Configuration (for password reset)
EMAIL_USER=kashidoru13@gmail.com
EMAIL_PASS=your_gmail_app_password

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Gmail App Password Setup
1. Go to your Google Account settings
2. Enable 2-factor authentication
3. Generate an App Password for "Mail"
4. Use this password as `EMAIL_PASS`

## Step 4: Create Admin Account

Run the admin creation script:

```bash
node scripts/create-admin.js
```

This will create an admin account with:
- **Email**: admin@school.edu
- **Password**: admin123
- **Role**: ADMIN

## Step 5: Test the System

### Start the Development Server
```bash
npm run dev
```

### Test Authentication
```bash
node test-auth.js
```

## Features Implemented

### 1. Enhanced Login System
- ✅ Supports both LIBRARIAN and ADMIN roles
- ✅ Username/email login
- ✅ Password hashing with bcrypt
- ✅ Session management
- ✅ Last login tracking

### 2. Admin Account
- ✅ System Administrator role
- ✅ Full access to all features
- ✅ Secure password storage
- ✅ Account creation script

### 3. Forgot Password System
- ✅ Email-based password reset
- ✅ Secure token generation
- ✅ Token expiration (1 hour)
- ✅ Professional email templates
- ✅ Uses kashidoru13@gmail.com as sender

### 4. Password Reset
- ✅ Secure token validation
- ✅ Password strength requirements
- ✅ Password confirmation
- ✅ Automatic token cleanup

### 5. User Interface
- ✅ Modern login form
- ✅ Forgot password form
- ✅ Reset password form
- ✅ Error handling
- ✅ Loading states
- ✅ Success notifications

## Login Credentials

### Admin Account
- **Username**: admin
- **Password**: admin123
- **Email**: admin@school.edu

### Existing Librarian Accounts
- **Username**: admin (or any existing librarian username)
- **Password**: librarian123
- **Email**: admin@school.edu

## Security Features

1. **Password Hashing**: All passwords are hashed using bcrypt
2. **Token Security**: Reset tokens are cryptographically secure
3. **Token Expiration**: Reset tokens expire after 1 hour
4. **Role-based Access**: Only LIBRARIAN and ADMIN can login
5. **Input Validation**: All inputs are validated
6. **Error Handling**: Secure error messages

## Email Configuration

The system uses Gmail SMTP for sending password reset emails:

- **From**: kashidoru13@gmail.com
- **Service**: Gmail SMTP
- **Security**: App Password authentication
- **Template**: Professional HTML email with KCMI branding

## Troubleshooting

### Common Issues

1. **Database Migration Fails**
   - Run the manual SQL migration
   - Check database permissions

2. **Email Not Sending**
   - Verify Gmail app password
   - Check firewall settings
   - Ensure 2FA is enabled on Gmail

3. **Login Fails**
   - Check if user exists in database
   - Verify role is LIBRARIAN or ADMIN
   - Check password format

4. **Prisma Errors**
   - Run `npx prisma generate`
   - Restart development server

### Support

If you encounter issues:
1. Check the console for error messages
2. Verify all environment variables are set
3. Ensure database is running and accessible
4. Test with the provided test script

## Next Steps

After setup:
1. Change the admin password after first login
2. Configure additional email settings if needed
3. Set up production environment variables
4. Test all authentication flows
5. Configure backup and monitoring

---

**Note**: This authentication system is designed for the KCMI Library System and includes all necessary security measures for a production environment.
