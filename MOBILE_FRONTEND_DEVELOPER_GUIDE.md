# 📱 Mobile Frontend Developer Guide

## Overview

This guide provides comprehensive instructions for implementing the mobile app features that integrate with the KCMI Library Management System backend. The backend APIs are already implemented and ready for integration.

## 🎯 **Current Status & What's Already Done**

### ✅ **Completed by Frontend Team:**

- **User Profile with QR Code**: Successfully implemented
- **Book Catalog**: Basic structure completed
- **Authentication System**: Working

### 🔧 **Backend APIs Ready:**

- **Book Catalog API**: Enhanced with all required fields
- **Book Reservation API**: Fully functional
- **Book Reporting API**: Ready for lost/damaged books
- **User Management APIs**: Complete
- **Notification System**: Backend ready

---

## 📚 **1. Book Catalog Enhancement**

### **Current Issue:**

Users can directly borrow books from the catalog, but they should only be able to **request to borrow** or **reserve** books.

### **Required Changes:**

#### **1.1 Remove Direct Borrowing**

```javascript
// ❌ REMOVE this functionality from book catalog
const handleDirectBorrow = (bookId) => {
  // This should not exist in the catalog
};

// ❌ REMOVE borrow buttons from book cards
<Button onClick={() => handleDirectBorrow(book.id)}>Borrow Book</Button>;
```

#### **1.2 Add Request/Reserve Actions**

```javascript
// ✅ ADD these new actions to book cards
const handleRequestBorrow = async (bookId) => {
  try {
    const response = await fetch(
      `/api/mobile/users/${userId}/books/${bookId}/reserve`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          expectedReturnDate: new Date(
            Date.now() + 3 * 24 * 60 * 60 * 1000
          ).toISOString(), // 3 days from now
          initialCondition: "EXCELLENT",
          conditionNotes: "Requested via mobile app",
        }),
      }
    );

    if (response.ok) {
      showSuccessMessage("Book reservation request submitted successfully!");
      // Navigate to reservations screen
      navigation.navigate("Reservations");
    } else {
      const error = await response.json();
      showErrorMessage(error.error.message);
    }
  } catch (error) {
    showErrorMessage("Failed to submit reservation request");
  }
};

const handleReserveBook = async (bookId) => {
  // Same implementation as handleRequestBorrow
  // Both actions create a reservation request
};
```

#### **1.3 Update Book Card UI**

```javascript
// ✅ REPLACE borrow button with these options
<View style={styles.actionButtons}>
  <TouchableOpacity
    style={styles.requestButton}
    onPress={() => handleRequestBorrow(book.id)}
  >
    <Text style={styles.requestButtonText}>Request to Borrow</Text>
  </TouchableOpacity>

  <TouchableOpacity
    style={styles.reserveButton}
    onPress={() => handleReserveBook(book.id)}
  >
    <Text style={styles.reserveButtonText}>Reserve Book</Text>
  </TouchableOpacity>
</View>
```

#### **1.4 Show Book Status Per Copy**

```javascript
// ✅ ADD copy status display to book details
const BookCopyStatus = ({ book }) => {
  return (
    <View style={styles.copyStatusContainer}>
      <Text style={styles.copyStatusTitle}>Copy Status:</Text>
      {book.copies &&
        book.copies.map((copy, index) => (
          <View key={copy.id} style={styles.copyItem}>
            <Text style={styles.copyNumber}>Copy #{copy.copyNumber}</Text>
            <Badge status={copy.status} style={getStatusStyle(copy.status)}>
              {copy.status}
            </Badge>
            <Text style={styles.copyCondition}>
              Condition: {copy.condition}
            </Text>
          </View>
        ))}
    </View>
  );
};

const getStatusStyle = (status) => {
  const styles = {
    AVAILABLE: { backgroundColor: "#4CAF50", color: "white" },
    BORROWED: { backgroundColor: "#FF9800", color: "white" },
    RESERVED: { backgroundColor: "#2196F3", color: "white" },
    LOST: { backgroundColor: "#F44336", color: "white" },
    DAMAGED: { backgroundColor: "#9C27B0", color: "white" },
  };
  return styles[status] || { backgroundColor: "#757575", color: "white" };
};
```

---

## 📋 **2. Book Reservation Module Integration**

### **2.1 Create Reservation Screen**

```javascript
// ✅ CREATE new screen: screens/ReservationsScreen.js
import React, { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert } from "react-native";

const ReservationsScreen = ({ navigation }) => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserReservations();
  }, []);

  const fetchUserReservations = async () => {
    try {
      const response = await fetch(`/api/mobile/users/${userId}/reservations`, {
        headers: {
          Authorization: `Bearer ${userToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setReservations(data);
      }
    } catch (error) {
      console.error("Error fetching reservations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelReservation = async (reservationId) => {
    Alert.alert(
      "Cancel Reservation",
      "Are you sure you want to cancel this reservation?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          onPress: async () => {
            try {
              const response = await fetch(
                `/api/mobile/users/${userId}/reservations/${reservationId}`,
                {
                  method: "DELETE",
                  headers: {
                    Authorization: `Bearer ${userToken}`,
                  },
                }
              );

              if (response.ok) {
                showSuccessMessage("Reservation cancelled successfully");
                fetchUserReservations(); // Refresh list
              }
            } catch (error) {
              showErrorMessage("Failed to cancel reservation");
            }
          },
        },
      ]
    );
  };

  const renderReservationItem = ({ item }) => (
    <View style={styles.reservationCard}>
      <Text style={styles.bookTitle}>{item.book.title}</Text>
      <Text style={styles.bookAuthor}>by {item.book.author}</Text>
      <Text style={styles.reservationDate}>
        Reserved: {new Date(item.reservationDate).toLocaleDateString()}
      </Text>
      <Text style={styles.expectedReturn}>
        Expected Return:{" "}
        {new Date(item.expectedReturnDate).toLocaleDateString()}
      </Text>
      <Badge status={item.status} style={getStatusStyle(item.status)}>
        {item.status}
      </Badge>

      {item.status === "ACTIVE" && (
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => handleCancelReservation(item.id)}
        >
          <Text style={styles.cancelButtonText}>Cancel Reservation</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Reservations</Text>
      <FlatList
        data={reservations}
        renderItem={renderReservationItem}
        keyExtractor={(item) => item.id}
        refreshing={loading}
        onRefresh={fetchUserReservations}
      />
    </View>
  );
};
```

### **2.2 Add Navigation**

```javascript
// ✅ ADD to your navigation stack
import ReservationsScreen from "./screens/ReservationsScreen";

// In your navigation configuration
<Stack.Screen
  name="Reservations"
  component={ReservationsScreen}
  options={{ title: "My Reservations" }}
/>;
```

---

## 📢 **3. Book Reporting System**

### **3.1 Create Report Screen**

```javascript
// ✅ CREATE new screen: screens/ReportBookScreen.js
import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert } from "react-native";

const ReportBookScreen = ({ route, navigation }) => {
  const { bookId, bookTitle } = route.params;
  const [reportType, setReportType] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmitReport = async () => {
    if (!reportType) {
      Alert.alert("Error", "Please select a report type");
      return;
    }

    try {
      const response = await fetch(
        `/api/mobile/users/${userId}/books/${bookId}/report`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${userToken}`,
          },
          body: JSON.stringify({
            reportType: reportType.toUpperCase(),
            description: description.trim(),
            reportDate: new Date().toISOString(),
          }),
        }
      );

      if (response.ok) {
        Alert.alert(
          "Report Submitted",
          "Your report has been submitted successfully. The librarian will review it.",
          [{ text: "OK", onPress: () => navigation.goBack() }]
        );
      } else {
        const error = await response.json();
        Alert.alert("Error", error.message || "Failed to submit report");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to submit report. Please try again.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Report Book Issue</Text>
      <Text style={styles.bookTitle}>{bookTitle}</Text>

      <View style={styles.reportTypeContainer}>
        <Text style={styles.label}>Report Type:</Text>
        <TouchableOpacity
          style={[
            styles.reportTypeButton,
            reportType === "lost" && styles.selectedButton,
          ]}
          onPress={() => setReportType("lost")}
        >
          <Text style={styles.reportTypeText}>Lost Book</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.reportTypeButton,
            reportType === "damaged" && styles.selectedButton,
          ]}
          onPress={() => setReportType("damaged")}
        >
          <Text style={styles.reportTypeText}>Damaged Book</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.descriptionInput}
        placeholder="Describe the issue (optional)"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
      />

      <TouchableOpacity
        style={styles.submitButton}
        onPress={handleSubmitReport}
      >
        <Text style={styles.submitButtonText}>Submit Report</Text>
      </TouchableOpacity>
    </View>
  );
};
```

### **3.2 Add Report Button to Book Details**

```javascript
// ✅ ADD to your book details screen
const BookDetailsScreen = ({ route }) => {
  const { book } = route.params;

  const handleReportBook = () => {
    navigation.navigate("ReportBook", {
      bookId: book.id,
      bookTitle: book.title,
    });
  };

  return (
    <View style={styles.container}>
      {/* Existing book details */}

      <TouchableOpacity style={styles.reportButton} onPress={handleReportBook}>
        <Text style={styles.reportButtonText}>Report Issue</Text>
      </TouchableOpacity>
    </View>
  );
};
```

---

## 🔔 **4. Overdue Notification System**

### **4.1 Backend API Integration**

The backend already has the notification system. You need to integrate it:

```javascript
// ✅ CREATE notification service: services/NotificationService.js
class NotificationService {
  static async sendOverdueNotification(transactionId) {
    try {
      const response = await fetch(
        `/api/overdue-transactions/${transactionId}/notify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${librarianToken}`,
          },
        }
      );

      if (response.ok) {
        return { success: true, message: "Notification sent successfully" };
      } else {
        const error = await response.json();
        return { success: false, message: error.message };
      }
    } catch (error) {
      return { success: false, message: "Failed to send notification" };
    }
  }

  static async checkNotificationStatus(transactionId) {
    try {
      const response = await fetch(
        `/api/overdue-transactions/${transactionId}/notification-status`
      );
      if (response.ok) {
        const data = await response.json();
        return data;
      }
    } catch (error) {
      console.error("Error checking notification status:", error);
    }
    return null;
  }
}
```

### **4.2 Prevent Spam Notifications**

```javascript
// ✅ IMPLEMENT in your overdue tracking component
const OverdueTrackingComponent = () => {
  const [notificationStatus, setNotificationStatus] = useState({});
  const [lastNotificationTime, setLastNotificationTime] = useState({});

  const handleNotifyUser = async (transaction) => {
    const transactionId = transaction.id;
    const now = Date.now();
    const lastNotification = lastNotificationTime[transactionId] || 0;

    // Prevent spam: Only allow notifications every 24 hours
    if (now - lastNotification < 24 * 60 * 60 * 1000) {
      Alert.alert(
        "Notification Cooldown",
        "You can only send one notification per day per user. Please wait 24 hours before sending another notification."
      );
      return;
    }

    try {
      const result = await NotificationService.sendOverdueNotification(
        transactionId
      );

      if (result.success) {
        // Update notification status
        setNotificationStatus((prev) => ({
          ...prev,
          [transactionId]: {
            notified: true,
            lastNotification: now,
          },
        }));

        // Update last notification time
        setLastNotificationTime((prev) => ({
          ...prev,
          [transactionId]: now,
        }));

        showSuccessMessage(
          `Notification sent to ${transaction.user.firstName} ${transaction.user.lastName}`
        );
      } else {
        showErrorMessage(result.message);
      }
    } catch (error) {
      showErrorMessage("Failed to send notification");
    }
  };

  const canNotify = (transaction) => {
    const transactionId = transaction.id;
    const lastNotification = lastNotificationTime[transactionId] || 0;
    const now = Date.now();
    const timeSinceLastNotification = now - lastNotification;
    const cooldownPeriod = 24 * 60 * 60 * 1000; // 24 hours

    return timeSinceLastNotification >= cooldownPeriod;
  };

  return (
    <View>
      {/* Your overdue list */}
      {overdueTransactions.map((transaction) => (
        <View key={transaction.id} style={styles.transactionItem}>
          {/* Transaction details */}

          <TouchableOpacity
            style={[
              styles.notifyButton,
              !canNotify(transaction) && styles.disabledButton,
            ]}
            onPress={() => handleNotifyUser(transaction)}
            disabled={!canNotify(transaction)}
          >
            <Text style={styles.notifyButtonText}>
              {canNotify(transaction) ? "Notify User" : "Cooldown Active"}
            </Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
};
```

---

## 👨‍🏫 **5. Teacher Book Request System**

### **5.1 Create Teacher Request Screen**

```javascript
// ✅ CREATE new screen: screens/TeacherRequestScreen.js
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  FlatList,
} from "react-native";

const TeacherRequestScreen = ({ navigation }) => {
  const [requestTitle, setRequestTitle] = useState("");
  const [requestAuthor, setRequestAuthor] = useState("");
  const [requestReason, setRequestReason] = useState("");
  const [requestPriority, setRequestPriority] = useState("MEDIUM");
  const [availableBooks, setAvailableBooks] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkAvailableBooks();
  }, []);

  const checkAvailableBooks = async () => {
    try {
      // Check if the requested book is already available
      const response = await fetch("/api/mobile/books/search", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${userToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAvailableBooks(data);
      }
    } catch (error) {
      console.error("Error checking available books:", error);
    }
  };

  const isBookAvailable = () => {
    return availableBooks.some(
      (book) =>
        book.title.toLowerCase().includes(requestTitle.toLowerCase()) &&
        book.author.toLowerCase().includes(requestAuthor.toLowerCase()) &&
        book.availableCopies > 0
    );
  };

  const handleSubmitRequest = async () => {
    if (
      !requestTitle.trim() ||
      !requestAuthor.trim() ||
      !requestReason.trim()
    ) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    // Check if book is already available
    if (isBookAvailable()) {
      Alert.alert(
        "Book Already Available",
        "This book is already available in the library. You can borrow it directly from the catalog.",
        [
          { text: "OK" },
          {
            text: "View in Catalog",
            onPress: () => navigation.navigate("BookCatalog"),
          },
        ]
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/book-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          title: requestTitle.trim(),
          author: requestAuthor.trim(),
          reason: requestReason.trim(),
          priority: requestPriority,
          requestDate: new Date().toISOString(),
          status: "PENDING",
        }),
      });

      if (response.ok) {
        Alert.alert(
          "Request Submitted",
          "Your book request has been submitted successfully. The librarian will review it.",
          [{ text: "OK", onPress: () => navigation.goBack() }]
        );
      } else {
        const error = await response.json();
        Alert.alert("Error", error.message || "Failed to submit request");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to submit request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Request New Book</Text>
      <Text style={styles.subtitle}>For Teachers Only</Text>

      <TextInput
        style={styles.input}
        placeholder="Book Title *"
        value={requestTitle}
        onChangeText={setRequestTitle}
      />

      <TextInput
        style={styles.input}
        placeholder="Author *"
        value={requestAuthor}
        onChangeText={setRequestAuthor}
      />

      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Reason for Request *"
        value={requestReason}
        onChangeText={setRequestReason}
        multiline
        numberOfLines={4}
      />

      <View style={styles.priorityContainer}>
        <Text style={styles.label}>Priority:</Text>
        <TouchableOpacity
          style={[
            styles.priorityButton,
            requestPriority === "HIGH" && styles.selectedPriority,
          ]}
          onPress={() => setRequestPriority("HIGH")}
        >
          <Text style={styles.priorityText}>High</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.priorityButton,
            requestPriority === "MEDIUM" && styles.selectedPriority,
          ]}
          onPress={() => setRequestPriority("MEDIUM")}
        >
          <Text style={styles.priorityText}>Medium</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.priorityButton,
            requestPriority === "LOW" && styles.selectedPriority,
          ]}
          onPress={() => setRequestPriority("LOW")}
        >
          <Text style={styles.priorityText}>Low</Text>
        </TouchableOpacity>
      </View>

      {isBookAvailable() && (
        <View style={styles.availabilityWarning}>
          <Text style={styles.warningText}>
            ⚠️ This book appears to be available in the library. Check the
            catalog first.
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.submitButton, loading && styles.disabledButton]}
        onPress={handleSubmitRequest}
        disabled={loading}
      >
        <Text style={styles.submitButtonText}>
          {loading ? "Submitting..." : "Submit Request"}
        </Text>
      </TouchableOpacity>
    </View>
  );
};
```

### **5.2 Add Teacher-Only Access**

```javascript
// ✅ ADD role check in your navigation
const TeacherRequestScreen = ({ navigation }) => {
  const { user } = useAuth(); // Your auth context

  useEffect(() => {
    // Check if user is a teacher
    if (user.role !== "TEACHER") {
      Alert.alert(
        "Access Denied",
        "This feature is only available for teachers.",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    }
  }, [user.role]);

  if (user.role !== "TEACHER") {
    return null; // Don't render if not a teacher
  }

  // Rest of your component...
};
```

---

## 🎨 **6. UI/UX Improvements**

### **6.1 Loading States**

```javascript
// ✅ ADD skeleton loading for all screens
import SkeletonPlaceholder from "react-native-skeleton-placeholder";

const BookCardSkeleton = () => (
  <SkeletonPlaceholder>
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonImage} />
      <View style={styles.skeletonTitle} />
      <View style={styles.skeletonAuthor} />
      <View style={styles.skeletonButton} />
    </View>
  </SkeletonPlaceholder>
);
```

### **6.2 Error Handling**

```javascript
// ✅ IMPLEMENT consistent error handling
const handleApiError = (error, context) => {
  console.error(`Error in ${context}:`, error);

  if (error.response?.status === 401) {
    // Handle unauthorized
    navigation.navigate("Login");
  } else if (error.response?.status === 403) {
    // Handle forbidden
    showErrorMessage("You do not have permission to perform this action");
  } else if (error.response?.status >= 500) {
    // Handle server errors
    showErrorMessage("Server error. Please try again later.");
  } else {
    // Handle other errors
    showErrorMessage("An unexpected error occurred. Please try again.");
  }
};
```

### **6.3 Success Messages**

```javascript
// ✅ IMPLEMENT consistent success messages
const showSuccessMessage = (message) => {
  Alert.alert("Success", message, [{ text: "OK" }]);
};

const showErrorMessage = (message) => {
  Alert.alert("Error", message, [{ text: "OK" }]);
};
```

---

## 🔧 **7. API Integration Checklist**

### **7.1 Required API Endpoints**

- ✅ `GET /api/mobile/books` - Enhanced book catalog
- ✅ `POST /api/mobile/users/{id}/books/{bookId}/reserve` - Book reservation
- ✅ `POST /api/mobile/users/{id}/books/{bookId}/report` - Report lost/damaged books
- ✅ `GET /api/mobile/users/{id}/reservations` - User reservations
- ✅ `DELETE /api/mobile/users/{id}/reservations/{reservationId}` - Cancel reservation
- ✅ `POST /api/book-requests` - Teacher book requests
- ✅ `POST /api/overdue-transactions/{id}/notify` - Send overdue notifications

### **7.2 Authentication**

```javascript
// ✅ IMPLEMENT proper authentication headers
const apiCall = async (url, options = {}) => {
  const token = await getAuthToken(); // Your token retrieval method

  return fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
};
```

---

## 📱 **8. Navigation Updates**

### **8.1 Add New Screens to Navigation**

```javascript
// ✅ UPDATE your navigation stack
import ReservationsScreen from './screens/ReservationsScreen';
import ReportBookScreen from './screens/ReportBookScreen';
import TeacherRequestScreen from './screens/TeacherRequestScreen';

// Add to your Stack Navigator
<Stack.Screen name="Reservations" component={ReservationsScreen} />
<Stack.Screen name="ReportBook" component={ReportBookScreen} />
<Stack.Screen name="TeacherRequest" component={TeacherRequestScreen} />
```

### **8.2 Update Tab Navigation**

```javascript
// ✅ ADD new tabs if needed
<Tab.Screen
  name="Reservations"
  component={ReservationsScreen}
  options={{
    tabBarIcon: ({ color, size }) => (
      <Icon name="bookmark" size={size} color={color} />
    ),
  }}
/>
```

---

## 🧪 **9. Testing Requirements**

### **9.1 Test Scenarios**

1. **Book Catalog**: Verify users cannot directly borrow books
2. **Reservation Flow**: Test reservation creation and cancellation
3. **Book Reporting**: Test lost/damaged book reporting
4. **Notification System**: Test overdue notifications with cooldown
5. **Teacher Requests**: Test book request submission and availability check
6. **Error Handling**: Test network errors and API failures

### **9.2 User Role Testing**

- **Students**: Can reserve books, report issues, view reservations
- **Teachers**: All student features + book request functionality
- **Librarians**: Full access to all features

---

## 🚀 **10. Implementation Priority**

### **Phase 1 (High Priority)**

1. ✅ Remove direct borrowing from book catalog
2. ✅ Add reservation/request buttons to book cards
3. ✅ Implement book copy status display
4. ✅ Create reservation management screen

### **Phase 2 (Medium Priority)**

1. ✅ Implement book reporting system
2. ✅ Add notification cooldown system
3. ✅ Create teacher book request screen

### **Phase 3 (Low Priority)**

1. ✅ UI/UX improvements
2. ✅ Advanced error handling
3. ✅ Performance optimizations

---

## 📞 **Support & Questions**

### **Backend API Documentation**

- All APIs are documented in the backend code
- Test endpoints using the provided test scripts
- Check console logs for debugging information

### **Common Issues**

1. **Authentication**: Ensure Bearer token is included in all requests
2. **CORS**: Backend handles CORS for mobile requests
3. **Error Handling**: Always check response status before processing data
4. **Loading States**: Implement proper loading indicators for better UX

### **Contact**

- Backend APIs are ready and tested
- All endpoints return consistent JSON responses
- Error messages are user-friendly and actionable

---

## ✅ **Final Checklist**

- [ ] Remove direct borrowing from book catalog
- [ ] Add reservation/request functionality
- [ ] Implement book copy status display
- [ ] Create reservation management screen
- [ ] Implement book reporting system
- [ ] Add notification cooldown system
- [ ] Create teacher book request screen
- [ ] Test all user roles and scenarios
- [ ] Implement proper error handling
- [ ] Add loading states and success messages

**The backend is fully ready - you just need to implement the frontend integration!** 🚀
