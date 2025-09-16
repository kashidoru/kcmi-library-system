# 📚 Reservation Backend Analysis & Answers

**Date:** 2025-01-27  
**Status:** ✅ Complete Analysis  
**API Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/reserve`

---

## 🔍 Backend API Analysis

### 1. **API Endpoint Details**

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/reserve`

**URL Parameters:**
- `userId` (string): User ID from URL path
- `bookId` (string): Book ID from URL path

**Request Body Parameters:**
```json
{
  "expectedReturnDate": "2025-02-15T00:00:00.000Z",  // REQUIRED
  "initialCondition": "GOOD",                        // OPTIONAL
  "conditionNotes": "Book in good condition"         // OPTIONAL
}
```

**❌ NOT ACCEPTED:**
- `copyId` - This parameter is **NOT** expected by the backend
- The backend does **NOT** validate or use `copyId` in the request

---

## 2. **Backend Logic for BOOK_AVAILABLE Error**

### **What Triggers BOOK_AVAILABLE Error:**

```typescript
// Line 86-97 in the backend code
if (book.availableCopies >= book.totalCopies) {
  return NextResponse.json(
    { 
      success: false, 
      error: { 
        code: 'BOOK_AVAILABLE', 
        message: 'Book has available copies - no reservation needed' 
      } 
    },
    { status: 400 }
  )
}
```

### **Backend Availability Check Logic:**

1. **Fetches book with available copies:**
   ```typescript
   const book = await prisma.book.findUnique({
     where: { id: bookId },
     include: {
       bookcopy: {
         where: {
           status: 'AVAILABLE'  // Only counts AVAILABLE copies
         }
       }
     }
   })
   ```

2. **Compares available vs total copies:**
   - If `book.availableCopies >= book.totalCopies` → **BOOK_AVAILABLE error**
   - This means **ALL copies are available** (no copies are borrowed)

3. **Does NOT check specific copy status:**
   - Backend does **NOT** validate individual copy status
   - Backend does **NOT** use `copyId` parameter
   - Backend only checks if **any** copies are available

---

## 3. **Copy Status Validation**

### **Current Backend Behavior:**
- ❌ **Does NOT validate specific copyId**
- ❌ **Does NOT check if copyId exists**
- ❌ **Does NOT check if copyId is BORROWED**
- ✅ **Only checks if book has ANY available copies**

### **Backend Logic:**
```typescript
// The backend logic is:
// 1. Get book with available copies count
// 2. If ALL copies are available → Reject reservation
// 3. If SOME copies are borrowed → Allow reservation
```

---

## 4. **Expected Request Format**

### **✅ CORRECT Request Format:**
```json
{
  "expectedReturnDate": "2025-02-15T00:00:00.000Z",
  "initialCondition": "GOOD",
  "conditionNotes": "Book appears in good condition"
}
```

### **❌ INCORRECT Request Format:**
```json
{
  "expectedReturnDate": "2025-02-15T00:00:00.000Z",
  "initialCondition": "GOOD", 
  "conditionNotes": "Book appears in good condition",
  "copyId": "copy_123"  // ❌ NOT ACCEPTED - Backend ignores this
}
```

---

## 5. **Backend Validation Flow**

### **Step-by-Step Validation:**

1. **Required Field Validation:**
   ```typescript
   if (!expectedReturnDate) {
     return MISSING_REQUIRED_FIELD error
   }
   ```

2. **User Validation:**
   ```typescript
   // Check user exists and is ACTIVE
   if (!user || user.status !== 'ACTIVE') {
     return USER_NOT_FOUND or USER_INACTIVE error
   }
   ```

3. **Book Validation:**
   ```typescript
   // Check book exists
   if (!book) {
     return BOOK_NOT_FOUND error
   }
   ```

4. **Availability Check:**
   ```typescript
   // Check if ALL copies are available
   if (book.availableCopies >= book.totalCopies) {
     return BOOK_AVAILABLE error  // ← This is your error!
   }
   ```

5. **Duplicate Check:**
   ```typescript
   // Check for existing active reservations
   if (existingReservation) {
     return DUPLICATE_RESERVATION error
   }
   ```

6. **Overdue Check:**
   ```typescript
   // Check for overdue books
   if (overdueBooks.length > 0) {
     return OVERDUE_BOOKS error
   }
   ```

7. **Already Borrowed Check:**
   ```typescript
   // Check if user already borrowed this book
   if (activeBorrow) {
     return ALREADY_BORROWED error
   }
   ```

---

## 6. **Why BOOK_AVAILABLE Error Occurs**

### **Root Cause:**
The backend is designed to **prevent reservations when books are available** because:
- If a book has available copies, users should **borrow directly** instead of reserving
- Reservations are only for **unavailable books** (all copies borrowed)

### **Backend Logic:**
```typescript
// This condition triggers BOOK_AVAILABLE:
if (book.availableCopies >= book.totalCopies) {
  // ALL copies are available → No reservation needed
  // User should borrow directly from library
}
```

### **Example Scenarios:**

**Scenario 1: Book has 3 copies, all available**
- `totalCopies: 3`
- `availableCopies: 3`
- `3 >= 3` → **BOOK_AVAILABLE error**

**Scenario 2: Book has 3 copies, 1 borrowed**
- `totalCopies: 3`
- `availableCopies: 2`
- `2 < 3` → **Reservation allowed**

**Scenario 3: Book has 3 copies, all borrowed**
- `totalCopies: 3`
- `availableCopies: 0`
- `0 < 3` → **Reservation allowed**

---

## 7. **Backend Database Schema**

### **bookreservation Table:**
```sql
model bookreservation {
  id                 String                 @id
  bookId             String                 // ✅ Required
  userId             String                 // ✅ Required
  bookCopyId         String?                // ❌ Optional - NOT used in creation
  expectedReturnDate DateTime               // ✅ Required
  initialCondition   book_condition?        // ✅ Optional
  conditionNotes     String?                // ✅ Optional
  status             bookreservation_status @default(PENDING)
  // ... other fields
}
```

### **Key Points:**
- `bookCopyId` is **optional** and **NOT used** during reservation creation
- Backend assigns specific copy later during fulfillment
- Reservation is created at **book level**, not **copy level**

---

## 8. **Backend Business Logic**

### **Reservation Purpose:**
- Reservations are for **unavailable books** (all copies borrowed)
- Users reserve the **book**, not a specific **copy**
- Backend assigns specific copy when book becomes available

### **Copy Assignment:**
- During reservation creation: **No copy assigned**
- During fulfillment: **Backend assigns available copy**
- Copy status changes from `AVAILABLE` → `RESERVED`

---

## 9. **Answers to Your Questions**

### **Q: What parameters does this endpoint expect?**
**A:** Only `expectedReturnDate` (required), `initialCondition` and `conditionNotes` (optional). **NOT `copyId`**.

### **Q: What triggers the BOOK_AVAILABLE error?**
**A:** When `book.availableCopies >= book.totalCopies` (all copies are available).

### **Q: Does the backend check if the book has available copies?**
**A:** Yes, it checks if **ALL** copies are available and rejects reservation if so.

### **Q: Does it check the specific copy being reserved?**
**A:** No, it does **NOT** check specific copy status or validate `copyId`.

### **Q: Should the backend allow reservation of copies with status BORROWED?**
**A:** Yes, that's the **purpose** of reservations - for books where all copies are borrowed.

### **Q: Does the backend validate that the copyId exists and is borrowed?**
**A:** No, it **ignores** `copyId` completely.

### **Q: Is the current request format correct?**
**A:** Remove `copyId` from your request. Only send `expectedReturnDate`, `initialCondition`, and `conditionNotes`.

### **Q: Do we need to send any additional parameters?**
**A:** No, the current format (without `copyId`) is correct.

---

## 10. **Solution for BOOK_AVAILABLE Error**

### **To Fix the Error:**

1. **Remove `copyId` from request:**
   ```json
   // ❌ Wrong
   {
     "expectedReturnDate": "2025-02-15T00:00:00.000Z",
     "copyId": "copy_123"
   }
   
   // ✅ Correct
   {
     "expectedReturnDate": "2025-02-15T00:00:00.000Z"
   }
   ```

2. **Check book availability:**
   - Ensure the book has **some borrowed copies**
   - If all copies are available, user should **borrow directly**

3. **Verify book status:**
   - Check `availableCopies < totalCopies` in your frontend
   - Only show reservation option for unavailable books

---

## 11. **Backend Code Summary**

```typescript
// Backend expects this request body:
const { expectedReturnDate, initialCondition, conditionNotes } = body

// Backend checks this condition:
if (book.availableCopies >= book.totalCopies) {
  return BOOK_AVAILABLE error
}

// Backend creates reservation without copyId:
const reservation = await prisma.bookreservation.create({
  data: {
    bookId: bookId,
    userId: userId,
    expectedReturnDate: new Date(expectedReturnDate),
    // No copyId assigned during creation
  }
})
```

---

**Last Updated:** 2025-01-27  
**Backend Version:** Current Implementation  
**Key Takeaway:** Remove `copyId` from requests - backend doesn't use it and only checks book-level availability.
