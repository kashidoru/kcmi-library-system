# 📱 Mobile API Quick Reference

## 🔗 **Base URL**

```
https://kcmi-library-system.vercel.app
```

## 🔐 **Authentication**

All API requests require Bearer token authentication:

```javascript
headers: {
  'Authorization': `Bearer ${userToken}`,
  'Content-Type': 'application/json'
}
```

---

## 📚 **Book Catalog APIs**

### **Get All Books**

```http
GET /api/mobile/books
```

**Query Parameters:**

- `search` - Search term (title, author, ISBN, etc.)
- `category` - Filter by category
- `availability` - Filter by availability (available, unavailable, all)
- `shelfLocationPrefix` - Filter by shelf location (Fi, Fi/HS, Fi/E, Fi/K, Fi/senH)
- `courseProgram` - Filter by course program (BEED, BSED)
- `borrowable` - Filter by borrowable status (true, false)
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "book_123",
      "title": "The Great Gatsby",
      "author": "F. Scott Fitzgerald",
      "category": "Fiction",
      "subject": "Fiction",
      "isbn": "9780743273565",
      "year": 1925,
      "totalCopies": 3,
      "availableCopies": 2,
      "shelfLocationPrefix": "Fi/HS",
      "courseProgram": "BEED",
      "isBorrowable": true,
      "callNumber": "GAT-001",
      "ddc": "813.52",
      "shelfLocation": "A-1-01",
      "coverImage": ""
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

### **Get Book Details**

```http
GET /api/mobile/books/{bookId}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "id": "book_123",
    "title": "The Great Gatsby",
    "author": "F. Scott Fitzgerald",
    "category": "Fiction",
    "subject": "Fiction",
    "isbn": "9780743273565",
    "year": 1925,
    "publisher": "Scribner",
    "edition": "1st Edition",
    "ddc": "813.52",
    "callNumber": "GAT-001",
    "shelfLocation": "A-1-01",
    "shelfLocationPrefix": "Fi/HS",
    "courseProgram": "BEED",
    "isBorrowable": true,
    "pages": 180,
    "totalCopies": 3,
    "availableCopies": 2,
    "copies": [
      {
        "id": "copy_1",
        "copyNumber": 1,
        "condition": "EXCELLENT",
        "status": "AVAILABLE",
        "location": "A-1-01"
      }
    ]
  }
}
```

### **Search Books**

```http
GET /api/mobile/books/search?q={searchTerm}
```

### **Get Shelf Locations**

```http
GET /api/mobile/books/shelf-locations
```

**Response:**

```json
{
  "success": true,
  "data": [
    { "id": "Fi", "name": "College", "description": "College collection" },
    {
      "id": "Fi/senH",
      "name": "Senior High School",
      "description": "Senior High School collection"
    },
    {
      "id": "Fi/HS",
      "name": "High School",
      "description": "High School collection"
    },
    {
      "id": "Fi/E",
      "name": "Elementary",
      "description": "Elementary collection"
    },
    {
      "id": "Fi/K",
      "name": "Kindergarten",
      "description": "Kindergarten collection"
    }
  ]
}
```

### **Get Course Programs**

```http
GET /api/mobile/books/course-programs
```

**Response:**

```json
{
  "success": true,
  "data": [
    { "id": "BEED", "name": "Bachelor of Elementary Education" },
    { "id": "BSED", "name": "Bachelor of Secondary Education" }
  ]
}
```

---

## 📋 **Reservation APIs**

### **Create Reservation**

```http
POST /api/mobile/users/{userId}/books/{bookId}/reserve
```

**Request Body:**

```json
{
  "expectedReturnDate": "2024-01-15T00:00:00.000Z",
  "initialCondition": "EXCELLENT",
  "conditionNotes": "Requested via mobile app"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Book reserved successfully",
  "data": {
    "reservationId": "res_1234567890_abc123",
    "bookId": "book_123",
    "userId": "user_456",
    "reservationDate": "2024-01-01T00:00:00.000Z",
    "expectedReturnDate": "2024-01-15T00:00:00.000Z",
    "status": "ACTIVE",
    "initialCondition": "EXCELLENT",
    "conditionNotes": "Requested via mobile app"
  }
}
```

### **Get User Reservations**

```http
GET /api/mobile/users/{userId}/reservations
```

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "res_1234567890_abc123",
      "bookId": "book_123",
      "userId": "user_456",
      "reservationDate": "2024-01-01T00:00:00.000Z",
      "expectedReturnDate": "2024-01-15T00:00:00.000Z",
      "status": "ACTIVE",
      "initialCondition": "EXCELLENT",
      "conditionNotes": "Requested via mobile app",
      "book": {
        "id": "book_123",
        "title": "The Great Gatsby",
        "author": "F. Scott Fitzgerald",
        "isbn": "9780743273565"
      }
    }
  ]
}
```

### **Cancel Reservation**

```http
DELETE /api/mobile/users/{userId}/reservations/{reservationId}
```

**Response:**

```json
{
  "success": true,
  "message": "Reservation cancelled successfully"
}
```

---

## 📢 **Reporting APIs**

### **Report Lost/Damaged Book**

```http
POST /api/mobile/users/{userId}/books/{bookId}/report
```

**Request Body:**

```json
{
  "reportType": "LOST",
  "description": "Book was lost during commute",
  "reportDate": "2024-01-01T00:00:00.000Z"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "reportId": "report_1234567890_abc123",
    "bookId": "book_123",
    "reportType": "LOST",
    "description": "Book was lost during commute",
    "status": "PENDING",
    "reportDate": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## 👨‍🏫 **Teacher Request APIs**

### **Submit Book Request**

```http
POST /api/book-requests
```

**Request Body:**

```json
{
  "title": "Advanced Mathematics",
  "author": "John Smith",
  "reason": "Needed for advanced calculus course",
  "priority": "HIGH",
  "requestDate": "2024-01-01T00:00:00.000Z",
  "status": "PENDING"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Book request submitted successfully",
  "data": {
    "id": "req_1234567890_abc123",
    "title": "Advanced Mathematics",
    "author": "John Smith",
    "reason": "Needed for advanced calculus course",
    "priority": "HIGH",
    "requestDate": "2024-01-01T00:00:00.000Z",
    "status": "PENDING"
  }
}
```

---

## 🔔 **Notification APIs**

### **Send Overdue Notification**

```http
POST /api/overdue-transactions/{transactionId}/notify
```

**Response:**

```json
{
  "success": true,
  "message": "Notification sent successfully"
}
```

### **Check Notification Status**

```http
GET /api/overdue-transactions/{transactionId}/notification-status
```

**Response:**

```json
{
  "success": true,
  "data": {
    "transactionId": "trans_123",
    "lastNotification": "2024-01-01T00:00:00.000Z",
    "notificationCount": 1,
    "canNotify": false,
    "cooldownUntil": "2024-01-02T00:00:00.000Z"
  }
}
```

---

## 👤 **User APIs**

### **Get User Profile**

```http
GET /api/mobile/users/{userId}/profile
```

### **Get User Dashboard Stats**

```http
GET /api/mobile/users/{userId}/dashboard-stats
```

### **Get User Recent Activity**

```http
GET /api/mobile/users/{userId}/recent-activity
```

---

## ❌ **Error Responses**

All APIs return consistent error responses:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message"
  }
}
```

**Common Error Codes:**

- `USER_NOT_FOUND` - User doesn't exist
- `BOOK_NOT_FOUND` - Book doesn't exist
- `DUPLICATE_RESERVATION` - User already has reservation for this book
- `OVERDUE_BOOKS` - User has overdue books
- `ALREADY_BORROWED` - User already has this book borrowed
- `BOOK_AVAILABLE` - Book has available copies (no reservation needed)
- `INVALID_CONDITION_VALUE` - Invalid condition value
- `MISSING_REQUIRED_FIELD` - Required field missing
- `INTERNAL_ERROR` - Server error

---

## 🧪 **Testing Examples**

### **JavaScript/Fetch Examples**

```javascript
// Get books with filters
const response = await fetch(
  "/api/mobile/books?search=gatsby&availability=available&page=1&limit=10",
  {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);

// Create reservation
const reservation = await fetch(
  `/api/mobile/users/${userId}/books/${bookId}/reserve`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      expectedReturnDate: new Date(
        Date.now() + 3 * 24 * 60 * 60 * 1000
      ).toISOString(),
      initialCondition: "EXCELLENT",
      conditionNotes: "Requested via mobile app",
    }),
  }
);

// Report lost book
const report = await fetch(
  `/api/mobile/users/${userId}/books/${bookId}/report`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reportType: "LOST",
      description: "Book was lost during commute",
      reportDate: new Date().toISOString(),
    }),
  }
);
```

---

## 📱 **Mobile-Specific Notes**

1. **Authentication**: Always include Bearer token in headers
2. **Error Handling**: Check `response.ok` before processing data
3. **Loading States**: Implement proper loading indicators
4. **Offline Handling**: Cache critical data for offline access
5. **Pagination**: Use page/limit parameters for large datasets
6. **Real-time Updates**: Consider implementing WebSocket for real-time notifications

---

## 🔧 **Development Tips**

1. **Test with Postman/Insomnia** before implementing in mobile app
2. **Check console logs** for debugging information
3. **Validate request bodies** match the expected format
4. **Handle network errors** gracefully
5. **Implement retry logic** for failed requests
6. **Use proper HTTP status codes** for error handling

**All APIs are ready and tested! 🚀**
