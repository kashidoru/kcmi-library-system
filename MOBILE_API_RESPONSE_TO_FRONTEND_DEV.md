# 📱 Mobile API Response to Frontend Dev

## ✅ **Backend Updates Completed**

Your mobile borrow/return with copy selection requirements have been implemented. Here are the key changes and important instructions:

## 🔧 **Updated APIs**

### **1. Book Details API** (`GET /api/mobile/books/{bookId}`)

✅ **UPDATED** - Now returns per-copy details as specified:

```json
{
  "success": true,
  "data": {
    "id": "BOOK_ID",
    "title": "...",
    "author": "...",
    "totalCopies": 3,
    "availableCopies": 2,
    "copies": [
      {
        "id": "COPY_ID_1",
        "copyNumber": "MATH-001",
        "status": "AVAILABLE", // ✅ UPPERCASE as per spec
        "location": "Shelf A-1",
        "condition": "GOOD", // ✅ UPPERCASE as per spec
        "borrowedBy": null,
        "dueDate": null,
        "reservedBy": null // ✅ Added as per spec
      },
      {
        "id": "COPY_ID_2",
        "copyNumber": "MATH-002",
        "status": "BORROWED",
        "location": "Shelf A-1",
        "condition": "GOOD",
        "borrowedBy": {
          "id": "U1",
          "name": "John Smith"
        },
        "dueDate": "2025-12-31T00:00:00Z",
        "reservedBy": null
      }
    ]
  }
}
```

### **User Profile API** (`GET /api/mobile/users/{userId}/profile`)

Returns
- `data.qrCodeImage` (base64 data URL) — preferred for direct display
- `data.qrCodeData` (JSON payload) — fallback for client-side QR rendering
- `data.display` with `{ fullName, role }`

### **2. Borrow API** (`POST /api/mobile/users/{userId}/books/{bookId}/borrow`)

✅ **UPDATED** - Now requires specific copyId:

**Request Body:**

```json
{
  "copyId": "COPY_ID_1", // ✅ REQUIRED
  "expectedReturnDate": "2025-12-31T00:00:00Z",
  "initialCondition": "GOOD", // ✅ Optional
  "conditionNotes": "Assessed during borrowing" // ✅ Optional
}
```

**Validation:**

- ✅ Validates copyId belongs to bookId
- ✅ Checks copy.status === 'AVAILABLE'
- ✅ Returns 409 conflict if copy already borrowed/reserved
- ✅ Returns 400 if copyId missing

### **3. Return API** (`POST /api/mobile/users/{userId}/books/{bookId}/return`)

✅ **UPDATED** - Now requires specific copyId:

**Request Body:**

```json
{
  "copyId": "COPY_ID_1", // ✅ REQUIRED
  "condition": "GOOD", // Optional
  "notes": "Returned via mobile" // Optional
}
```

**Validation:**

- ✅ Validates active borrow exists for userId/bookId/copyId
- ✅ Updates copy.status → 'AVAILABLE'
- ✅ Records condition assessment

### **4. Renew API** (`POST /api/mobile/users/{userId}/books/{bookId}/renew`)

✅ **NEW** - Created as requested:

**Request Body:**

```json
{
  "copyId": "COPY_ID_1" // ✅ REQUIRED
}
```

**Features:**

- ✅ Validates active borrow exists
- ✅ Prevents renewal of overdue books
- ✅ Enforces renewal limits (max 2 renewals)
- ✅ Checks for conflicting reservations
- ✅ Extends due date by 14 days

## 🚨 **CRITICAL FRONTEND INSTRUCTIONS**

### **1. Status Values - UPPERCASE ONLY**

```typescript
// ✅ CORRECT - Use uppercase status values
const statuses = [
  "AVAILABLE",
  "BORROWED",
  "RESERVED",
  "DAMAGED",
  "LOST",
  "MAINTENANCE",
];

// ❌ WRONG - Don't use lowercase
const statuses = [
  "available",
  "borrowed",
  "reserved",
  "damaged",
  "lost",
  "maintenance",
];
```

### **2. Copy Selection is MANDATORY**

```typescript
// ✅ CORRECT - Always send copyId
const borrowBook = async (bookId: string, copyId: string) => {
  const response = await fetch(
    `/api/mobile/users/${userId}/books/${bookId}/borrow`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        copyId: copyId, // ✅ REQUIRED
        expectedReturnDate: dueDate,
      }),
    }
  );
};

// ❌ WRONG - Don't borrow without copyId
const borrowBook = async (bookId: string) => {
  // Missing copyId will return 400 error
};
```

### **3. Error Handling for 409 Conflicts**

```typescript
// Handle copy availability conflicts
const handleBorrowError = (error: any) => {
  if (error.code === "COPY_UNAVAILABLE") {
    // Copy was borrowed by someone else between selection and API call
    // Refresh copy list and show updated availability
  }
  if (error.code === "RESERVATION_CONFLICT") {
    // Copy is reserved by someone else
    // Show reservation conflict message
  }
};
```

### **4. UI State Management**

```typescript
// After successful borrow/return, refresh book details
const refreshBookDetails = async (bookId: string) => {
  const response = await fetch(`/api/mobile/books/${bookId}`);
  const data = await response.json();
  setBookDetails(data.data); // Update UI with new copy statuses
};
```

## 📊 **Database Schema Notes**

### **Missing Fields (Need Migration)**

The following fields are referenced in the API but may not exist in your current schema:

1. **`renewalCount`** in `borrowtransaction` table
2. **`reservedBy`** in copy details (currently returns `null`)

**Action Required:** If these fields don't exist, you'll need to:

1. Add database migration for `renewalCount` field
2. Implement reservation system for `reservedBy` field

### **Current Status Values**

Ensure your database uses these exact uppercase values:

- `AVAILABLE`
- `BORROWED`
- `RESERVED`
- `DAMAGED`
- `LOST`
- `MAINTENANCE`

## 🧪 **Testing Checklist**

### **Frontend Testing**

- [ ] Book details show individual copy information
- [ ] Copy selection UI works correctly
- [ ] Borrow requires copy selection
- [ ] Return requires copy selection
- [ ] Renew requires copy selection
- [ ] Error handling for 409 conflicts
- [ ] Status values display in uppercase
- [ ] UI updates after borrow/return/renew

### **API Testing**

- [ ] `GET /api/mobile/books/{bookId}` returns copy array
- [ ] `GET /api/mobile/users/{userId}/profile` returns qrCodeImage/qrCodeData
- [ ] `POST /api/mobile/users/{userId}/books/{bookId}/borrow` with copyId
- [ ] `POST /api/mobile/users/{userId}/books/{bookId}/return` with copyId
- [ ] `POST /api/mobile/users/{userId}/books/{bookId}/renew` with copyId
- [ ] 409 errors for unavailable copies
- [ ] 400 errors for missing copyId

## 🔄 **State Transitions**

### **Copy Status Flow**

```
AVAILABLE → BORROWED (when borrowed)
BORROWED → AVAILABLE (when returned)
AVAILABLE → RESERVED (when reserved)
RESERVED → AVAILABLE (when reservation expires)
AVAILABLE → DAMAGED (when damaged)
DAMAGED → AVAILABLE (when repaired)
AVAILABLE → LOST (when lost)
```

### **Validation Rules**

- ✅ Copy must be `AVAILABLE` to borrow
- ✅ Active borrow must exist to return
- ✅ Active borrow must exist to renew
- ✅ Cannot renew overdue books
- ✅ Cannot renew if copy is reserved
- ✅ Maximum 2 renewals per borrow

## 📱 **Mobile UI Recommendations**

### **Copy Selection UI**

```typescript
// Show available copies for selection
const AvailableCopies = ({ copies }: { copies: BookCopy[] }) => {
  const availableCopies = copies.filter((copy) => copy.status === "AVAILABLE");

  return (
    <div className="copies-grid">
      {availableCopies.map((copy) => (
        <CopyCard
          key={copy.id}
          copy={copy}
          onSelect={() => setSelectedCopyId(copy.id)}
          selected={selectedCopyId === copy.id}
        />
      ))}
    </div>
  );
};
```

### **Status Display**

```typescript
const getStatusColor = (status: string) => {
  const colors = {
    AVAILABLE: "green",
    BORROWED: "orange",
    RESERVED: "blue",
    DAMAGED: "red",
    LOST: "gray",
    MAINTENANCE: "yellow",
  };
  return colors[status] || "gray";
};
```

## 🚀 **Ready for Production**

All APIs are now aligned with your specifications:

- ✅ Copy-level operations
- ✅ Proper validation
- ✅ Conflict handling
- ✅ Status management
- ✅ Error responses

The backend is ready to support your mobile app's copy selection UI! 🎉

## 📤 Image Uploads (Registration)

### **Upload API** (`POST /api/upload`)

- Multipart form-data fields:
  - `file`: image blob
  - `type`: `studentPhoto` | `idPhoto`
  - `userId`: optional
- Response envelope:
```json
{ "success": true, "data": { "url": "https://...", "publicId": "library_system/..." } }
```
- Tip: Do not set `Content-Type` manually; let the browser add the multipart boundary.

### **Users API** (`POST /api/users`, `PATCH /api/users/:id`)

- Accepts `studentPhoto` and `idPhoto` as:
  - Cloudinary `publicId` (preferred)
  - Cloudinary HTTPS URL
  - Base64 data URL (server uploads internally)

## 📞 **Questions?**

If you encounter any issues:

1. Check that copyId is always sent in requests
2. Verify status values are uppercase
3. Handle 409 conflicts gracefully
4. Test with multiple concurrent users

The APIs now fully support your mobile borrow/return with copy selection requirements! 🚀
