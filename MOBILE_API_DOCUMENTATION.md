# 📱 Mobile API Documentation

## Overview

This document provides comprehensive documentation for all mobile API endpoints used by the library management system mobile application.

## 🔐 Authentication

All mobile API endpoints require proper user authentication. The user ID is passed as a URL parameter to identify the authenticated user.

## 📊 Dashboard APIs

### 1. Dashboard Statistics

**Endpoint:** `GET /api/mobile/users/{userId}/dashboard-stats`

**Purpose:** Get user's dashboard statistics for the Quick Overview section.

**Response Format:**

```json
{
  "success": true,
  "data": {
    "borrowedCount": 3,
    "overdueCount": 1,
    "pendingRequestsCount": 2,
    "recommendationsCount": 5,
    "totalFines": 2.5
  }
}
```

**Implementation Details:**

- `borrowedCount`: Number of books currently borrowed by the user
- `overdueCount`: Number of books that are overdue
- `pendingRequestsCount`: Number of pending book requests
- `recommendationsCount`: Number of book recommendations available (currently hardcoded to 5)
- `totalFines`: Total amount of fines owed by the user

### 2. Recent Activity

**Endpoint:** `GET /api/mobile/users/{userId}/recent-activity?limit={limit}`

**Purpose:** Get user's recent library activities for the Recent Activity section.

**Query Parameters:**

- `limit` (optional): Number of activities to return (default: 5)

**Response Format:**

```json
{
  "success": true,
  "data": {
    "activities": [
      {
        "id": "borrow_123",
        "type": "borrowed",
        "title": "The Great Gatsby",
        "subtitle": "Due in 5 days",
        "status": "Borrowed",
        "icon": "📚",
        "date": "2024-01-01T10:00:00Z"
      },
      {
        "id": "request_456",
        "type": "requested",
        "title": "To Kill a Mockingbird",
        "subtitle": "Status: Pending",
        "status": "Pending",
        "icon": "⏳",
        "date": "2023-12-10T10:00:00Z"
      }
    ]
  }
}
```

**Activity Types:**

- `borrowed`: Book borrowing activity
- `returned`: Book return activity
- `overdue`: Overdue book activity
- `requested`: Book request activity

## 📚 Book Management APIs

### 3. Get User Books

**Endpoint:** `GET /api/mobile/users/{userId}/books`

**Query Parameters:**

- `status` (optional): Filter by status ('borrowed', 'returned', 'overdue', 'all')
- `includeHistory` (optional): Include returned books in response (true/false)

**Response Format:**

```json
{
  "success": true,
  "data": {
    "borrowedBooks": [
      {
        "id": "borrow_1",
        "bookId": "bk_1755311609939_qoz9tp",
        "bookTitle": "Physical Education 1",
        "bookAuthor": "Jhonny Depp, Super Man",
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
    "returnedBooks": [...],
    "overdueBooks": [...]
  }
}
```

### 4. Borrow Book

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/borrow`

**Request Body:**

```json
{
  "expectedReturnDate": "2024-01-15T10:00:00Z" // Optional
}
```

**Response Format:**

```json
{
  "success": true,
  "data": {
    "id": "borrow_123",
    "bookId": "bk_1755311609939_qoz9tp",
    "bookTitle": "Physical Education 1",
    "bookAuthor": "Jhonny Depp, Super Man",
    "borrowDate": "2024-01-01T10:00:00Z",
    "dueDate": "2024-01-15T10:00:00Z",
    "status": "borrowed"
  }
}
```

**Business Rules:**

- User must be active
- User cannot have overdue books
- Maximum borrowing limit: 3 books
- Default loan period: 14 days

### 5. Return Book

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/return`

**Request Body:**

```json
{
  "condition": "good",
  "notes": "Returned via mobile app",
  "returnDate": "2024-01-10T10:00:00Z" // Optional
}
```

**Response Format:**

```json
{
  "success": true,
  "data": {
    "id": "borrow_123",
    "bookId": "bk_1755311609939_qoz9tp",
    "returnDate": "2024-01-10T10:00:00Z",
    "condition": "good",
    "fineAmount": 0,
    "message": "Book returned successfully"
  }
}
```

**Business Rules:**

- Book must be currently borrowed by the user
- Overdue fines are automatically calculated ($1 per day)
- Book copy status is updated to AVAILABLE

### 6. Renew Book

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/renew`

**Response Format:**

```json
{
  "success": true,
  "data": {
    "id": "borrow_123",
    "bookId": "bk_1755311609939_qoz9tp",
    "oldDueDate": "2024-01-15T10:00:00Z",
    "newDueDate": "2024-01-29T10:00:00Z",
    "renewalCount": 1,
    "maxRenewals": 2,
    "message": "Book renewed successfully"
  }
}
```

**Business Rules:**

- Book cannot be overdue
- Maximum renewals: 2 times
- Extension period: 14 days from current due date

### 7. Report Book

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/report`

**Request Body:**

```json
{
  "reportType": "lost",
  "description": "I lost the book while traveling",
  "reportDate": "2024-01-10T10:00:00Z" // Optional
}
```

**Response Format:**

```json
{
  "success": true,
  "data": {
    "id": "report_123",
    "bookId": "bk_1755311609939_qoz9tp",
    "reportType": "LOST",
    "description": "I lost the book while traveling",
    "status": "PENDING",
    "reportDate": "2024-01-10T10:00:00Z",
    "message": "Report submitted successfully"
  }
}
```

**Business Rules:**

- Book must be currently borrowed by the user
- Report types: "lost" or "damaged"
- Description is required
- Book copy status is updated accordingly

## 🚨 Error Handling

All endpoints return consistent error responses:

**Error Response Format:**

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

- `USER_NOT_FOUND`: User ID doesn't exist
- `BORROW_NOT_FOUND`: No active borrow found for the book
- `BOOK_OVERDUE`: Cannot perform action on overdue book
- `RENEWAL_LIMIT`: Maximum renewal limit reached
- `BORROW_LIMIT`: Maximum borrowing limit reached
- `BOOK_UNAVAILABLE`: Book is not available for borrowing
- `INVALID_REPORT_TYPE`: Invalid report type
- `MISSING_DESCRIPTION`: Description is required for reports
- `INTERNAL_ERROR`: Server-side error

## 🧪 Testing

### Test Commands

**Dashboard Stats:**

```bash
curl -H "Authorization: Bearer {token}" \
  https://your-domain.com/api/mobile/users/{userId}/dashboard-stats
```

**Recent Activity:**

```bash
curl -H "Authorization: Bearer {token}" \
  https://your-domain.com/api/mobile/users/{userId}/recent-activity?limit=5
```

**Get User Books:**

```bash
curl -H "Authorization: Bearer {token}" \
  https://your-domain.com/api/mobile/users/{userId}/books?status=all&includeHistory=true
```

**Return Book:**

```bash
curl -X POST -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"condition": "good", "notes": "Returned via mobile app"}' \
  https://your-domain.com/api/mobile/users/{userId}/books/{bookId}/return
```

**Renew Book:**

```bash
curl -X POST -H "Authorization: Bearer {token}" \
  https://your-domain.com/api/mobile/users/{userId}/books/{bookId}/renew
```

**Report Book:**

```bash
curl -X POST -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"reportType": "lost", "description": "Lost while traveling"}' \
  https://your-domain.com/api/mobile/users/{userId}/books/{bookId}/report
```

## 📋 Implementation Notes

### Database Schema Compatibility

- All endpoints are designed to work with the current Prisma schema
- Fine creation is properly integrated with the existing fine model
- Book copy status updates follow the established workflow

### Performance Considerations

- Queries are optimized with proper indexing
- Response data is limited to essential fields
- Pagination is implemented where appropriate

### Security Features

- User validation on all endpoints
- Proper error handling without information leakage
- Input validation and sanitization

## 🔄 Future Enhancements

### Planned Features

1. **Real-time Updates**: WebSocket integration for live data
2. **Push Notifications**: Notify users of important events
3. **Advanced Recommendations**: ML-based book suggestions
4. **Fine Payment**: Integrated payment processing
5. **Book Reservations**: Hold system for unavailable books

### API Versioning

- Current version: v1
- Backward compatibility will be maintained
- New features will be added as optional parameters

## 📞 Support

For technical support or questions about the mobile API:

- Check the error logs for detailed debugging information
- Verify user permissions and account status
- Ensure proper authentication headers are included
- Test with the provided curl commands

---

**Last Updated:** January 2024
**Version:** 1.0.0
**Status:** Production Ready ✅
