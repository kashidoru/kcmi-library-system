# 📱 Mobile API Documentation - Book Copy Availability System

## 🎯 Overview

This document describes the mobile API endpoints that implement the book copy availability system as specified in the frontend dev instructions. The system provides copy-level availability information instead of treating availability as a single property for the entire book.

## 🔧 API Endpoints

### 1. 📚 Book Catalog - `GET /api/mobile/books`

Returns a list of books with aggregated copy availability information.

#### Query Parameters:

- `search` (optional): Search query for title, author, ISBN, category, etc.
- `category` (optional): Filter by book category
- `availability` (optional): Filter by availability (`available`, `unavailable`, `all`)
- `page` (optional): Page number for pagination (default: 1)
- `limit` (optional): Items per page (default: 20)

#### Response Format:

```json
{
  "success": true,
  "data": [
    {
      "id": "book_001",
      "title": "Mathematics 101",
      "author": "John Doe",
      "category": "Mathematics",
      "isbn": "978-1234567890",
      "year": "2023",
      "totalCopies": 3,
      "availableCopies": 2,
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

#### Features:

- ✅ Shows total copies vs. available copies count
- ✅ No individual copy details in catalog view (only aggregated counts)
- ✅ Search across multiple fields
- ✅ Category and availability filtering
- ✅ Pagination support

### 2. 🔍 Book Details - `GET /api/mobile/books/{id}`

Returns detailed information about a specific book including individual copy statuses.

#### Response Format:

```json
{
  "success": true,
  "data": {
    "id": "book_001",
    "title": "Mathematics 101",
    "author": "John Doe",
    "category": "Mathematics",
    "isbn": "978-1234567890",
    "year": "2023",
    "publisher": "Math Publishers",
    "edition": "1st",
    "ddcClassification": "510.1",
    "callNumber": "MATH 101",
    "shelfLocation": "Shelf A-1",
    "pages": 300,
    "description": "Introduction to mathematics...",
    "totalCopies": 3,
    "availableCopies": 2,
    "coverImage": "",
    "copies": [
      {
        "id": "copy_001",
        "copyNumber": 1,
        "status": "available",
        "location": "Shelf A-1-01",
        "condition": "good"
      },
      {
        "id": "copy_002",
        "copyNumber": 2,
        "status": "borrowed",
        "location": "Shelf A-1-02",
        "condition": "excellent",
        "borrowedBy": {
          "id": "user123",
          "name": "John Smith"
        },
        "dueDate": "2025-05-01T00:00:00Z"
      },
      {
        "id": "copy_003",
        "copyNumber": 3,
        "status": "available",
        "location": "Shelf A-1-03",
        "condition": "fair"
      }
    ]
  }
}
```

#### Features:

- ✅ Complete book information
- ✅ Individual copy details with status
- ✅ Borrower information for borrowed copies
- ✅ Due dates for borrowed copies
- ✅ Copy locations and conditions

### 3. 🔎 Book Search - `GET /api/mobile/books/search`

Advanced search functionality with copy availability filtering.

#### Query Parameters:

- `q` (required): Search query
- `category` (optional): Filter by category
- `availability` (optional): Filter by availability
- `page` (optional): Page number
- `limit` (optional): Items per page

#### Response Format:

```json
{
  "success": true,
  "data": [...],
  "pagination": {...},
  "searchInfo": {
    "query": "mathematics",
    "resultsFound": 25
  }
}
```

#### Features:

- ✅ Full-text search across multiple fields
- ✅ Availability-based filtering
- ✅ Results sorted by availability (available books first)
- ✅ Search statistics

### 4. 🏷️ Book Categories - `GET /api/mobile/books/categories`

Returns all available book categories for filtering.

#### Response Format:

```json
{
  "success": true,
  "data": ["Fiction", "Mathematics", "Science", "History", "Literature"]
}
```

### 5. 📊 Book Availability Status - `GET /api/mobile/books/availability`

Real-time availability information for specific books.

#### Query Parameters:

- `bookId` (optional): Book ID
- `isbn` (optional): Book ISBN

#### Response Format:

```json
{
  "success": true,
  "data": {
    "bookId": "book_001",
    "isbn": "978-1234567890",
    "title": "Mathematics 101",
    "author": "John Doe",
    "totalCopies": 3,
    "availableCopies": 2,
    "borrowedCopies": 1,
    "reservedCopies": 0,
    "damagedCopies": 0,
    "availabilityStatus": "available",
    "copyDetails": [...]
  }
}
```

#### Features:

- ✅ Real-time copy counts by status
- ✅ Detailed copy information
- ✅ Overall availability status

### 6. 📖 User Books - `GET /api/mobile/users/{id}/books`

Returns books borrowed by a specific user.

#### Query Parameters:

- `status` (optional): Filter by status (`borrowed`, `returned`, `overdue`, `all`)
- `includeHistory` (optional): Include returned books

#### Response Format:

```json
{
  "success": true,
  "data": {
    "borrowedBooks": [...],
    "returnedBooks": [...],
    "overdueBooks": [...]
  }
}
```

### 7. 🔄 Borrow Book - `POST /api/mobile/users/{id}/books/{bookId}/borrow`

Borrows a specific book copy for a user.

#### Request Body:

```json
{
  "expectedReturnDate": "2025-05-15T00:00:00Z"
}
```

#### Response Format:

```json
{
  "success": true,
  "data": {
    "id": "borrow_123",
    "bookId": "book_001",
    "bookTitle": "Mathematics 101",
    "bookAuthor": "John Doe",
    "borrowDate": "2025-04-15T10:00:00Z",
    "dueDate": "2025-05-15T00:00:00Z",
    "status": "borrowed"
  }
}
```

## 🗄️ Database Schema

The system uses the existing Prisma schema with the following key models:

### Book Model:

```prisma
model book {
  id                 String
  title              String
  author             String
  totalCopies        Int
  availableCopies    Int
  // ... other fields
  bookcopy           bookcopy[]
}
```

### Book Copy Model:

```prisma
model bookcopy {
  id                 String
  bookId             String
  copyNumber         Int
  condition          bookcopy_condition
  status             bookcopy_status
  location           String
  // ... other fields
  book               book
  borrowtransaction  borrowtransaction[]
}
```

### Borrow Transaction Model:

```prisma
model borrowtransaction {
  id                String
  userId            String
  bookId            String
  bookCopyId        String
  borrowDate        DateTime
  dueDate           DateTime
  returnDate        DateTime?
  // ... other fields
}
```

## 🔄 Copy Status Management

### Available Statuses:

- **AVAILABLE**: Copy can be borrowed
- **BORROWED**: Copy is currently borrowed
- **RESERVED**: Copy is reserved for a specific user
- **DAMAGED**: Copy is damaged and cannot be borrowed
- **LOST**: Copy is lost

### Status Transitions:

1. **Available → Borrowed**: When a user borrows the copy
2. **Borrowed → Available**: When the copy is returned
3. **Available → Reserved**: When a user reserves the copy
4. **Reserved → Available**: When reservation expires or is cancelled

## 🧮 Business Logic

### 1. Availability Calculation:

- `totalCopies`: Count of all non-lost copies
- `availableCopies`: Count of copies with status "AVAILABLE"
- Real-time calculation based on current copy statuses

### 2. Borrowing Rules:

- Users can only borrow available copies
- Copy status changes from "AVAILABLE" to "BORROWED"
- Book's `availableCopies` count decreases
- Borrowing transaction is created

### 3. Return Rules:

- Copy status changes from "BORROWED" to "AVAILABLE"
- Book's `availableCopies` count increases
- Return transaction is recorded

## 🔒 Security & Validation

### 1. User Authorization:

- User ID validation in borrow endpoints
- Status checks (ACTIVE users only)
- Borrowing limit enforcement (max 3 books)

### 2. Data Validation:

- Book existence validation
- Copy availability validation
- Overdue book checks
- Fine calculations

### 3. Error Handling:

- Comprehensive error codes
- User-friendly error messages
- Proper HTTP status codes

## 📱 Frontend Integration

### 1. Book Catalog Screen:

```javascript
// Show available copies count
<Text style={styles.availabilityText}>
  {book.availableCopies > 0
    ? `${book.availableCopies} copy${book.availableCopies === 1 ? '' : 'ies'} available`
    : 'No copies available'
  }
</Text>

// Show total copies info
<Text style={styles.copiesInfo}>
  Total copies: {book.totalCopies}
</Text>
```

### 2. Book Details Screen:

```javascript
// Show copy-level availability
<Text style={styles.copiesText}>
  {book.availableCopies} of {book.totalCopies} copies available
</Text>;

// Show individual copy statuses
{
  book.copies.map((copy, index) => (
    <View key={copy.id} style={styles.copyItem}>
      <Text style={styles.copyId}>Copy #{copy.copyNumber}</Text>
      <Text style={styles.copyStatus}>{copy.status}</Text>
      <Text style={styles.copyLocation}>{copy.location}</Text>
    </View>
  ));
}
```

### 3. Borrow Button Logic:

```javascript
{
  book.availableCopies > 0 ? (
    <TouchableOpacity onPress={handleBorrowBook}>
      <Text>📚 Borrow This Book</Text>
    </TouchableOpacity>
  ) : (
    <View style={styles.unavailableMessage}>
      <Text>This book is currently unavailable</Text>
      <Text>All copies are borrowed, reserved, or unavailable</Text>
    </View>
  );
}
```

## 🧪 Testing

### Test Scenarios:

1. **Multiple Copies Available**:

   - Book has 3 copies, 2 available, 1 borrowed
   - User sees "2 copies available"
   - User can borrow one available copy

2. **All Copies Borrowed**:

   - Book has 3 copies, all borrowed
   - User sees "No copies available"
   - Borrow button is disabled

3. **Copy Status Changes**:

   - Borrow copy → status changes to "borrowed"
   - Return copy → status changes to "available"
   - Damage copy → status changes to "damaged"

4. **Search and Filtering**:
   - Search by title, author, ISBN
   - Filter by category and availability
   - Pagination works correctly

## 🚀 Performance Considerations

### 1. Database Optimization:

- Proper indexing on frequently queried fields
- Efficient JOIN operations
- Pagination to limit result sets

### 2. Caching Strategy:

- Cache book catalog data
- Cache user borrowing status
- Real-time availability updates

### 3. Query Optimization:

- Selective field loading
- Efficient filtering
- Proper ordering

## 🔄 Future Enhancements

### 1. Reservation System:

- Allow users to reserve unavailable copies
- Automatic notification when copies become available
- Reservation expiry management

### 2. Advanced Search:

- Full-text search with relevance scoring
- Faceted search by multiple criteria
- Search suggestions and autocomplete

### 3. Real-time Updates:

- WebSocket integration for live availability updates
- Push notifications for due dates
- Live borrowing status updates

## 📞 Support & Troubleshooting

### Common Issues:

1. **Copy Status Not Updating**:

   - Check if copy status is properly updated in borrow/return operations
   - Verify database triggers and constraints

2. **Availability Counts Incorrect**:

   - Ensure `totalCopies` and `availableCopies` are calculated correctly
   - Check for lost/damaged copy handling

3. **Search Performance**:
   - Verify database indexes are properly set
   - Check query execution plans
   - Consider implementing search caching

### Debug Information:

- All API endpoints include comprehensive logging
- Error responses include detailed error codes
- Database queries are logged for debugging

## 🎯 Summary

This mobile API system provides:

✅ **Copy-level availability** instead of single book availability  
✅ **Real-time status updates** for all book copies  
✅ **Comprehensive search and filtering** capabilities  
✅ **Proper borrowing and return** logic  
✅ **User-friendly error handling** and validation  
✅ **Scalable architecture** for future enhancements

The system follows the frontend dev instructions exactly, providing accurate book availability information and enabling proper copy-level operations for mobile library applications. 🚀

---

## 📝 Reports Restricted to Borrowed Books (Mobile Flow)

Base URL: `https://kcmi-library-system.vercel.app`

### A) Fetch borrowed books only

- GET `/api/mobile/users/:userId/books?status=borrowed&includeHistory=false`
- Headers: `Authorization: Bearer <token>`, `Content-Type: application/json`
- Response (trimmed):

```json
{
  "success": true,
  "data": {
    "borrowedBooks": [
      {
        "id": "borrow_txn_123",
        "bookId": "book_123",
        "bookTitle": "The Great Gatsby",
        "bookAuthor": "F. Scott Fitzgerald",
        "borrowDate": "2025-04-10T09:00:00Z",
        "dueDate": "2025-04-24T09:00:00Z",
        "returnDate": null,
        "status": "borrowed"
      }
    ]
  }
}
```

### B) Report book (lost/damaged)

- POST `/api/mobile/users/:userId/books/:bookId/report`
- Headers: `Authorization: Bearer <token>`, `Content-Type: application/json`
- Body:

```json
{ "reportType": "LOST", "description": "optional reason" }
```

- Success:

```json
{ "success": true, "data": { "reportId": "rpt_123", "status": "PENDING" } }
```

- Forbidden (not borrower):

```json
{ "success": false, "message": "You can only report books you have borrowed." }
```

### Frontend usage

```ts
// Reports list
const res = await ApiService.getUserBooks(userId, {
  status: "borrowed",
  includeHistory: false,
});
const items = res.data.borrowedBooks;

// Submit report
await ApiService.reportBook(currentUser.id, bookId, {
  reportType: "LOST",
  description,
});
```

CORS: Preflight and Authorization header are supported. All responses are JSON envelopes.
