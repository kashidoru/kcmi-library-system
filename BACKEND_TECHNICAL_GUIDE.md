# KCMI Library System - Backend Technical Guide

## 📋 Table of Contents

1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Database Design](#database-design)
5. [API Architecture](#api-architecture)
6. [Authentication System](#authentication-system)
7. [Email Integration](#email-integration)
8. [QR Code System](#qr-code-system)
9. [File Upload System](#file-upload-system)
10. [Key Features Implementation](#key-features-implementation)
11. [Deployment](#deployment)

---

## 🎯 Overview

The KCMI Library System backend is a modern web application built using **Next.js 14** with **TypeScript**. It serves as the central server that manages all library operations including book management, user authentication, reservations, borrowing, and notifications.

**Main Purpose**: Provide a robust API for both web admin panel and mobile app to manage library operations efficiently.

---

## 🛠 Technology Stack

### Core Framework

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe JavaScript for better code quality
- **Node.js** - JavaScript runtime environment

### Database & ORM

- **MySQL** - Relational database for data storage
- **Prisma** - Modern ORM (Object-Relational Mapping) for database operations
- **Railway** - Cloud database hosting service

### Authentication & Security

- **NextAuth.js** - Authentication framework
- **JWT Tokens** - Secure token-based authentication
- **bcrypt** - Password hashing for security

### Email & Communication

- **Nodemailer** - Email sending library
- **Gmail SMTP** - Email service provider
- **HTML Email Templates** - Professional email formatting

### File Management

- **Cloudinary** - Cloud-based image storage and processing
- **Multer** - File upload handling

### QR Code System

- **qrcode** - QR code generation library
- **Canvas** - Image processing for QR codes

### Deployment

- **Vercel** - Cloud hosting platform
- **GitHub** - Version control and CI/CD

---

## 📁 Project Structure

```
librarynext2/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API endpoints
│   │   │   ├── auth/          # Authentication APIs
│   │   │   ├── mobile/        # Mobile app APIs
│   │   │   ├── books/         # Book management APIs
│   │   │   ├── users/         # User management APIs
│   │   │   └── ...
│   │   ├── dashboard/         # Admin dashboard pages
│   │   └── globals.css        # Global styles
│   ├── components/            # Reusable UI components
│   │   ├── ui/               # Basic UI components
│   │   └── modules/          # Feature-specific components
│   ├── lib/                  # Utility libraries
│   │   ├── prisma.ts         # Database connection
│   │   ├── auth.ts           # Authentication config
│   │   ├── email-service.ts  # Email functionality
│   │   └── notification-service.ts
│   └── types/                # TypeScript type definitions
├── prisma/
│   ├── schema.prisma         # Database schema
│   └── migrations/           # Database migration files
├── public/                   # Static assets
└── vercel.json              # Deployment configuration
```

---

## 🗄 Database Design

### Database Provider: MySQL (Railway Cloud)

The system uses **MySQL** as the primary database, hosted on **Railway** for reliability and scalability.

### Key Database Models

#### 1. **User Management**

```sql
model user {
  id                    String    @id
  firstName             String
  lastName              String
  email                 String    @unique
  role                  user_role  -- STUDENT, TEACHER, LIBRARIAN, ADMIN
  status                user_status -- ACTIVE, PENDING, SUSPENDED, etc.
  passwordHash          String?
  studentPhoto          String?   -- Profile photo URL
  idPhoto               String?   -- ID photo URL
  qrCode                String?   -- User QR code
  -- Photo approval fields
  idPhotoApproved       Boolean   @default(false)
  studentPhotoApproved  Boolean   @default(false)
}
```

#### 2. **Book Management**

```sql
model book {
  id                  String    @id
  isbn                String    @unique
  title               String
  author              String
  publisher           String
  year                String
  category            String
  totalCopies         Int
  availableCopies     Int
  qrCode              String    @unique  -- Book QR code
  shelfLocation       String
  courseProgram       String?
  isBorrowable        Boolean   @default(true)
}
```

#### 3. **Book Copies**

```sql
model bookcopy {
  id            String    @id
  bookId        String
  copyNumber    Int
  condition     bookcopy_condition  -- EXCELLENT, GOOD, FAIR, POOR, DAMAGED
  status        bookcopy_status     -- AVAILABLE, BORROWED, RESERVED, LOST
  location      String
  qr            String?   @unique   -- Copy QR code
  reservedBy    String?   -- User ID who reserved this copy
}
```

#### 4. **Borrowing System**

```sql
model borrowtransaction {
  id              String    @id
  userId          String
  bookId          String
  bookCopyId      String
  borrowDate      DateTime  @default(now())
  dueDate         DateTime
  returnDate      DateTime?
  status          borrowtransaction_status  -- ACTIVE, RETURNED, OVERDUE
  initialCondition book_condition
  returnCondition book_condition?
}
```

#### 5. **Reservation System**

```sql
model bookreservation {
  id                 String    @id
  bookId             String
  userId             String
  reservationDate    DateTime  @default(now())
  status             bookreservation_status  -- PENDING, ACTIVE, CANCELLED, FULFILLED
  bookCopyId         String?   -- Specific copy reserved
  expectedReturnDate DateTime
  cancelledDate      DateTime?
  notes              String?   -- Cancellation reason
}
```

#### 6. **Fine Management**

```sql
model fine {
  id            String    @id
  transactionId String    @unique
  userId        String
  amount        Float
  amountPaid    Float     @default(0)
  amountDue     Float     @default(0)
  fineType      String    @default("Overdue fine")
  daysOverdue   Int       @default(0)
  status        fine_status  -- UNPAID, PARTIAL, PAID, WAIVED
  dateIssued    DateTime  @default(now())
}
```

---

## 🔌 API Architecture

### RESTful API Design

The backend follows **RESTful principles** with clear endpoint patterns:

#### Authentication APIs

```
POST /api/auth/login          # User login
POST /api/auth/send-otp       # Send OTP for password reset
POST /api/auth/verify-otp-reset  # Verify OTP and reset password
GET  /api/auth/me             # Get current user info
```

#### Mobile App APIs

```
GET  /api/mobile/users/[id]/books              # Get user's books
POST /api/mobile/users/[id]/books/[bookId]/borrow  # Borrow a book
POST /api/mobile/users/[id]/books/[bookId]/return  # Return a book
POST /api/mobile/users/[id]/books/[bookId]/reserve # Reserve a book
GET  /api/mobile/users/[id]/reservations       # Get user's reservations
DELETE /api/mobile/users/[id]/reservations/[id] # Cancel reservation
```

#### Admin APIs

```
GET  /api/books                    # Get all books
POST /api/books                    # Add new book
PUT  /api/books/[id]               # Update book
GET  /api/users                    # Get all users
POST /api/users/[id]/approve       # Approve user registration
POST /api/users/[id]/reject        # Reject user registration
```

### API Response Format

```typescript
// Success Response
{
  success: true,
  data: { /* actual data */ },
  message?: "Optional message"
}

// Error Response
{
  success: false,
  error: {
    code: "ERROR_CODE",
    message: "Human readable error message"
  }
}
```

---

## 🔐 Authentication System

### NextAuth.js Implementation

The system uses **NextAuth.js** for secure authentication:

#### 1. **Configuration** (`lib/auth.ts`)

```typescript
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        // Verify user credentials against database
        const user = await prisma.user.findUnique({
          where: { email: credentials.username },
        });

        if (
          user &&
          (await bcrypt.compare(credentials.password, user.passwordHash))
        ) {
          return {
            id: user.id,
            email: user.email,
            role: user.role,
            name: `${user.firstName} ${user.lastName}`,
          };
        }
        return null;
      },
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
      }
      return token;
    },
  },
};
```

#### 2. **JWT Token Structure**

```typescript
interface JWTPayload {
  sub: string; // User ID
  email: string; // User email
  role: string; // User role (STUDENT, TEACHER, LIBRARIAN, ADMIN)
  iat: number; // Issued at
  exp: number; // Expiration time
}
```

#### 3. **Role-Based Access Control**

```typescript
// Middleware for protecting routes
export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request });

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Check role-based permissions
  if (request.nextUrl.pathname.startsWith("/admin") && token.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }
}
```

---

## 📧 Email Integration

### Gmail SMTP Configuration

The system uses **Gmail SMTP** for sending emails:

#### 1. **Email Service Setup** (`lib/email-service.ts`)

```typescript
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransporter({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER, // Gmail address
    pass: process.env.GMAIL_PASS, // App password (not regular password)
  },
});
```

#### 2. **Email Templates**

**User Approval Email:**

```html
<!DOCTYPE html>
<html>
  <head>
    <style>
      .container {
        max-width: 600px;
        margin: 0 auto;
        font-family: Arial, sans-serif;
      }
      .header {
        background: #4f46e5;
        color: white;
        padding: 20px;
        text-align: center;
      }
      .content {
        padding: 20px;
        background: #f9fafb;
      }
      .button {
        background: #10b981;
        color: white;
        padding: 12px 24px;
        text-decoration: none;
        border-radius: 6px;
      }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <h1>🎉 Account Approved!</h1>
      </div>
      <div class="content">
        <h2>Hello {{firstName}} {{lastName}}!</h2>
        <p>Great news! Your KCMI Library System account has been approved.</p>
        <p><strong>You can now:</strong></p>
        <ul>
          <li>Login to the mobile app</li>
          <li>Browse and search books</li>
          <li>Make reservations</li>
          <li>Borrow books</li>
        </ul>
        <p>Download the mobile app and start using the library system!</p>
      </div>
    </div>
  </body>
</html>
```

**Password Reset OTP Email:**

```html
<div class="container">
  <div class="header">
    <h1>🔐 Password Reset</h1>
  </div>
  <div class="content">
    <h2>Password Reset Request</h2>
    <p>You requested to reset your password. Use this OTP:</p>
    <div
      style="background: #1F2937; color: white; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; border-radius: 8px;"
    >
      {{otp}}
    </div>
    <p><strong>This OTP expires in 10 minutes.</strong></p>
    <p>If you didn't request this, please ignore this email.</p>
  </div>
</div>
```

#### 3. **Email Sending Functions**

```typescript
export async function sendUserApprovalEmail(
  user: any,
  action: "approved" | "rejected"
) {
  const template = action === "approved" ? approvalTemplate : rejectionTemplate;
  const subject =
    action === "approved" ? "Account Approved" : "Account Rejected";

  await transporter.sendMail({
    from: process.env.GMAIL_USER,
    to: user.email,
    subject: subject,
    html: template
      .replace("{{firstName}}", user.firstName)
      .replace("{{lastName}}", user.lastName),
  });
}

export async function sendOTPEmail(email: string, otp: string) {
  await transporter.sendMail({
    from: process.env.GMAIL_USER,
    to: email,
    subject: "Password Reset OTP - KCMI Library System",
    html: otpTemplate.replace("{{otp}}", otp),
  });
}
```

---

## 📱 QR Code System

### QR Code Generation and Management

The system generates **unique QR codes** for books, book copies, and users:

#### 1. **QR Code Generation** (`lib/qr-service.ts`)

```typescript
import QRCode from "qrcode";
import { createCanvas } from "canvas";

export async function generateQRCode(data: string): Promise<string> {
  // Generate QR code as data URL
  const qrDataURL = await QRCode.toDataURL(data, {
    width: 200,
    margin: 2,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });

  return qrDataURL;
}

export async function generateBookQRCode(bookId: string): Promise<string> {
  const qrData = `BOOK:${bookId}`;
  return await generateQRCode(qrData);
}

export async function generateUserQRCode(userId: string): Promise<string> {
  const qrData = `USER:${userId}`;
  return await generateQRCode(qrData);
}
```

#### 2. **QR Code Storage**

```typescript
// When creating a new book
const bookQRCode = await generateBookQRCode(bookId);
const book = await prisma.book.create({
  data: {
    id: bookId,
    title: bookData.title,
    qrCode: bookQRCode, // Store QR code data URL
    // ... other fields
  },
});

// When creating a new user
const userQRCode = await generateUserQRCode(userId);
const user = await prisma.user.create({
  data: {
    id: userId,
    firstName: userData.firstName,
    qrCode: userQRCode, // Store QR code data URL
    // ... other fields
  },
});
```

#### 3. **QR Code Usage**

- **Books**: Each book has a unique QR code for quick identification
- **Book Copies**: Each copy has its own QR code for inventory management
- **Users**: Each user has a QR code for quick check-in/check-out
- **Mobile App**: Users can scan QR codes to quickly access book details

---

## 📁 File Upload System

### Cloudinary Integration

The system uses **Cloudinary** for secure image storage and processing:

#### 1. **Cloudinary Configuration**

```typescript
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});
```

#### 2. **Image Upload API** (`api/upload/route.ts`)

```typescript
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload to Cloudinary
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            resource_type: "auto",
            folder: "kcmi-library",
            transformation: [
              { width: 800, height: 600, crop: "limit" },
              { quality: "auto" },
            ],
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        )
        .end(buffer);
    });

    return NextResponse.json({
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
```

#### 3. **Image Types Handled**

- **Book Covers**: Book cover images for catalog display
- **User Photos**: Student and ID photos for user profiles
- **QR Codes**: Generated QR code images
- **Documents**: PDF files for reports and documents

---

## ⚙️ Key Features Implementation

### 1. **Book Reservation System**

#### Reservation Logic

```typescript
// When user reserves a book
export async function createReservation(
  userId: string,
  bookId: string,
  copyId: string
) {
  // Check if book has available copies
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: { bookcopy: true },
  });

  const availableCopies = book.bookcopy.filter(
    (copy) => copy.status === "AVAILABLE" && !copy.reservedBy
  );

  if (availableCopies.length === 0) {
    // Create reservation in queue
    const reservation = await prisma.bookreservation.create({
      data: {
        id: `res_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        bookId,
        userId,
        status: "PENDING",
        expectedReturnDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
      },
    });

    return { success: true, queued: true, reservation };
  } else {
    // Book is available, reserve specific copy
    const reservation = await prisma.bookreservation.create({
      data: {
        bookId,
        userId,
        bookCopyId: copyId,
        status: "ACTIVE",
      },
    });

    // Mark copy as reserved
    await prisma.bookcopy.update({
      where: { id: copyId },
      data: {
        status: "RESERVED",
        reservedBy: userId,
        reservationId: reservation.id,
      },
    });

    return { success: true, queued: false, reservation };
  }
}
```

### 2. **Overdue Fine Calculation**

#### KCMI Fine Rules Implementation

```typescript
export function calculateFineAmount(daysOverdue: number): number {
  if (daysOverdue <= 0) return 0;

  if (daysOverdue === 1) {
    return 2; // First day: ₱2
  } else if (daysOverdue <= 25) {
    return 2 + (daysOverdue - 1); // Days 2-25: ₱1 per day (₱2 + ₱1 + ₱1 + ...)
  } else {
    // Day 26+: ₱25 per day (accumulating)
    return 2 + 24 + 25 * (daysOverdue - 25);
  }
}

// Example calculations:
// Day 1: ₱2
// Day 2: ₱3 (₱2 + ₱1)
// Day 3: ₱4 (₱2 + ₱1 + ₱1)
// Day 25: ₱26 (₱2 + ₱24)
// Day 26: ₱51 (₱26 + ₱25)
// Day 27: ₱76 (₱51 + ₱25)
```

### 3. **Role-Based Renewal Periods**

#### Different Renewal Rules

```typescript
export function calculateRenewalPeriod(userRole: string): number {
  switch (userRole) {
    case "STUDENT":
      return 3; // Students: 3 days
    case "TEACHER":
      return 120; // Teachers: ~1 semester (120 days)
    default:
      return 14; // Default: 14 days
  }
}

// When processing renewal request
const user = await prisma.user.findUnique({
  where: { id: userId },
  select: { role: true },
});

const extensionDays = calculateRenewalPeriod(user.role);
const newDueDate = new Date(
  currentDueDate.getTime() + extensionDays * 24 * 60 * 60 * 1000
);
```

### 4. **In-App Notification System**

#### Notification Creation

```typescript
export class NotificationService {
  static async createNotification(data: {
    type: string;
    title: string;
    message: string;
    module: string;
    submodule?: string;
    data?: any;
  }) {
    return await prisma.notification.create({
      data: {
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        type: data.type,
        title: data.title,
        message: data.message,
        module: data.module,
        submodule: data.submodule,
        data: data.data ? JSON.stringify(data.data) : null,
        timestamp: new Date(),
      },
    });
  }

  static async notifyReservationReady(reservation: any, book: any, user: any) {
    return this.createNotification({
      type: "reservation",
      title: "📚 Your Reserved Book is Ready!",
      message: `"${book.title}" by ${book.author} is now available for pickup.`,
      module: "reservations",
      submodule: "reservation-ready",
      data: {
        reservationId: reservation.id,
        bookId: book.id,
        userId: user.id,
      },
    });
  }
}
```

---

## 🚀 Deployment

### Vercel Deployment Configuration

#### 1. **Vercel Configuration** (`vercel.json`)

```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "env": {
    "DATABASE_URL": "@database_url",
    "NEXTAUTH_URL": "@nextauth_url",
    "NEXTAUTH_SECRET": "@nextauth_secret",
    "GMAIL_USER": "@gmail_user",
    "GMAIL_PASS": "@gmail_pass",
    "CLOUDINARY_CLOUD_NAME": "@cloudinary_cloud_name",
    "CLOUDINARY_API_KEY": "@cloudinary_api_key",
    "CLOUDINARY_API_SECRET": "@cloudinary_api_secret"
  }
}
```

#### 2. **Environment Variables**

```bash
# Database
DATABASE_URL="mysql://username:password@host:port/database"

# Authentication
NEXTAUTH_URL="https://your-domain.vercel.app"
NEXTAUTH_SECRET="your-secret-key"

# Email (Gmail)
GMAIL_USER="your-email@gmail.com"
GMAIL_PASS="your-app-password"

# Cloudinary
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
```

#### 3. **Database Migrations**

```bash
# Generate migration after schema changes
npx prisma migrate dev --name "add-new-feature"

# Deploy migrations to production
npx prisma migrate deploy
```

#### 4. **Deployment Process**

1. **Code Push**: Push code to GitHub repository
2. **Automatic Build**: Vercel automatically builds the application
3. **Database Sync**: Prisma migrations run automatically
4. **Environment Setup**: Environment variables are configured
5. **Live Deployment**: Application goes live on Vercel domain

---

## 🔧 Development Workflow

### 1. **Local Development Setup**

```bash
# Install dependencies
npm install

# Setup environment variables
cp .env.example .env.local

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Start development server
npm run dev
```

### 2. **Database Management**

```bash
# View database in Prisma Studio
npx prisma studio

# Reset database (development only)
npx prisma migrate reset

# Deploy to production
npx prisma migrate deploy
```

### 3. **API Testing**

```bash
# Test API endpoints
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test@example.com","password":"password"}'
```

---

## 📊 Performance Optimizations

### 1. **Database Indexing**

```sql
-- User queries optimization
CREATE INDEX idx_user_role ON user(role);
CREATE INDEX idx_user_status ON user(status);
CREATE INDEX idx_user_email ON user(email);

-- Book queries optimization
CREATE INDEX idx_book_category ON book(category);
CREATE INDEX idx_book_availability ON book(availabilityStatus);

-- Transaction queries optimization
CREATE INDEX idx_borrow_user_status ON borrowtransaction(userId, status);
CREATE INDEX idx_borrow_due_date ON borrowtransaction(dueDate);
```

### 2. **API Response Caching**

```typescript
// Cache frequently accessed data
export async function getBooks() {
  const cacheKey = "books-catalog";
  const cached = await redis.get(cacheKey);

  if (cached) {
    return JSON.parse(cached);
  }

  const books = await prisma.book.findMany({
    include: { bookcopy: true },
  });

  await redis.setex(cacheKey, 300, JSON.stringify(books)); // 5 minutes cache
  return books;
}
```

### 3. **Image Optimization**

```typescript
// Cloudinary automatic optimization
const optimizedUrl = cloudinary.url("image-id", {
  width: 400,
  height: 300,
  crop: "fill",
  quality: "auto",
  format: "auto",
});
```

---

## 🛡 Security Measures

### 1. **Input Validation**

```typescript
import { z } from "zod";

const bookSchema = z.object({
  title: z.string().min(1).max(255),
  author: z.string().min(1).max(255),
  isbn: z.string().regex(/^\d{13}$/),
  year: z.string().regex(/^\d{4}$/),
});

export async function createBook(data: any) {
  const validatedData = bookSchema.parse(data);
  // Process validated data
}
```

### 2. **SQL Injection Prevention**

```typescript
// Prisma automatically prevents SQL injection
const user = await prisma.user.findUnique({
  where: { email: userEmail }, // Safe parameterized query
});

// Never use raw SQL with user input
// BAD: await prisma.$queryRaw`SELECT * FROM user WHERE email = ${userEmail}`
// GOOD: Use Prisma's type-safe queries
```

### 3. **Rate Limiting**

```typescript
import rateLimit from "express-rate-limit";

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP",
});

export default limiter;
```

---

## 📈 Monitoring and Logging

### 1. **Error Logging**

```typescript
export function logError(error: Error, context: string) {
  console.error(`[${new Date().toISOString()}] ${context}:`, {
    message: error.message,
    stack: error.stack,
    name: error.name,
  });

  // Send to external logging service (e.g., Sentry)
  // Sentry.captureException(error);
}
```

### 2. **API Monitoring**

```typescript
export async function apiHandler(req: Request, handler: Function) {
  const startTime = Date.now();

  try {
    const result = await handler(req);
    const duration = Date.now() - startTime;

    console.log(`API ${req.method} ${req.url} - ${duration}ms - SUCCESS`);
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(
      `API ${req.method} ${req.url} - ${duration}ms - ERROR:`,
      error
    );
    throw error;
  }
}
```

---

## 🎯 Summary

The KCMI Library System backend is a **modern, scalable, and secure** application built with:

- **Next.js 14** for the web framework
- **TypeScript** for type safety
- **MySQL + Prisma** for database management
- **NextAuth.js** for authentication
- **Gmail SMTP** for email notifications
- **Cloudinary** for file storage
- **QR Code generation** for quick access
- **Vercel** for cloud deployment

The system handles **complex library operations** including book management, user authentication, reservations, borrowing, fine calculations, and notifications, all while maintaining **high performance** and **security standards**.

This architecture ensures the system can handle **hundreds of concurrent users** while providing a **reliable and fast** experience for both web administrators and mobile app users.
