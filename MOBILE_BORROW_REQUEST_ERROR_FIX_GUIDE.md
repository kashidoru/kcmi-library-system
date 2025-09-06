# 🚨 **URGENT: Mobile Borrow Request Error Fix Guide**

## 📋 **Issue Summary**

The mobile app is experiencing `COPY_NOT_FOUND` errors when trying to create borrow requests. This is happening because:

1. **Backend**: ✅ Fixed - New API endpoint created
2. **Frontend**: ❌ Still using fake copy IDs instead of real ones

---

## 🔍 **Root Cause Analysis**

### **Current Problem Flow:**

1. Mobile app generates fake copy ID: `copy_book-college-english-007_1`
2. Sends borrow request with fake copy ID
3. Backend validates copy ID against database
4. Database has no copy with that fake ID
5. Result: `COPY_NOT_FOUND` error

### **Console Errors Seen:**

```json
{
  "success": false,
  "error": {
    "code": "COPY_NOT_FOUND",
    "message": "Book copy not found or does not belong to this book"
  }
}
```

---

## ✅ **Backend Fix (COMPLETED)**

### **New API Endpoint Available:**

```http
GET /api/books/{bookId}/copies
```

**Response Example:**

```json
{
  "success": true,
  "data": {
    "book": {
      "id": "book-college-english-007",
      "title": "College English",
      "author": "John Smith"
    },
    "copies": [
      {
        "id": "copy_123", // REAL database ID
        "copyNumber": "Copy 1",
        "status": "available",
        "shelfLocation": "Fi/colH",
        "condition": "GOOD"
      }
    ],
    "totalCopies": 1,
    "availableCopies": 1
  }
}
```

---

## 🔧 **Frontend Fix Required (MOBILE TEAM)**

### **Step 1: Update Borrow Request Flow**

**BEFORE (❌ Broken):**

```javascript
// OLD CODE - DON'T USE
const fakeCopyId = `copy_${bookId}_1`; // This causes COPY_NOT_FOUND

const borrowRequest = {
  copyId: fakeCopyId, // ❌ Fake ID
  expectedReturnDate: "2024-02-15",
  // ... other fields
};
```

**AFTER (✅ Fixed):**

```javascript
// NEW CODE - USE THIS
const fetchAvailableCopies = async (bookId) => {
  try {
    const response = await fetch(`/api/books/${bookId}/copies`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (data.success && data.data.copies.length > 0) {
      return data.data.copies; // Array of real copies
    } else {
      throw new Error("No available copies found");
    }
  } catch (error) {
    console.error("Error fetching copies:", error);
    throw error;
  }
};

// Use real copy ID
const copies = await fetchAvailableCopies(bookId);
const selectedCopy = copies[0]; // Or let user select

const borrowRequest = {
  copyId: selectedCopy.id, // ✅ Real database ID
  expectedReturnDate: "2024-02-15",
  // ... other fields
};
```

### **Step 2: Update UI Components**

**Add Copy Selection UI:**

```javascript
// In your BorrowRequestModal or similar component
const [availableCopies, setAvailableCopies] = useState([]);
const [selectedCopyId, setSelectedCopyId] = useState("");

useEffect(() => {
  const loadCopies = async () => {
    try {
      const copies = await fetchAvailableCopies(bookId);
      setAvailableCopies(copies);
      if (copies.length > 0) {
        setSelectedCopyId(copies[0].id); // Auto-select first copy
      }
    } catch (error) {
      // Handle error - show message to user
      setError("No available copies found for this book");
    }
  };

  loadCopies();
}, [bookId]);

// In your JSX
{
  availableCopies.length > 0 ? (
    <View>
      <Text>Select Copy:</Text>
      {availableCopies.map((copy) => (
        <TouchableOpacity
          key={copy.id}
          onPress={() => setSelectedCopyId(copy.id)}
          style={
            selectedCopyId === copy.id ? styles.selected : styles.unselected
          }
        >
          <Text>
            {copy.copyNumber} - {copy.condition}
          </Text>
          <Text>Shelf: {copy.shelfLocation}</Text>
        </TouchableOpacity>
      ))}
    </View>
  ) : (
    <Text>No available copies</Text>
  );
}
```

### **Step 3: Update API Call**

**Update your submitBorrowRequest function:**

```javascript
const submitBorrowRequest = async () => {
  try {
    // Validate copy selection
    if (!selectedCopyId) {
      throw new Error("Please select a copy");
    }

    const borrowRequest = {
      copyId: selectedCopyId, // ✅ Real copy ID
      expectedReturnDate: expectedReturnDate,
      initialCondition: initialCondition,
      conditionNotes: conditionNotes,
      requestNotes: requestNotes,
    };

    const response = await fetch(
      `/api/mobile/users/${userId}/books/${bookId}/borrow-request`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(borrowRequest),
      }
    );

    const data = await response.json();

    if (data.success) {
      // Success - show confirmation
      showSuccessMessage("Borrow request submitted successfully!");
    } else {
      // Handle API error
      throw new Error(data.error.message);
    }
  } catch (error) {
    // Handle error
    showErrorMessage(error.message);
  }
};
```

---

## 🧪 **Testing Steps**

### **1. Test Copy Fetching**

```javascript
// Test this in your app
const testCopyFetch = async () => {
  const copies = await fetchAvailableCopies("book-college-english-007");
  console.log("Available copies:", copies);
  // Should show real copy IDs like "copy_123", not fake ones
};
```

### **2. Test Borrow Request**

```javascript
// Test with real copy ID
const testBorrowRequest = async () => {
  const copies = await fetchAvailableCopies("book-college-english-007");
  const copyId = copies[0].id; // Real ID

  const response = await fetch(
    `/api/mobile/users/${userId}/books/book-college-english-007/borrow-request`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        copyId: copyId, // Real ID
        expectedReturnDate: "2024-02-15",
      }),
    }
  );

  const data = await response.json();
  console.log("Borrow request result:", data);
  // Should show success: true
};
```

---

## 📱 **Complete Implementation Example**

### **Updated BorrowRequestModal.jsx**

```javascript
import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Alert } from "react-native";

const BorrowRequestModal = ({ bookId, userId, token, onClose }) => {
  const [availableCopies, setAvailableCopies] = useState([]);
  const [selectedCopyId, setSelectedCopyId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadAvailableCopies();
  }, [bookId]);

  const loadAvailableCopies = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/books/${bookId}/copies`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (data.success && data.data.copies.length > 0) {
        setAvailableCopies(data.data.copies);
        setSelectedCopyId(data.data.copies[0].id); // Auto-select first
      } else {
        setError("No available copies found for this book");
      }
    } catch (error) {
      setError("Failed to load available copies");
      console.error("Error loading copies:", error);
    } finally {
      setLoading(false);
    }
  };

  const submitBorrowRequest = async () => {
    try {
      if (!selectedCopyId) {
        Alert.alert("Error", "Please select a copy");
        return;
      }

      setLoading(true);
      const response = await fetch(
        `/api/mobile/users/${userId}/books/${bookId}/borrow-request`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            copyId: selectedCopyId, // Real copy ID
            expectedReturnDate: new Date(
              Date.now() + 7 * 24 * 60 * 60 * 1000
            ).toISOString(), // 7 days from now
            initialCondition: "GOOD",
            conditionNotes: "Book appears to be in good condition",
            requestNotes: "Requested via mobile app",
          }),
        }
      );

      const data = await response.json();

      if (data.success) {
        Alert.alert("Success", "Borrow request submitted successfully!");
        onClose();
      } else {
        Alert.alert("Error", data.error.message);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to submit borrow request");
      console.error("Borrow request error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <Text>Loading available copies...</Text>;
  }

  if (error) {
    return (
      <View>
        <Text style={{ color: "red" }}>{error}</Text>
        <TouchableOpacity onPress={onClose}>
          <Text>Close</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View>
      <Text>Select a copy to borrow:</Text>

      {availableCopies.map((copy) => (
        <TouchableOpacity
          key={copy.id}
          onPress={() => setSelectedCopyId(copy.id)}
          style={{
            padding: 10,
            backgroundColor: selectedCopyId === copy.id ? "#e3f2fd" : "#f5f5f5",
            margin: 5,
            borderRadius: 5,
          }}
        >
          <Text style={{ fontWeight: "bold" }}>{copy.copyNumber}</Text>
          <Text>Condition: {copy.condition}</Text>
          <Text>Shelf: {copy.shelfLocation}</Text>
          <Text>Status: {copy.status}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        onPress={submitBorrowRequest}
        disabled={!selectedCopyId || loading}
        style={{
          backgroundColor: selectedCopyId ? "#2196f3" : "#ccc",
          padding: 15,
          borderRadius: 5,
          margin: 10,
        }}
      >
        <Text style={{ color: "white", textAlign: "center" }}>
          {loading ? "Submitting..." : "Submit Borrow Request"}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default BorrowRequestModal;
```

---

## ⚡ **Priority: CRITICAL**

This fix is required immediately to resolve the `COPY_NOT_FOUND` errors. The backend API is ready and waiting for the frontend to use real copy IDs.

### **Expected Results After Fix:**

- ✅ No more `COPY_NOT_FOUND` errors
- ✅ Users can select from real available copies
- ✅ Borrow requests work successfully
- ✅ Better user experience with copy selection

---

## 🔗 **Related Files to Update**

1. **BorrowRequestModal.jsx** - Add copy selection UI
2. **ApiService.js** - Add fetchAvailableCopies function
3. **BorrowRequestScreen.jsx** - Update to use real copy IDs
4. **Any other components that create borrow requests**

---

**Status**: 🚨 **URGENT - Frontend team action required**
