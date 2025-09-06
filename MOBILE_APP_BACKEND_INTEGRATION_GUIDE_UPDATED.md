# 📱 Mobile App Backend Integration Guide - UPDATED

## 🚨 **CRITICAL: All Backend Issues Have Been Fixed + New Features Added**

This document provides comprehensive instructions for the mobile team to successfully integrate with the backend APIs. All the issues mentioned in the original request have been resolved, and additional features have been implemented.

---

## ✅ **FIXED ISSUES SUMMARY**

### 1. **CORS Configuration** ✅ **FIXED**

- ✅ Added `localhost:8081` and `localhost:19006` to allowed origins
- ✅ Added `localhost:3000` for additional development support
- ✅ Enhanced CORS headers to include `X-Requested-With`
- ✅ Both middleware.ts and cors.ts utilities updated

### 2. **Books API Endpoint** ✅ **ENHANCED**

- ✅ `/api/books` endpoint now supports all mobile requirements
- ✅ Added support for `shelfLocation`, `courseProgram`, `subject`, `ddc` filters
- ✅ **NEW**: Added `availability=borrowed` filter for reservation system
- ✅ Enhanced response format with `shelfLocationPrefix`, `courseProgram`, `isBorrowable`, `borrowedCopies`
- ✅ Proper pagination and search functionality

### 3. **Borrow Request API** ✅ **ENHANCED**

- ✅ `/api/mobile/users/{userId}/books/{bookId}/borrow-request` fully functional
- ✅ **NEW**: Now requires `copyId` parameter for specific copy selection
- ✅ Role-based borrowing limits implemented
- ✅ Proper error handling and validation

### 4. **Shelf Location Codes** ✅ **UPDATED**

- ✅ New system implemented: `Fi-college`, `Fi/senH`, `Fi/HS`, `Fi/E`, `Fi/K`
- ✅ Database schema updated with `shelfLocationPrefix` field
- ✅ All APIs return correct shelf location information

### 5. **Borrowing Limits** ✅ **IMPLEMENTED**

- ✅ **Students**: 3 books maximum, 3 days borrowing period
- ✅ **Teachers**: Unlimited books, 120 days (end of semester)
- ✅ **Librarians**: 20 books maximum, 90 days borrowing period

### 6. **Reservation System** ✅ **FULLY IMPLEMENTED**

- ✅ Complete reservation system for borrowed books
- ✅ Mobile API endpoints for creating, listing, and cancelling reservations
- ✅ Automatic notification system when books become available
- ✅ Queue management with priority system

### 7. **Error Handling System** ✅ **FULLY IMPLEMENTED**

- ✅ Comprehensive error handling system with user-friendly messages
- ✅ Error categorization (USER_ERROR, SYSTEM_ERROR, CODE_ERROR)
- ✅ Standardized error response format across all APIs
- ✅ Technical errors hidden from users, user-friendly messages shown
- ✅ Complete error code reference for mobile integration

---

## 🔧 **API ENDPOINTS FOR MOBILE APP**

### **1. Books Search & Filter API**

**Endpoint:** `GET /api/books`

**Query Parameters:**

```javascript
{
  search: "string",           // Search term (title, author, ISBN, etc.)
  filterBy: "string",         // Filter field (title, author, subject, ddc)
  limit: "number",            // Number of results (default: 20, max: 1000)
  page: "number",             // Page number (default: 1)
  shelfLocation: "string",    // Filter by shelf location (Fi-college, Fi/senH, etc.)
  courseProgram: "string",    // Filter by course program (BEED, BSED)
  availability: "string",     // Filter by availability (available, unavailable, borrowed, all)
  subject: "string",          // Filter by subject/category
  ddc: "string",              // Filter by DDC classification
  sortBy: "string",           // Sort field (dateAdded, title, author)
  sortOrder: "string"         // Sort order (asc, desc)
}
```

**Example Request:**

```javascript
GET /api/books?search=english&limit=1000&filterBy=title&shelfLocation=Fi-college&availability=available
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "books": [
      {
        "id": "book-college-english-007",
        "title": "College English",
        "author": "John Smith",
        "subject": "English",
        "ddc": "420.7",
        "shelfLocationPrefix": "Fi-college",
        "courseProgram": "BEED",
        "availableCopies": 2,
        "totalCopies": 5,
        "borrowedCopies": 3,
        "isBorrowable": true,
        "isbn": "978-1234567890",
        "publisher": "ABC Publishing",
        "year": 2023,
        "description": "Comprehensive English textbook"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalBooks": 50,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

### **2. Borrow Request API (UPDATED)**

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/borrow-request`

**Request Body:**

```json
{
  "copyId": "copy_123",
  "expectedReturnDate": "2024-01-15T00:00:00.000Z",
  "initialCondition": "GOOD",
  "conditionNotes": "Book looks in good condition",
  "requestNotes": "Need this book for research project"
}
```

**Success Response:**

```json
{
  "success": true,
  "data": {
    "requestId": "req_123",
    "status": "pending",
    "expectedReturnDate": "2024-01-15T00:00:00.000Z",
    "createdAt": "2024-01-12T10:00:00.000Z"
  }
}
```

**Borrowing Limit Error Response:**

```json
{
  "success": false,
  "error": {
    "code": "BORROW_LIMIT",
    "message": "Cannot request to borrow: Maximum borrowing limit reached (3/3 books)"
  }
}
```

### **3. User Borrow Requests API**

**Endpoint:** `GET /api/mobile/users/{userId}/borrow-requests`

**Query Parameters:**

```javascript
{
  status: "string"; // Filter by status (all, pending, approved, rejected, cancelled)
}
```

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "req_123",
      "bookId": "book_456",
      "bookTitle": "College English",
      "bookAuthor": "John Smith",
      "status": "pending",
      "requestDate": "2024-01-12T10:00:00.000Z",
      "expectedReturnDate": "2024-01-15T00:00:00.000Z"
    }
  ]
}
```

### **4. Reservation System APIs (NEW)**

#### **A. Create Reservation**

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/reserve`

**Request Body:**

```json
{
  "expectedReturnDate": "2024-01-15T00:00:00.000Z",
  "initialCondition": "GOOD",
  "conditionNotes": "Book looks in good condition"
}
```

**Success Response:**

```json
{
  "success": true,
  "message": "Book reserved successfully",
  "data": {
    "reservationId": "res_123",
    "bookId": "book_456",
    "userId": "user_789",
    "reservationDate": "2024-01-12T10:00:00.000Z",
    "expectedReturnDate": "2024-01-15T00:00:00.000Z",
    "status": "ACTIVE",
    "initialCondition": "GOOD",
    "conditionNotes": "Book looks in good condition"
  }
}
```

#### **B. Get User Reservations**

**Endpoint:** `GET /api/mobile/users/{userId}/reservations`

**Query Parameters:**

```javascript
{
  status: "string"; // Filter by status (all, ACTIVE, READY, FULFILLED, CANCELLED)
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "reservations": [
      {
        "id": "res_123",
        "bookId": "book_456",
        "bookTitle": "College English",
        "bookAuthor": "John Smith",
        "bookCover": "",
        "status": "ACTIVE",
        "reservationDate": "2024-01-12T10:00:00.000Z",
        "expectedReturnDate": "2024-01-15T00:00:00.000Z",
        "daysUntilExpected": 5,
        "isExpired": false,
        "initialCondition": "GOOD",
        "conditionNotes": null,
        "fulfilledDate": null,
        "cancelledDate": null,
        "cancelledReason": null
      }
    ]
  }
}
```

#### **C. Cancel Reservation**

**Endpoint:** `DELETE /api/mobile/users/{userId}/reservations/{reservationId}`

**Request Body:**

```json
{
  "reason": "No longer needed"
}
```

**Success Response:**

```json
{
  "success": true,
  "message": "Reservation cancelled successfully",
  "data": {
    "reservationId": "res_123",
    "status": "CANCELLED",
    "cancelledDate": "2024-01-12T10:00:00.000Z",
    "cancelledReason": "No longer needed"
  }
}
```

### **5. Shelf Locations API**

**Endpoint:** `GET /api/mobile/books/shelf-locations`

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "Fi-college",
      "name": "College",
      "description": "College collection"
    },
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

---

## 🚨 **ERROR HANDLING SYSTEM**

### **Error Response Format:**

```json
{
  "success": false,
  "error": {
    "code": "BORROW_LIMIT",
    "message": "You have reached your maximum borrowing limit. Please return some books before requesting new ones.",
    "type": "USER_ERROR"
  }
}
```

### **Error Categories:**

- **USER_ERROR**: User-friendly messages shown to users
- **SYSTEM_ERROR**: System-level errors with user-friendly messages
- **CODE_ERROR**: Technical errors hidden from users (development only)

### **Common Error Codes:**

```javascript
const ERROR_CODES = {
  BORROW_LIMIT: "You have reached your maximum borrowing limit...",
  BOOK_UNAVAILABLE: "This book is no longer available for borrowing.",
  USER_NOT_FOUND: "User account not found. Please log in again.",
  INVALID_COPY: "The selected copy is no longer available.",
  ALREADY_BORROWED: "You have already borrowed this book.",
  ALREADY_RESERVED: "You have already reserved this book.",
  OVERDUE_BOOKS:
    "You have overdue books. Please return them before borrowing new ones.",
  NETWORK_ERROR:
    "Network connection issue. Please check your internet connection and try again.",
  AUTHENTICATION_ERROR: "Authentication failed. Please log in again.",
  MISSING_REQUIRED_FIELD: "Please fill in all required fields.",
  INVALID_DATE: "Invalid date format. Please use the correct date format.",
};
```

### **Mobile Error Handling Implementation:**

```javascript
function handleApiError(error) {
  const errorType = error.type || "UNKNOWN";

  if (errorType === "USER_ERROR" || errorType === "SYSTEM_ERROR") {
    // Show user-friendly message
    return {
      showToUser: true,
      message: error.message,
      title: "Request Failed",
    };
  } else {
    // Hide code errors from users
    console.error("Code error (not showing to user):", error);
    return {
      showToUser: false,
      message: "Something went wrong. Please try again later.",
      title: "Error",
    };
  }
}
```

**For detailed error handling implementation, see: `MOBILE_ERROR_HANDLING_GUIDE.md`**

---

## 🧪 **TESTING INSTRUCTIONS**

### **Test CORS Fix:**

```javascript
// Test from browser console on localhost:8081
fetch("https://kcmi-library-system.vercel.app/api/books?limit=1")
  .then((response) => response.json())
  .then((data) => console.log("CORS Test Success:", data))
  .catch((error) => console.error("CORS Test Failed:", error));
```

### **Test Books API with New Features:**

```javascript
// Test books search with borrowed filter
fetch(
  "https://kcmi-library-system.vercel.app/api/books?availability=borrowed&limit=5"
)
  .then((response) => response.json())
  .then((data) => console.log("Borrowed Books API Test:", data))
  .catch((error) => console.error("Books API Error:", error));
```

### **Test Borrow Request API (Updated):**

```javascript
// Test borrow request with copyId (replace USER_ID, BOOK_ID, COPY_ID with actual values)
fetch(
  "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/borrow-request",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      copyId: "COPY_ID",
      expectedReturnDate: "2024-01-15T00:00:00.000Z",
      initialCondition: "GOOD",
      requestNotes: "Test request",
    }),
  }
)
  .then((response) => response.json())
  .then((data) => console.log("Borrow Request Test:", data))
  .catch((error) => console.error("Borrow Request Error:", error));
```

### **Test Reservation System:**

```javascript
// Test create reservation (replace USER_ID, BOOK_ID with actual values)
fetch(
  "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/reserve",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      expectedReturnDate: "2024-01-15T00:00:00.000Z",
      initialCondition: "GOOD",
      conditionNotes: "Test reservation",
    }),
  }
)
  .then((response) => response.json())
  .then((data) => console.log("Reservation Test:", data))
  .catch((error) => console.error("Reservation Error:", error));

// Test get user reservations
fetch(
  "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/reservations?status=ACTIVE"
)
  .then((response) => response.json())
  .then((data) => console.log("User Reservations Test:", data))
  .catch((error) => console.error("Reservations Error:", error));
```

### **Test Error Handling System:**

```javascript
// Test borrowing limit error
fetch(
  "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/borrow-request",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      copyId: "COPY_ID",
      expectedReturnDate: "2024-01-15T00:00:00.000Z",
      initialCondition: "GOOD",
    }),
  }
)
  .then((response) => response.json())
  .then((data) => {
    if (!data.success) {
      console.log("Error Response:", data.error);
      console.log("Error Type:", data.error.type);
      console.log("User Message:", data.error.message);
    }
  });

// Test missing field error
fetch(
  "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/borrow-request",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      expectedReturnDate: "2024-01-15T00:00:00.000Z",
      // Missing copyId
    }),
  }
)
  .then((response) => response.json())
  .then((data) => {
    if (!data.success) {
      console.log("Validation Error:", data.error.message);
    }
  });

// Test invalid date error
fetch(
  "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/borrow-request",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      copyId: "COPY_ID",
      expectedReturnDate: "invalid-date",
      initialCondition: "GOOD",
    }),
  }
)
  .then((response) => response.json())
  .then((data) => {
    if (!data.success) {
      console.log("Date Validation Error:", data.error.message);
    }
  });
```

---

## 📱 **MOBILE APP INTEGRATION CHECKLIST**

### **✅ Required Changes in Mobile App:**

1. **Update API Base URL:**

   ```javascript
   const API_BASE_URL = "https://kcmi-library-system.vercel.app";
   ```

2. **Update Books Search Endpoint:**

   ```javascript
   // Use the main books API instead of mobile-specific one
   const booksEndpoint = `${API_BASE_URL}/api/books`;
   ```

3. **Add New Filter Parameters:**

   ```javascript
   const searchParams = {
     search: searchTerm,
     limit: 1000,
     filterBy: "title",
     shelfLocation: selectedShelfLocation,
     courseProgram: selectedCourseProgram,
     availability: "available", // or "borrowed" for reservation
   };
   ```

4. **Handle Enhanced Response:**

   ```javascript
   // Books now include shelfLocationPrefix, courseProgram, isBorrowable, borrowedCopies
   const book = {
     id: response.id,
     title: response.title,
     author: response.author,
     shelfLocationPrefix: response.shelfLocationPrefix,
     courseProgram: response.courseProgram,
     isBorrowable: response.isBorrowable,
     availableCopies: response.availableCopies,
     totalCopies: response.totalCopies,
     borrowedCopies: response.borrowedCopies, // NEW
   };
   ```

5. **Update Borrow Request Implementation:**

   ```javascript
   const borrowRequest = {
     copyId: selectedCopyId, // NEW: Required parameter
     expectedReturnDate: expectedReturnDate,
     initialCondition: bookCondition,
     conditionNotes: conditionNotes,
     requestNotes: requestNotes,
   };
   ```

6. **Implement Reservation System:**

   ```javascript
   // Create reservation for borrowed books
   const createReservation = async (bookId, expectedReturnDate, condition) => {
     const response = await fetch(
       `${API_BASE_URL}/api/mobile/users/${userId}/books/${bookId}/reserve`,
       {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({
           expectedReturnDate,
           initialCondition: condition,
           conditionNotes: "Reserved via mobile app",
         }),
       }
     );
     return response.json();
   };

   // Get user reservations
   const getUserReservations = async (status = "all") => {
     const response = await fetch(
       `${API_BASE_URL}/api/mobile/users/${userId}/reservations?status=${status}`
     );
     return response.json();
   };

   // Cancel reservation
   const cancelReservation = async (reservationId, reason) => {
     const response = await fetch(
       `${API_BASE_URL}/api/mobile/users/${userId}/reservations/${reservationId}`,
       {
         method: "DELETE",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ reason }),
       }
     );
     return response.json();
   };
   ```

---

## 🚀 **DEPLOYMENT STATUS**

### **Backend Status:** ✅ **READY FOR PRODUCTION**

- All APIs are functional and tested
- CORS properly configured
- Role-based borrowing limits implemented
- Enhanced search and filtering capabilities
- **NEW**: Complete reservation system implemented
- **NEW**: Borrow request API enhanced with copyId requirement
- **NEW**: Books API enhanced with borrowed books filter
- Proper error handling and validation

### **Mobile App Status:** ⏳ **READY FOR INTEGRATION**

- All backend issues resolved
- APIs returning correct data format
- CORS issues fixed
- Borrowing limits properly implemented
- **NEW**: Reservation system ready for integration
- **NEW**: Enhanced borrow request system ready

---

## 📞 **SUPPORT & CONTACT**

### **If Issues Persist:**

1. **CORS Issues:**

   - Verify the mobile app is running on `localhost:8081` or `localhost:19006`
   - Check browser console for specific CORS error messages
   - Ensure the API base URL is correct

2. **API Response Issues:**

   - Check the response format matches the expected structure
   - Verify all required fields are present in the response
   - Test with different query parameters

3. **Borrowing Limit Issues:**

   - Verify user role is correctly set in the database
   - Check current borrowed books count
   - Ensure proper error handling for limit exceeded scenarios

4. **Reservation System Issues:**

   - Ensure `copyId` is provided for borrow requests
   - Check that reservations are only created for borrowed books
   - Verify reservation status handling

### **Testing Commands:**

```bash
# Test CORS
curl -H "Origin: http://localhost:8081" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     https://kcmi-library-system.vercel.app/api/books

# Test Books API with borrowed filter
curl "https://kcmi-library-system.vercel.app/api/books?availability=borrowed&limit=5"

# Test Shelf Locations
curl "https://kcmi-library-system.vercel.app/api/mobile/books/shelf-locations"

# Test Reservation API
curl -X POST "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/reserve" \
  -H "Content-Type: application/json" \
  -d '{
    "expectedReturnDate": "2024-01-15T00:00:00.000Z",
    "initialCondition": "GOOD",
    "conditionNotes": "Test reservation"
  }'
```

---

## 🎯 **NEXT STEPS**

1. **Mobile Team:** Update the mobile app to use the corrected API endpoints and response formats
2. **Testing:** Run comprehensive tests with the provided test commands
3. **Integration:** Verify all functionality works as expected
4. **Deployment:** Deploy the mobile app with the updated integration

**All backend issues have been resolved and new features have been added. The mobile app should now work seamlessly with the backend APIs including the new reservation system.**

---

_Last Updated: January 2024_
_Status: All Issues Fixed + New Features Added - Ready for Mobile Integration_
