# 📱 Mobile Borrowing Request Implementation Guide

## 🚨 **CRITICAL: Mobile Team Must Read This Document**

This document outlines the **new borrowing request system** that allows mobile users to request books that are available for borrowing. This is different from the reservation system - it's for books that are currently available.

---

## 📋 **What is the Borrowing Request System?**

### **Purpose:**

- Users can request to borrow books that are **currently available** in the library
- Librarians review and approve/reject these requests
- Once approved, users can pick up the book from the library
- This streamlines the borrowing process for available books

### **Key Differences from Reservations:**

- **Reservations**: For books that are NOT available (all copies borrowed)
- **Borrowing Requests**: For books that ARE available (have available copies)

---

## 🔧 **Required Mobile Implementation Changes**

### **1. New API Endpoints**

#### **A. Create Borrow Request**

**Endpoint:** `POST /api/mobile/users/{userId}/books/{bookId}/borrow-request`

**Request Body:**

```json
{
  "expectedReturnDate": "2025-02-15T00:00:00.000Z",
  "initialCondition": "GOOD",
  "conditionNotes": "Book looks in good condition",
  "requestNotes": "Need this book for research project"
}
```

**Validation Rules:**

- `expectedReturnDate` is **REQUIRED** (ISO date string)
- `initialCondition` is **OPTIONAL** (EXCELLENT, GOOD, FAIR, POOR, DAMAGED)
- `conditionNotes` is **OPTIONAL** (additional condition notes)
- `requestNotes` is **OPTIONAL** (user's reason for borrowing)

**Success Response:**

```json
{
  "success": true,
  "message": "Borrow request submitted successfully",
  "data": {
    "requestId": "borrow_req_1234567890_abc123",
    "bookId": "book-1",
    "userId": "user-1",
    "requestDate": "2025-01-27T10:00:00.000Z",
    "expectedReturnDate": "2025-02-15T00:00:00.000Z",
    "status": "PENDING",
    "initialCondition": "GOOD",
    "conditionNotes": "Book looks in good condition",
    "requestNotes": "Need this book for research project",
    "book": {
      "id": "book-1",
      "title": "Mathematics 101",
      "author": "John Doe",
      "isbn": "1234567890"
    },
    "user": {
      "id": "user-1",
      "firstName": "Jane",
      "lastName": "Smith",
      "email": "jane@example.com",
      "role": "STUDENT"
    }
  }
}
```

**Error Responses:**

```json
{
  "success": false,
  "error": {
    "code": "NO_AVAILABLE_COPIES",
    "message": "No available copies of this book. Please use the reservation system instead."
  }
}
```

#### **B. Get User's Borrow Requests**

**Endpoint:** `GET /api/mobile/users/{userId}/borrow-requests?status={all|PENDING|APPROVED|REJECTED|CANCELLED}`

**Query Parameters:**

- `status` (optional): Filter by status (default: 'all')

**Response:**

```json
{
  "success": true,
  "data": {
    "requests": [
      {
        "id": "borrow_req_1234567890_abc123",
        "bookId": "book-1",
        "bookTitle": "Mathematics 101",
        "bookAuthor": "John Doe",
        "bookCover": "",
        "status": "PENDING",
        "requestDate": "2025-01-27T10:00:00.000Z",
        "expectedReturnDate": "2025-02-15T00:00:00.000Z",
        "processedDate": null,
        "initialCondition": "GOOD",
        "conditionNotes": "Book looks in good condition",
        "requestNotes": "Need this book for research project",
        "processedBy": null,
        "rejectionReason": null,
        "daysUntilExpected": 19
      }
    ]
  }
}
```

#### **C. Cancel Borrow Request**

**Endpoint:** `DELETE /api/mobile/users/{userId}/borrow-requests`

**Request Body:**

```json
{
  "requestId": "borrow_req_1234567890_abc123",
  "reason": "No longer needed"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Borrow request cancelled successfully",
  "data": {
    "requestId": "borrow_req_1234567890_abc123",
    "status": "CANCELLED",
    "processedDate": "2025-01-27T11:00:00.000Z"
  }
}
```

---

## 🎨 **UI Implementation Requirements**

### **1. Book Detail Screen Changes**

#### **Add Borrow Request Button**

```typescript
// In your book detail screen
const BookDetailScreen = () => {
  const [book, setBook] = useState(null);
  const [availableCopies, setAvailableCopies] = useState(0);
  const [hasActiveRequest, setHasActiveRequest] = useState(false);

  // Check if book has available copies
  const canRequestBorrow = availableCopies > 0 && !hasActiveRequest;

  return (
    <View>
      {/* Existing book details */}

      {/* Borrow Request Button */}
      {canRequestBorrow && (
        <Button
          title="Request to Borrow"
          onPress={() => showBorrowRequestModal()}
          style={styles.borrowRequestButton}
        />
      )}

      {/* Reservation Button (for unavailable books) */}
      {availableCopies === 0 && (
        <Button
          title="Reserve Book"
          onPress={() => showReservationModal()}
          style={styles.reserveButton}
        />
      )}
    </View>
  );
};
```

### **2. Borrow Request Modal**

```typescript
const BorrowRequestModal = ({ book, onClose, onSuccess }) => {
  const [expectedReturnDate, setExpectedReturnDate] = useState("");
  const [initialCondition, setInitialCondition] = useState("GOOD");
  const [requestNotes, setRequestNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const submitBorrowRequest = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/mobile/users/${userId}/books/${book.id}/borrow-request`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            expectedReturnDate,
            initialCondition,
            requestNotes,
          }),
        }
      );

      const data = await response.json();

      if (data.success) {
        onSuccess(data.data);
        onClose();
      } else {
        Alert.alert("Error", data.error?.message || "Failed to submit request");
      }
    } catch (error) {
      Alert.alert("Error", "Network error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={true} animationType="slide">
      <View style={styles.modalContainer}>
        <Text style={styles.modalTitle}>Request to Borrow</Text>
        <Text style={styles.bookTitle}>{book.title}</Text>

        {/* Expected Return Date */}
        <Text style={styles.label}>Expected Return Date</Text>
        <DatePicker
          date={expectedReturnDate}
          onDateChange={setExpectedReturnDate}
          minimumDate={new Date()}
          maximumDate={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)} // 30 days max
        />

        {/* Initial Condition */}
        <Text style={styles.label}>Book Condition</Text>
        <Picker
          selectedValue={initialCondition}
          onValueChange={setInitialCondition}
        >
          <Picker.Item label="Excellent" value="EXCELLENT" />
          <Picker.Item label="Good" value="GOOD" />
          <Picker.Item label="Fair" value="FAIR" />
          <Picker.Item label="Poor" value="POOR" />
          <Picker.Item label="Damaged" value="DAMAGED" />
        </Picker>

        {/* Request Notes */}
        <Text style={styles.label}>Notes (Optional)</Text>
        <TextInput
          style={styles.notesInput}
          value={requestNotes}
          onChangeText={setRequestNotes}
          placeholder="Why do you need this book?"
          multiline
          numberOfLines={3}
        />

        <View style={styles.buttonContainer}>
          <Button title="Cancel" onPress={onClose} />
          <Button
            title={loading ? "Submitting..." : "Submit Request"}
            onPress={submitBorrowRequest}
            disabled={loading || !expectedReturnDate}
          />
        </View>
      </View>
    </Modal>
  );
};
```

### **3. Borrow Requests List Screen**

```typescript
const BorrowRequestsScreen = () => {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }

      const response = await fetch(
        `/api/mobile/users/${userId}/borrow-requests?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        setRequests(data.data.requests);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load requests");
    } finally {
      setLoading(false);
    }
  };

  const cancelRequest = async (requestId) => {
    try {
      const response = await fetch(
        `/api/mobile/users/${userId}/borrow-requests`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            requestId,
            reason: "Cancelled by user",
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        fetchRequests(); // Refresh the list
      }
    } catch (error) {
      Alert.alert("Error", "Failed to cancel request");
    }
  };

  return (
    <View style={styles.container}>
      {/* Status Filter */}
      <Picker selectedValue={statusFilter} onValueChange={setStatusFilter}>
        <Picker.Item label="All Requests" value="all" />
        <Picker.Item label="Pending" value="PENDING" />
        <Picker.Item label="Approved" value="APPROVED" />
        <Picker.Item label="Rejected" value="REJECTED" />
        <Picker.Item label="Cancelled" value="CANCELLED" />
      </Picker>

      {/* Requests List */}
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.requestCard}>
            <Text style={styles.bookTitle}>{item.bookTitle}</Text>
            <Text style={styles.author}>{item.bookAuthor}</Text>

            <View style={styles.statusContainer}>
              <Text
                style={[styles.status, { color: getStatusColor(item.status) }]}
              >
                {item.status}
              </Text>
            </View>

            <Text style={styles.requestDate}>
              Requested: {new Date(item.requestDate).toLocaleDateString()}
            </Text>

            {item.expectedReturnDate && (
              <Text style={styles.returnDate}>
                Expected Return:{" "}
                {new Date(item.expectedReturnDate).toLocaleDateString()}
              </Text>
            )}

            {item.requestNotes && (
              <Text style={styles.notes}>{item.requestNotes}</Text>
            )}

            {item.status === "PENDING" && (
              <Button
                title="Cancel Request"
                onPress={() => cancelRequest(item.id)}
                style={styles.cancelButton}
              />
            )}
          </View>
        )}
        refreshing={loading}
        onRefresh={fetchRequests}
      />
    </View>
  );
};
```

---

## 🔄 **Integration with Existing Features**

### **1. Update Book Availability Check**

```typescript
// In your book search/listing
const checkBookAvailability = async (bookId) => {
  try {
    const response = await fetch(`/api/mobile/books/${bookId}`);
    const data = await response.json();

    if (data.success) {
      const book = data.data;
      const availableCopies =
        book.copies?.filter((copy) => copy.status === "AVAILABLE").length || 0;

      return {
        isAvailable: availableCopies > 0,
        availableCopies,
        canReserve: availableCopies === 0,
      };
    }
  } catch (error) {
    console.error("Error checking availability:", error);
  }
};
```

### **2. Update Dashboard Stats**

```typescript
// Add borrow requests to dashboard stats
const fetchDashboardStats = async () => {
  try {
    const response = await fetch(`/api/mobile/users/${userId}/dashboard-stats`);
    const data = await response.json();

    if (data.success) {
      const stats = data.data;

      // Add borrow requests count
      const requestsResponse = await fetch(
        `/api/mobile/users/${userId}/borrow-requests?status=PENDING`
      );
      const requestsData = await requestsResponse.json();

      const pendingRequests = requestsData.success
        ? requestsData.data.requests.length
        : 0;

      setDashboardStats({
        ...stats,
        pendingBorrowRequests: pendingRequests,
      });
    }
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
  }
};
```

---

## 📱 **Navigation Updates**

### **Add Borrow Requests to Main Navigation**

```typescript
// In your main navigation
const MainNavigator = () => {
  return (
    <Tab.Navigator>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Books" component={BooksScreen} />
      <Tab.Screen name="Borrowed" component={BorrowedBooksScreen} />
      <Tab.Screen name="Requests" component={BorrowRequestsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};
```

---

## 🚨 **Important Notes**

### **1. Error Handling**

- Always handle network errors gracefully
- Show appropriate error messages to users
- Implement retry mechanisms for failed requests

### **2. Validation**

- Validate expected return date (should be in the future)
- Check if user has overdue books before allowing requests
- Verify borrowing limits before submitting requests

### **3. User Experience**

- Show loading states during API calls
- Provide clear feedback for successful/failed operations
- Allow users to cancel pending requests
- Show request status clearly

### **4. Security**

- Always include authentication tokens in API requests
- Validate user permissions before allowing requests
- Sanitize user input to prevent injection attacks

---

## 🧪 **Testing Checklist**

### **Functional Testing**

- [ ] Submit borrow request for available book
- [ ] Submit borrow request for unavailable book (should show error)
- [ ] View list of borrow requests
- [ ] Filter requests by status
- [ ] Cancel pending request
- [ ] Handle network errors gracefully

### **Edge Cases**

- [ ] User with overdue books tries to request
- [ ] User at borrowing limit tries to request
- [ ] Book becomes unavailable after request is submitted
- [ ] Network connectivity issues

### **UI/UX Testing**

- [ ] Loading states work correctly
- [ ] Error messages are clear and helpful
- [ ] Success feedback is appropriate
- [ ] Navigation flows are intuitive

---

## 📞 **Support**

If you encounter any issues during implementation:

1. **Check the API responses** - All endpoints return detailed error messages
2. **Verify authentication** - Ensure tokens are included in requests
3. **Test with different user roles** - Students vs Teachers may have different limits
4. **Check network connectivity** - Implement proper error handling

---

## 🎯 **Success Criteria**

The implementation is successful when:

1. ✅ Users can request to borrow available books
2. ✅ Users can view their borrow request status
3. ✅ Users can cancel pending requests
4. ✅ Librarians can see and process requests in the web interface
5. ✅ Approved requests automatically create borrow transactions
6. ✅ Users receive appropriate feedback for all actions
7. ✅ Error handling works for all edge cases

---

**Last Updated:** January 27, 2025  
**Version:** 1.0  
**Status:** ✅ Ready for Implementation
