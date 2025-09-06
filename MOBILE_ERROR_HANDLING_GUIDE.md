# 📱 Mobile App Error Handling Guide

## 🚨 **Comprehensive Error Handling System Implemented**

This guide provides detailed instructions for the mobile team on how to handle errors from the backend APIs. The system provides user-friendly error messages while hiding technical errors from users.

---

## ✅ **Error Handling System Features**

### **1. User-Friendly Error Messages** ✅
- Clear, actionable error messages for users
- No technical jargon or code errors exposed
- Consistent error format across all APIs

### **2. Error Categorization** ✅
- **USER_ERROR**: User-friendly messages shown to users
- **SYSTEM_ERROR**: System-level errors with user-friendly messages
- **CODE_ERROR**: Technical errors hidden from users (development only)

### **3. Standardized Error Response Format** ✅
- Consistent JSON structure across all APIs
- Error codes for programmatic handling
- Debug information in development mode only

---

## 🔧 **Error Response Format**

### **Success Response:**
```json
{
  "success": true,
  "data": {
    // Response data here
  }
}
```

### **User-Friendly Error Response:**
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

### **System Error Response:**
```json
{
  "success": false,
  "error": {
    "code": "NETWORK_ERROR",
    "message": "Network connection issue. Please check your internet connection and try again.",
    "type": "SYSTEM_ERROR"
  }
}
```

### **Code Error Response (Development Only):**
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Something went wrong. Please try again later.",
    "type": "CODE_ERROR",
    "debug": "PrismaClientKnownRequestError: Unique constraint failed on field `email`"
  }
}
```

---

## 📋 **Complete Error Code Reference**

### **Authentication & User Errors:**
```javascript
const AUTH_ERRORS = {
  USER_NOT_FOUND: "User account not found. Please log in again.",
  AUTHENTICATION_ERROR: "Authentication failed. Please log in again.",
  USER_INACTIVE: "Your account is not active. Please contact the library.",
  ACCOUNT_SUSPENDED: "Your account is currently suspended. Please contact the library.",
  UNAUTHORIZED_ACCESS: "You don't have permission to perform this action."
};
```

### **Book & Borrowing Errors:**
```javascript
const BOOK_ERRORS = {
  BOOK_NOT_FOUND: "The requested book could not be found.",
  BOOK_UNAVAILABLE: "This book is no longer available for borrowing.",
  COPY_NOT_FOUND: "The selected book copy is no longer available.",
  BORROW_LIMIT: "You have reached your maximum borrowing limit. Please return some books before requesting new ones.",
  ALREADY_BORROWED: "You have already borrowed this book.",
  OVERDUE_BOOKS: "You have overdue books. Please return them before borrowing new ones.",
  INVALID_COPY: "The selected copy is no longer available."
};
```

### **Reservation Errors:**
```javascript
const RESERVATION_ERRORS = {
  ALREADY_RESERVED: "You have already reserved this book.",
  RESERVATION_NOT_FOUND: "Reservation not found or has been cancelled.",
  RESERVATION_ALREADY_CANCELLED: "This reservation has already been cancelled.",
  RESERVATION_FULFILLED: "This reservation has already been fulfilled.",
  DUPLICATE_RESERVATION: "You already have an active reservation for this book.",
  BOOK_AVAILABLE: "This book is available for direct borrowing. No reservation needed.",
  EXPIRED_RESERVATION: "This reservation has expired."
};
```

### **Validation Errors:**
```javascript
const VALIDATION_ERRORS = {
  MISSING_REQUIRED_FIELD: "Please fill in all required fields.",
  INVALID_DATE: "Invalid date format. Please use the correct date format.",
  INVALID_CONDITION: "Invalid book condition. Please select a valid condition."
};
```

### **System Errors:**
```javascript
const SYSTEM_ERRORS = {
  NETWORK_ERROR: "Network connection issue. Please check your internet connection and try again.",
  RATE_LIMIT_EXCEEDED: "Too many requests. Please wait a moment and try again.",
  MAINTENANCE_MODE: "The system is currently under maintenance. Please try again later."
};
```

---

## 🛠️ **Mobile App Error Handling Implementation**

### **1. Error Handler Function:**
```javascript
function handleApiError(error) {
  const errorType = error.type || 'UNKNOWN';
  
  if (errorType === 'USER_ERROR') {
    // Show user-friendly message
    return {
      showToUser: true,
      message: error.message,
      title: 'Request Failed',
      code: error.code
    };
  } else if (errorType === 'SYSTEM_ERROR') {
    // Show system error message
    return {
      showToUser: true,
      message: error.message,
      title: 'System Error',
      code: error.code
    };
  } else {
    // Hide code errors from users
    console.error('Code error (not showing to user):', error);
    return {
      showToUser: false,
      message: 'Something went wrong. Please try again later.',
      title: 'Error',
      code: 'INTERNAL_ERROR'
    };
  }
}
```

### **2. API Call Wrapper:**
```javascript
async function apiCall(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    if (!data.success) {
      const errorInfo = handleApiError(data.error);
      if (errorInfo.showToUser) {
        // Show error to user
        showErrorDialog(errorInfo.title, errorInfo.message);
      }
      throw new Error(data.error.message);
    }

    return data.data;
  } catch (error) {
    console.error('API call failed:', error);
    
    // Handle network errors
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      const errorInfo = {
        showToUser: true,
        message: 'Network connection issue. Please check your internet connection and try again.',
        title: 'Connection Error'
      };
      showErrorDialog(errorInfo.title, errorInfo.message);
    }
    
    throw error;
  }
}
```

### **3. Error Display Components:**
```javascript
// Error Dialog Component
function ErrorDialog({ title, message, onClose }) {
  return (
    <Modal visible={true} onRequestClose={onClose}>
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>{title}</Text>
        <Text style={styles.errorMessage}>{message}</Text>
        <Button title="OK" onPress={onClose} />
      </View>
    </Modal>
  );
}

// Toast Notification
function showErrorToast(message) {
  Toast.show({
    type: 'error',
    text1: 'Error',
    text2: message,
    position: 'top',
    visibilityTime: 4000
  });
}
```

### **4. Specific Error Handling Examples:**

#### **Borrow Request Error Handling:**
```javascript
async function createBorrowRequest(bookId, copyId, expectedReturnDate) {
  try {
    const result = await apiCall(
      `${API_BASE_URL}/api/mobile/users/${userId}/books/${bookId}/borrow-request`,
      {
        method: 'POST',
        body: JSON.stringify({
          copyId,
          expectedReturnDate,
          initialCondition: 'GOOD'
        })
      }
    );
    
    return result;
  } catch (error) {
    // Error is already handled by apiCall wrapper
    throw error;
  }
}
```

#### **Reservation Error Handling:**
```javascript
async function createReservation(bookId, expectedReturnDate) {
  try {
    const result = await apiCall(
      `${API_BASE_URL}/api/mobile/users/${userId}/books/${bookId}/reserve`,
      {
        method: 'POST',
        body: JSON.stringify({
          expectedReturnDate,
          initialCondition: 'GOOD'
        })
      }
    );
    
    return result;
  } catch (error) {
    // Handle specific reservation errors
    if (error.message.includes('BOOK_AVAILABLE')) {
      showErrorDialog(
        'Book Available',
        'This book is available for direct borrowing. No reservation needed.'
      );
    } else if (error.message.includes('DUPLICATE_RESERVATION')) {
      showErrorDialog(
        'Already Reserved',
        'You already have an active reservation for this book.'
      );
    }
    
    throw error;
  }
}
```

---

## 🧪 **Error Testing Scenarios**

### **Test User-Friendly Errors:**
```javascript
// Test borrowing limit
const testBorrowLimit = async () => {
  try {
    await createBorrowRequest('book_123', 'copy_456', '2024-02-01');
  } catch (error) {
    console.log('Expected error:', error.message);
    // Should show: "You have reached your maximum borrowing limit..."
  }
};

// Test book unavailable
const testBookUnavailable = async () => {
  try {
    await createBorrowRequest('book_999', 'copy_999', '2024-02-01');
  } catch (error) {
    console.log('Expected error:', error.message);
    // Should show: "This book is no longer available for borrowing."
  }
};
```

### **Test Network Errors:**
```javascript
// Test offline scenario
const testOfflineError = async () => {
  // Disable network
  try {
    await apiCall(`${API_BASE_URL}/api/books`);
  } catch (error) {
    console.log('Network error handled:', error.message);
    // Should show: "Network connection issue..."
  }
};
```

---

## 📱 **Mobile App Integration Checklist**

### **✅ Required Implementation:**

1. **Error Handler Function:**
   - Implement `handleApiError()` function
   - Categorize errors by type
   - Show/hide errors based on type

2. **API Call Wrapper:**
   - Wrap all API calls with error handling
   - Handle HTTP status codes
   - Process error responses

3. **Error Display Components:**
   - Error dialog for critical errors
   - Toast notifications for minor errors
   - Loading states with error handling

4. **Specific Error Handling:**
   - Handle borrowing limit errors
   - Handle reservation errors
   - Handle authentication errors
   - Handle validation errors

5. **User Experience:**
   - Clear error messages
   - Actionable error guidance
   - Retry mechanisms where appropriate
   - Offline error handling

---

## 🎯 **Best Practices**

### **1. Error Message Guidelines:**
- Use clear, simple language
- Provide actionable guidance
- Avoid technical jargon
- Be specific about what went wrong

### **2. Error Display Guidelines:**
- Show critical errors in dialogs
- Use toasts for minor errors
- Provide retry options where appropriate
- Don't overwhelm users with errors

### **3. Error Logging:**
- Log all errors for debugging
- Include context information
- Don't log sensitive user data
- Use different log levels

### **4. Error Recovery:**
- Provide retry mechanisms
- Offer alternative actions
- Guide users to solutions
- Handle offline scenarios gracefully

---

## 🚀 **Implementation Status**

### **Backend Status:** ✅ **COMPLETE**
- ✅ Comprehensive error handling system implemented
- ✅ User-friendly error messages defined
- ✅ Standardized error response format
- ✅ Error categorization system
- ✅ All APIs updated with error handling

### **Mobile App Status:** ⏳ **READY FOR IMPLEMENTATION**
- ⏳ Error handling functions need to be implemented
- ⏳ API call wrappers need to be created
- ⏳ Error display components need to be built
- ⏳ Error testing scenarios need to be implemented

---

## 📞 **Support & Testing**

### **Error Testing Commands:**
```bash
# Test borrowing limit error
curl -X POST "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/borrow-request" \
  -H "Content-Type: application/json" \
  -d '{"copyId": "copy_123", "expectedReturnDate": "2024-01-15T00:00:00.000Z"}'

# Test missing field error
curl -X POST "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/borrow-request" \
  -H "Content-Type: application/json" \
  -d '{"expectedReturnDate": "2024-01-15T00:00:00.000Z"}'

# Test invalid date error
curl -X POST "https://kcmi-library-system.vercel.app/api/mobile/users/USER_ID/books/BOOK_ID/borrow-request" \
  -H "Content-Type: application/json" \
  -d '{"copyId": "copy_123", "expectedReturnDate": "invalid-date"}'
```

### **Expected Error Responses:**
```json
// Borrowing limit error
{
  "success": false,
  "error": {
    "code": "BORROW_LIMIT",
    "message": "You have reached your maximum borrowing limit. Please return some books before requesting new ones.",
    "type": "USER_ERROR"
  }
}

// Missing field error
{
  "success": false,
  "error": {
    "code": "MISSING_REQUIRED_FIELD",
    "message": "Please fill in all required fields.",
    "type": "USER_ERROR"
  }
}

// Invalid date error
{
  "success": false,
  "error": {
    "code": "INVALID_DATE",
    "message": "Invalid date format. Please use the correct date format.",
    "type": "USER_ERROR"
  }
}
```

---

**The error handling system is now fully implemented on the backend. The mobile team can proceed with implementing the error handling functions and UI components as outlined in this guide.**

---

_Last Updated: January 2024_
_Status: Backend Complete - Ready for Mobile Implementation_
