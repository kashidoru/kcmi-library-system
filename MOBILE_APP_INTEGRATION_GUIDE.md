# 📱 Mobile App Backend Integration Guide

## Overview
This guide provides complete instructions for integrating the mobile app with the library management system backend API. All endpoints are now live and ready for production use.

---

## 🌐 **Base Configuration**

### **Production Base URL**
```
https://kcmi-library-system.vercel.app
```

### **Authentication**
All book-related endpoints require authentication. Store and use the JWT token from login in the Authorization header:
```
Authorization: Bearer {token}
```

---

## 🔐 **Authentication Endpoints**

### **1. User Login**
**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "token": "base64_encoded_jwt_token",
    "user": {
      "id": "user_1755699803611_8ub2uv",
      "email": "user@example.com",
      "role": "STUDENT",
      "fullName": "John Doe",
      "status": "ACTIVE",
      "lastLogin": "2024-01-15T10:30:00Z"
    }
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
}
```

### **2. Get Current User Information**
**Endpoint:** `GET /api/auth/me`

**Headers:**
```
Authorization: Bearer {token}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "user_1755699803611_8ub2uv",
    "email": "user@example.com",
    "role": "STUDENT",
    "fullName": "John Doe",
    "status": "ACTIVE",
    "lastLogin": "2024-01-15T10:30:00Z",
    "maxBorrows": 3,
    "currentBorrows": 1
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "error": {
    "code": "MISSING_TOKEN",
    "message": "Authorization token is required"
  }
}
```

---

## 📚 **Book Catalog Endpoints**

### **1. Get All Books (with search & filters)**
**Endpoint:** `GET /api/books`

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `search` | string | `""` | Search term for title, author, ISBN, call number, or category |
| `page` | number | `1` | Page number for pagination |
| `limit` | number | `20` | Number of books per page (max 50) |
| `availability` | string | `"all"` | Filter by availability: `"available"`, `"unavailable"`, `"all"` |
| `status` | string | `"all"` | Filter by book status |
| `condition` | string | `"all"` | Filter by book condition |
| `sortBy` | string | `"dateAdded"` | Sort field: `"title"`, `"author"`, `"publicationYear"`, `"dateAdded"` |
| `sortOrder` | string | `"desc"` | Sort order: `"asc"` or `"desc"` |

**Example Request:**
```
GET /api/books?search=harry&availability=available&page=1&limit=10&sortBy=title&sortOrder=asc
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "books": [
      {
        "id": "book_123",
        "title": "Harry Potter and the Philosopher's Stone",
        "author": "J.K. Rowling",
        "subject": "Fantasy Fiction",
        "ddc": "823.914",
        "location": "Fiction Section",
        "availability": "available",
        "totalCopies": 5,
        "availableCopies": 3,
        "isbn": "9780747532699",
        "publicationYear": 1997,
        "publisher": "Bloomsbury",
        "description": "The first book in the Harry Potter series...",
        "coverImage": "https://example.com/cover.jpg",
        "createdAt": "2024-01-15T10:30:00Z",
        "updatedAt": "2024-01-15T10:30:00Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalBooks": 100,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

### **2. Advanced Search**
**Endpoint:** `GET /api/books/search`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `q` | string | Search query |
| `filters` | JSON string | Advanced filters object |
| `sortBy` | string | Sort field |
| `sortOrder` | string | Sort order |

**Example Request:**
```
GET /api/books/search?q=harry&filters={"author":"J.K. Rowling","year":"1997"}&sortBy=title
```

### **3. Get Specific Book Details**
**Endpoint:** `GET /api/books/{bookId}`

**Example Request:**
```
GET /api/books/book_123
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "book_123",
    "title": "Harry Potter and the Philosopher's Stone",
    "author": "J.K. Rowling",
    "subject": "Fantasy Fiction",
    "ddc": "823.914",
    "location": "Fiction Section",
    "availability": "available",
    "totalCopies": 5,
    "availableCopies": 3,
    "isbn": "9780747532699",
    "publicationYear": 1997,
    "publisher": "Bloomsbury",
    "description": "The first book in the Harry Potter series...",
    "coverImage": "https://example.com/cover.jpg",
    "copies": [
      {
        "id": "copy_1",
        "copyNumber": "HP001",
        "condition": "GOOD",
        "status": "AVAILABLE"
      }
    ],
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

---

## 👤 **User Books Management Endpoints**

### **1. Get User's Books**
**Endpoint:** `GET /api/mobile/users/{userId}/books`

**Headers:**
```
Authorization: Bearer {token}
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `status` | string | `"all"` | Filter by status: `"borrowed"`, `"returned"`, `"overdue"`, `"all"` |
| `includeHistory` | boolean | `false` | Include returned books history |

**Example Request:**
```
GET /api/mobile/users/user_123/books?status=borrowed&includeHistory=true
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "borrowedBooks": [
      {
        "id": "borrow_123",
        "bookId": "book_123",
        "bookTitle": "Harry Potter and the Philosopher's Stone",
        "bookAuthor": "J.K. Rowling",
        "bookCover": "",
        "borrowDate": "2024-01-01T10:00:00Z",
        "dueDate": "2024-01-15T10:00:00Z",
        "returnDate": null,
        "status": "borrowed",
        "daysRemaining": 5,
        "isOverdue": false,
        "fineAmount": 0,
        "fineStatus": "none",
        "renewalCount": 0,
        "maxRenewals": 2
      }
    ],
    "returnedBooks": [
      {
        "id": "borrow_124",
        "bookId": "book_124",
        "bookTitle": "The Great Gatsby",
        "bookAuthor": "F. Scott Fitzgerald",
        "bookCover": "",
        "borrowDate": "2023-12-01T10:00:00Z",
        "dueDate": "2023-12-15T10:00:00Z",
        "returnDate": "2023-12-10T10:00:00Z",
        "status": "returned",
        "daysRemaining": 0,
        "isOverdue": false,
        "fineAmount": 0,
        "fineStatus": "none",
        "renewalCount": 1,
        "maxRenewals": 2
      }
    ],
    "overdueBooks": [
      {
        "id": "borrow_125",
        "bookId": "book_125",
        "bookTitle": "To Kill a Mockingbird",
        "bookAuthor": "Harper Lee",
        "bookCover": "",
        "borrowDate": "2023-12-01T10:00:00Z",
        "dueDate": "2023-12-15T10:00:00Z",
        "returnDate": null,
        "status": "overdue",
        "daysRemaining": -5,
        "isOverdue": true,
        "fineAmount": 5.00,
        "fineStatus": "pending",
        "renewalCount": 0,
        "maxRenewals": 2
      }
    ]
  }
}
```

### **2. Borrow a Book**
**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/borrow`

**Headers:**
```
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "expectedReturnDate": "2024-02-15T00:00:00Z" // optional, defaults to 14 days from now
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "borrow_123",
    "bookId": "book_123",
    "bookTitle": "Harry Potter and the Philosopher's Stone",
    "bookAuthor": "J.K. Rowling",
    "borrowDate": "2024-01-15T10:00:00Z",
    "dueDate": "2024-01-29T10:00:00Z",
    "status": "borrowed"
  }
}
```

**Error Response (400) - Overdue Books:**
```json
{
  "success": false,
  "error": {
    "code": "OVERDUE_BOOKS",
    "message": "Cannot borrow: You have overdue books"
  }
}
```

**Error Response (400) - Borrow Limit:**
```json
{
  "success": false,
  "error": {
    "code": "BORROW_LIMIT",
    "message": "Cannot borrow: Maximum borrowing limit reached"
  }
}
```

**Error Response (400) - Book Unavailable:**
```json
{
  "success": false,
  "error": {
    "code": "BOOK_UNAVAILABLE",
    "message": "Book is not available for borrowing"
  }
}
```

### **3. Return a Book**
**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/return`

**Headers:**
```
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "returnDate": "2024-01-20T10:00:00Z", // optional, defaults to current time
  "condition": "good", // optional: "excellent", "good", "fair", "poor", "damaged"
  "notes": "Book returned in good condition" // optional
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "borrow_123",
    "bookId": "book_123",
    "bookTitle": "Harry Potter and the Philosopher's Stone",
    "bookAuthor": "J.K. Rowling",
    "returnDate": "2024-01-20T10:00:00Z",
    "isOverdue": false,
    "overdueDays": 0,
    "fineAmount": 0,
    "status": "returned"
  }
}
```

**Error Response (404):**
```json
{
  "success": false,
  "error": {
    "code": "BORROW_NOT_FOUND",
    "message": "No active borrow found for this book"
  }
}
```

### **4. Renew a Book**
**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/renew`

**Headers:**
```
Authorization: Bearer {token}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "borrow_123",
    "bookId": "book_123",
    "bookTitle": "Harry Potter and the Philosopher's Stone",
    "bookAuthor": "J.K. Rowling",
    "borrowDate": "2024-01-01T10:00:00Z",
    "dueDate": "2024-01-29T10:00:00Z", // extended by 14 days
    "renewalCount": 1,
    "maxRenewals": 2,
    "status": "borrowed"
  }
}
```

**Error Response (400) - Book Overdue:**
```json
{
  "success": false,
  "error": {
    "code": "BOOK_OVERDUE",
    "message": "Cannot renew: Book is overdue"
  }
}
```

**Error Response (400) - Renewal Limit:**
```json
{
  "success": false,
  "error": {
    "code": "RENEWAL_LIMIT",
    "message": "Cannot renew: Maximum renewal limit reached"
  }
}
```

### **5. Report Lost/Damaged Book**
**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/report`

**Headers:**
```
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "reportType": "lost", // "lost" or "damaged"
  "description": "Book was lost during travel", // optional
  "incidentDate": "2024-01-15T00:00:00Z" // optional, defaults to current time
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "report_123",
    "bookId": "book_123",
    "bookTitle": "Harry Potter and the Philosopher's Stone",
    "bookAuthor": "J.K. Rowling",
    "reportType": "LOST",
    "description": "Book was lost during travel",
    "reportDate": "2024-01-15T10:00:00Z",
    "status": "PENDING"
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_REPORT_TYPE",
    "message": "Report type must be \"lost\" or \"damaged\""
  }
}
```

---

## 📋 **Response Format Standards**

### **Success Response Format**
All successful API calls return this format:
```json
{
  "success": true,
  "data": {
    // Response data varies by endpoint
  }
}
```

### **Error Response Format**
All error responses follow this format:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message"
  }
}
```

### **HTTP Status Codes**
| Status | Description |
|--------|-------------|
| 200 | Success |
| 400 | Bad Request (validation errors) |
| 401 | Unauthorized (invalid/missing token) |
| 403 | Forbidden (user not active) |
| 404 | Not Found |
| 500 | Internal Server Error |

---

## 🚨 **Important Implementation Notes**

### **1. Token Management**
- Store the JWT token securely (use secure storage)
- Include token in all book-related requests
- Handle token expiration gracefully
- Implement automatic logout on 401 responses

### **2. Error Handling**
- Always check the `success` field in responses
- Display user-friendly error messages from `error.message`
- Handle network errors and timeouts
- Implement retry logic for transient failures

### **3. Pagination**
- Use pagination for book catalog to avoid loading too many books
- Implement infinite scroll or "Load More" functionality
- Track current page and total pages from pagination metadata

### **4. Data Validation**
- Validate all user inputs before sending to API
- Handle required vs optional fields appropriately
- Format dates in ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)

### **5. Offline Handling**
- Cache book catalog data for offline browsing
- Queue user actions when offline and sync when online
- Show appropriate offline indicators

---

## 🧪 **Testing Checklist**

### **Authentication Testing**
- [ ] Login with valid credentials
- [ ] Login with invalid credentials
- [ ] Token expiration handling
- [ ] Get current user info with valid token
- [ ] Get current user info with invalid token

### **Book Catalog Testing**
- [ ] Load book catalog with default parameters
- [ ] Search books by title
- [ ] Search books by author
- [ ] Filter by availability
- [ ] Sort by different fields
- [ ] Pagination (next/previous pages)
- [ ] Get specific book details

### **User Books Testing**
- [ ] View user's borrowed books
- [ ] View user's returned books
- [ ] View user's overdue books
- [ ] Filter by status
- [ ] Include history toggle

### **Book Actions Testing**
- [ ] Borrow a book successfully
- [ ] Try to borrow when user has overdue books
- [ ] Try to borrow when at limit
- [ ] Try to borrow unavailable book
- [ ] Return a book successfully
- [ ] Return a book with condition notes
- [ ] Renew a book successfully
- [ ] Try to renew overdue book
- [ ] Try to renew at limit
- [ ] Report lost book
- [ ] Report damaged book

### **Error Handling Testing**
- [ ] Network timeout scenarios
- [ ] Invalid API responses
- [ ] Server error responses
- [ ] Malformed request data

---

## 📞 **Support & Troubleshooting**

### **Common Issues**

**1. 401 Unauthorized Errors**
- Check if token is included in Authorization header
- Verify token format: `Bearer {token}`
- Ensure token hasn't expired
- Try logging in again to get a fresh token

**2. 400 Bad Request Errors**
- Validate all required fields are provided
- Check data types (strings, numbers, dates)
- Ensure date formats are ISO 8601
- Verify enum values match expected options

**3. 404 Not Found Errors**
- Verify the endpoint URL is correct
- Check if the resource ID exists
- Ensure user has permission to access the resource

**4. Network Errors**
- Check internet connectivity
- Verify the base URL is accessible
- Implement retry logic with exponential backoff
- Show appropriate offline indicators

### **Debugging Tips**
1. Log all API requests and responses
2. Use browser dev tools or network inspector
3. Check server logs for detailed error information
4. Test with Postman or similar tools first
5. Verify request headers and body format

### **Contact Information**
For backend-related issues, contact the backend development team with:
- Error message and code
- Request details (URL, headers, body)
- User ID and timestamp
- Steps to reproduce the issue

---

## 🎯 **Success Criteria**

The integration is successful when:
- [ ] Users can log in and receive authentication tokens
- [ ] Book catalog loads with search and filtering
- [ ] Users can view their borrowed books
- [ ] Users can borrow, return, renew, and report books
- [ ] All operations update in real-time
- [ ] Error handling works properly
- [ ] Performance is acceptable (< 2s response time)
- [ ] Offline functionality works as expected

---

**Last Updated:** January 15, 2024  
**Version:** 1.0  
**Backend Status:** ✅ Production Ready
