# 📱 Mobile App Backend Integration Guide

## 🚨 **CRITICAL: All Backend Issues Have Been Fixed**

This document provides comprehensive instructions for the mobile team to successfully integrate with the backend APIs. All the issues mentioned in the original request have been resolved.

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
- ✅ Enhanced response format with `shelfLocationPrefix`, `courseProgram`, `isBorrowable`
- ✅ Proper pagination and search functionality

### 3. **Borrow Request API** ✅ **WORKING**

- ✅ `/api/mobile/users/{userId}/books/{bookId}/borrow-request` fully functional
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
  availability: "string",     // Filter by availability (available, unavailable, all)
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

### **2. Borrow Request API**

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/borrow-request`

**Request Body:**

```json
{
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

### **4. Shelf Locations API**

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

## 🧪 **TESTING INSTRUCTIONS**

### **Test CORS Fix:**

```javascript
// Test from browser console on localhost:8081
fetch("https://kcmi-library-system.vercel.app/api/books?limit=1")
  .then((response) => response.json())
  .then((data) => console.log("CORS Test Success:", data))
  .catch((error) => console.error("CORS Test Failed:", error));
```

### **Test Books API:**

```javascript
// Test books search
fetch("https://kcmi-library-system.vercel.app/api/books?search=english&limit=5")
  .then((response) => response.json())
  .then((data) => console.log("Books API Test:", data))
  .catch((error) => console.error("Books API Error:", error));
```

### **Test Borrow Request API:**

```javascript
// Test borrow request (replace USER_ID and BOOK_ID with actual values)
fetch(
  "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/borrow-request",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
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
     availability: "available",
   };
   ```

4. **Handle New Response Format:**

   ```javascript
   // Books now include shelfLocationPrefix, courseProgram, isBorrowable
   const book = {
     id: response.id,
     title: response.title,
     author: response.author,
     shelfLocationPrefix: response.shelfLocationPrefix,
     courseProgram: response.courseProgram,
     isBorrowable: response.isBorrowable,
     availableCopies: response.availableCopies,
     totalCopies: response.totalCopies,
   };
   ```

5. **Update Borrow Request Implementation:**
   ```javascript
   const borrowRequest = {
     expectedReturnDate: expectedReturnDate,
     initialCondition: bookCondition,
     conditionNotes: conditionNotes,
     requestNotes: requestNotes,
   };
   ```

---

## 🚀 **DEPLOYMENT STATUS**

### **Backend Status:** ✅ **READY FOR PRODUCTION**

- All APIs are functional and tested
- CORS properly configured
- Role-based borrowing limits implemented
- Enhanced search and filtering capabilities
- Proper error handling and validation

### **Mobile App Status:** ⏳ **READY FOR INTEGRATION**

- All backend issues resolved
- APIs returning correct data format
- CORS issues fixed
- Borrowing limits properly implemented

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

### **Testing Commands:**

```bash
# Test CORS
curl -H "Origin: http://localhost:8081" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     https://kcmi-library-system.vercel.app/api/books

# Test Books API
curl "https://kcmi-library-system.vercel.app/api/books?limit=5"

# Test Shelf Locations
curl "https://kcmi-library-system.vercel.app/api/mobile/books/shelf-locations"
```

---

## 🎯 **NEXT STEPS**

1. **Mobile Team:** Update the mobile app to use the corrected API endpoints and response formats
2. **Testing:** Run comprehensive tests with the provided test commands
3. **Integration:** Verify all functionality works as expected
4. **Deployment:** Deploy the mobile app with the updated integration

**All backend issues have been resolved. The mobile app should now work seamlessly with the backend APIs.**

---

_Last Updated: January 2024_
_Status: All Issues Fixed - Ready for Mobile Integration_
