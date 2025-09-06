# 📚 **NEW API ENDPOINT: Book Copies**

## 🚨 **URGENT FIX: COPY_NOT_FOUND Error Resolved**

The missing API endpoint has been implemented! This will fix the `COPY_NOT_FOUND` error in borrow requests.

---

## 🆕 **New API Endpoint**

### **Get Book Copies**
```http
GET /api/books/{bookId}/copies
```

**Purpose**: Get all available copies for a specific book so users can select which copy to borrow.

---

## 📋 **API Details**

### **Request**
```http
GET /api/books/book-math-senior-006/copies
Authorization: Bearer {token}
Content-Type: application/json
```

### **Query Parameters**
- `status` (optional): Filter by copy status
  - `available` (default) - Only available copies
  - `all` - All copies regardless of status

### **Example Requests**
```http
# Get only available copies (default)
GET /api/books/book-math-senior-006/copies

# Get all copies
GET /api/books/book-math-senior-006/copies?status=all
```

---

## 📤 **Response Format**

### **Success Response**
```json
{
  "success": true,
  "data": {
    "book": {
      "id": "book-math-senior-006",
      "title": "Mathematics for Senior High School",
      "author": "John Doe",
      "isbn": "978-1234567890"
    },
    "copies": [
      {
        "id": "copy_123",
        "bookId": "book-math-senior-006",
        "copyNumber": "Copy 1",
        "status": "available",
        "location": "Library",
        "shelfLocation": "Fi/senH",
        "condition": "GOOD",
        "createdAt": "2024-01-15T10:30:00.000Z",
        "updatedAt": "2024-01-15T10:30:00.000Z"
      },
      {
        "id": "copy_124",
        "bookId": "book-math-senior-006",
        "copyNumber": "Copy 2",
        "status": "available",
        "location": "Library",
        "shelfLocation": "Fi/senH",
        "condition": "EXCELLENT",
        "createdAt": "2024-01-15T10:30:00.000Z",
        "updatedAt": "2024-01-15T10:30:00.000Z"
      }
    ],
    "totalCopies": 2,
    "availableCopies": 2
  }
}
```

### **Error Response**
```json
{
  "success": false,
  "error": {
    "code": "BOOK_NOT_FOUND",
    "message": "The requested book could not be found.",
    "type": "USER_ERROR"
  }
}
```

---

## 🔧 **Mobile App Implementation**

### **Step 1: Fetch Available Copies**
```javascript
// Before creating a borrow request, fetch available copies
const fetchBookCopies = async (bookId) => {
  try {
    const response = await fetch(`/api/books/${bookId}/copies`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    
    if (data.success) {
      return data.data.copies; // Array of available copies
    } else {
      throw new Error(data.error.message);
    }
  } catch (error) {
    console.error('Error fetching book copies:', error);
    throw error;
  }
};
```

### **Step 2: Display Copies to User**
```javascript
// Show copies in UI for user selection
const copies = await fetchBookCopies(bookId);

// Display in a picker/selector
const copyOptions = copies.map(copy => ({
  id: copy.id,
  label: `${copy.copyNumber} - ${copy.condition} (${copy.shelfLocation})`,
  value: copy.id
}));
```

### **Step 3: Use Real Copy ID in Borrow Request**
```javascript
// Use the selected copy ID (not a fake one)
const selectedCopyId = userSelectedCopyId; // From UI selection

const borrowRequest = {
  copyId: selectedCopyId, // Real copy ID from database
  expectedReturnDate: "2024-02-15",
  initialCondition: "GOOD",
  conditionNotes: "Book is in good condition",
  requestNotes: "Need for research project"
};

// Send borrow request with real copy ID
const response = await fetch(`/api/mobile/users/${userId}/books/${bookId}/borrow-request`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(borrowRequest)
});
```

---

## 🎯 **Why This Fixes the Problem**

### **Before (❌ Broken)**
- Mobile app generated fake copy IDs: `copy_book-math-senior-006_1`
- Backend expected real copy IDs from database
- Result: `COPY_NOT_FOUND` error

### **After (✅ Fixed)**
- Mobile app fetches real copy IDs from database
- Users select actual available copies
- Borrow requests use real copy IDs
- Result: Success!

---

## 🧪 **Testing**

### **Test the API**
```bash
# Test with curl
curl -X GET "https://kcmi-library-system.vercel.app/api/books/book-math-senior-006/copies" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

### **Expected Results**
- ✅ Returns list of available copies
- ✅ Each copy has real database ID
- ✅ Copy status shows "available"
- ✅ Includes shelf location and condition

---

## 📱 **Mobile App Changes Required**

1. **Add Copy Selection UI**
   - Fetch copies before borrow request
   - Display copies in picker/selector
   - Let user choose specific copy

2. **Update Borrow Request Flow**
   - Use real copy ID from selection
   - Remove fake copy ID generation
   - Pass selected copy to API

3. **Error Handling**
   - Handle case when no copies available
   - Show appropriate messages to user

---

## ⚡ **Priority: HIGH**

This API endpoint is now live and ready for testing. Once you implement the mobile app changes above, the `COPY_NOT_FOUND` error will be completely resolved.

---

## 🔗 **Related APIs**

- **Borrow Request**: `POST /api/mobile/users/{userId}/books/{bookId}/borrow-request`
- **Book Details**: `GET /api/books/{bookId}`
- **User Borrow Requests**: `GET /api/mobile/users/{userId}/borrow-requests`

---

**Status**: ✅ **IMPLEMENTED AND READY FOR TESTING**
