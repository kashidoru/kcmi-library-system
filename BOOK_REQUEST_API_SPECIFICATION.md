# Book Request API Specification

This document provides a comprehensive API specification for requesting new books to be added to the library system. This API allows users to request books that are not currently available in the system.

## Overview

The book request system enables users to:

1. Submit requests for books not available in the library
2. Track the status of their book requests
3. View their request history
4. Allow librarians to review and approve/reject requests

---

## 1) Submit New Book Request

### Endpoint

```
POST /api/book-requests
```

### Request Headers

```
Content-Type: application/json
```

### Request Body

```json
{
  "userId": "string (required)",
  "bookTitle": "string (required)",
  "author": "string (required)",
  "isbn": "string (optional)",
  "publisher": "string (required)",
  "edition": "string (optional)",
  "estimatedPrice": "number (optional, defaults to 0)",
  "justification": "string (required)",
  "priority": "LOW|MEDIUM|HIGH (optional, defaults to MEDIUM)"
}
```

### Field Validation Rules

| Field          | Required | Type   | Validation Rules                                       |
| -------------- | -------- | ------ | ------------------------------------------------------ |
| userId         | Yes      | String | Must be valid user ID                                  |
| bookTitle      | Yes      | String | Cannot be empty                                        |
| author         | Yes      | String | Cannot be empty                                        |
| isbn           | No       | String | Optional ISBN                                          |
| publisher      | Yes      | String | Cannot be empty                                        |
| edition        | No       | String | Optional edition information                           |
| estimatedPrice | No       | Number | Optional price estimate, defaults to 0                 |
| justification  | Yes      | String | Cannot be empty                                        |
| priority       | No       | String | Must be one of: LOW, MEDIUM, HIGH (defaults to MEDIUM) |

### Response Format

#### Success Response (201 Created)

```json
{
  "id": "uuid",
  "userId": "usr_123",
  "bookTitle": "Clean Architecture",
  "author": "Robert C. Martin",
  "isbn": "9780134494166",
  "publisher": "Pearson",
  "edition": "1",
  "estimatedPrice": 2500,
  "justification": "Required for Software Engineering course",
  "priority": "HIGH",
  "status": "PENDING",
  "dateRequested": "2024-09-10T10:11:12.000Z",
  "dateReviewed": null,
  "reviewedBy": null,
  "adminStatus": null,
  "notes": null,
  "user": {
    "id": "usr_123",
    "firstName": "Jane",
    "lastName": "Teacher",
    "email": "jane@school.edu",
    "role": "TEACHER",
    "department": "IT"
  }
}
```

#### Duplicate Request Response (200 OK)

```json
{
  "message": "Duplicate book request suppressed"
}
```

#### Error Response (400 Bad Request)

```json
{
  "error": "Missing required fields"
}
```

#### Error Response (500 Internal Server Error)

```json
{
  "error": "Failed to create book request"
}
```

### Implementation Example (React Native/JavaScript)

```javascript
const submitBookRequest = async (requestData) => {
  try {
    // Validate required fields
    if (!requestData.userId) {
      throw new Error("User ID is required");
    }

    if (!requestData.bookTitle || requestData.bookTitle.trim().length === 0) {
      throw new Error("Book title is required");
    }

    if (!requestData.author || requestData.author.trim().length === 0) {
      throw new Error("Author is required");
    }

    if (!requestData.publisher || requestData.publisher.trim().length === 0) {
      throw new Error("Publisher is required");
    }

    if (
      !requestData.justification ||
      requestData.justification.trim().length === 0
    ) {
      throw new Error("Justification is required");
    }

    // Validate priority if provided
    if (
      requestData.priority &&
      !["LOW", "MEDIUM", "HIGH"].includes(requestData.priority)
    ) {
      throw new Error("Priority must be LOW, MEDIUM, or HIGH");
    }

    const response = await fetch("/api/book-requests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestData),
    });

    const data = await response.json();

    if (
      response.status === 200 &&
      data.message &&
      data.message.includes("Duplicate")
    ) {
      // Handle duplicate request - show non-error message
      return { duplicate: true, message: data.message };
    }

    if (!response.ok) {
      throw new Error(data.error || `HTTP error! status: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error("Error submitting book request:", error);
    throw error;
  }
};
```

---

## 2) Get User's Book Requests

### Endpoint

```
GET /api/book-requests?status={status}&userId={userId}
```

### Query Parameters

| Parameter | Type   | Required | Default | Description                                             |
| --------- | ------ | -------- | ------- | ------------------------------------------------------- |
| status    | String | No       | all     | Filter by status: PENDING, APPROVED, REJECTED, all      |
| userId    | String | No       | -       | Filter by user ID (omit for admin view of all requests) |

### Response Format

```json
[
  {
    "id": "uuid",
    "requesterName": "Jane Teacher",
    "requesterEmail": "jane@school.edu",
    "requesterRole": "TEACHER",
    "requesterDepartment": "IT",
    "bookTitle": "Clean Architecture",
    "author": "Robert C. Martin",
    "isbn": "9780134494166",
    "publisher": "Pearson",
    "edition": "1",
    "estimatedPrice": 2500,
    "justification": "Required for Software Engineering course",
    "priority": "HIGH",
    "status": "PENDING",
    "dateRequested": "2024-09-10T10:11:12.000Z",
    "dateReviewed": null,
    "reviewedBy": null,
    "adminStatus": null,
    "notes": null
  }
]
```

---

## 3) Review/Update Book Request (Admin Only)

### Endpoint

```
PATCH /api/book-requests
```

### Request Body

```json
{
  "id": "string (required)",
  "status": "APPROVED|REJECTED (required)",
  "reviewedBy": "string (required)",
  "adminStatus": "string (optional)",
  "notes": "string (optional)"
}
```

### Response Format

```json
{
  "id": "uuid",
  "userId": "usr_123",
  "bookTitle": "Clean Architecture",
  "author": "Robert C. Martin",
  "isbn": "9780134494166",
  "publisher": "Pearson",
  "edition": "1",
  "estimatedPrice": 2500,
  "justification": "Required for Software Engineering course",
  "priority": "HIGH",
  "status": "APPROVED",
  "dateRequested": "2024-09-10T10:11:12.000Z",
  "dateReviewed": "2024-09-11T14:20:00.000Z",
  "reviewedBy": "admin_001",
  "adminStatus": "For Q4 procurement",
  "notes": "Approved for purchase",
  "user": {
    "id": "usr_123",
    "firstName": "Jane",
    "lastName": "Teacher",
    "email": "jane@school.edu",
    "role": "TEACHER",
    "department": "IT"
  }
}
```

---

## 4) Book Request Form Component

### React Native Implementation

```javascript
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  Picker,
} from "react-native";

const BookRequestForm = ({ userId, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    userId: userId,
    bookTitle: "",
    author: "",
    isbn: "",
    publisher: "",
    edition: "",
    estimatedPrice: "",
    justification: "",
    priority: "MEDIUM",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};

    if (!formData.bookTitle.trim()) {
      newErrors.bookTitle = "Book title is required";
    }

    if (!formData.author.trim()) {
      newErrors.author = "Author is required";
    }

    if (!formData.publisher.trim()) {
      newErrors.publisher = "Publisher is required";
    }

    if (!formData.justification.trim()) {
      newErrors.justification = "Justification is required";
    }

    if (formData.estimatedPrice && isNaN(parseFloat(formData.estimatedPrice))) {
      newErrors.estimatedPrice = "Estimated price must be a valid number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert(
        "Validation Error",
        "Please fix the errors before submitting"
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const requestData = {
        ...formData,
        estimatedPrice: formData.estimatedPrice
          ? parseFloat(formData.estimatedPrice)
          : 0,
      };

      const result = await submitBookRequest(requestData);

      if (result.duplicate) {
        Alert.alert(
          "Duplicate Request",
          "A similar request was recently submitted. Please wait before submitting another request.",
          [{ text: "OK" }]
        );
      } else {
        Alert.alert(
          "Success",
          "Your book request has been submitted successfully!",
          [{ text: "OK", onPress: onSuccess }]
        );
      }
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Request New Book</Text>

      {/* Required Fields */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Required Information</Text>

        <Text style={styles.label}>Book Title *</Text>
        <TextInput
          style={[styles.input, errors.bookTitle && styles.inputError]}
          value={formData.bookTitle}
          onChangeText={(value) => updateFormData("bookTitle", value)}
          placeholder="Enter book title"
        />
        {errors.bookTitle && (
          <Text style={styles.errorText}>{errors.bookTitle}</Text>
        )}

        <Text style={styles.label}>Author *</Text>
        <TextInput
          style={[styles.input, errors.author && styles.inputError]}
          value={formData.author}
          onChangeText={(value) => updateFormData("author", value)}
          placeholder="Enter author name"
        />
        {errors.author && <Text style={styles.errorText}>{errors.author}</Text>}

        <Text style={styles.label}>Publisher *</Text>
        <TextInput
          style={[styles.input, errors.publisher && styles.inputError]}
          value={formData.publisher}
          onChangeText={(value) => updateFormData("publisher", value)}
          placeholder="Enter publisher name"
        />
        {errors.publisher && (
          <Text style={styles.errorText}>{errors.publisher}</Text>
        )}

        <Text style={styles.label}>Justification *</Text>
        <TextInput
          style={[styles.textArea, errors.justification && styles.inputError]}
          value={formData.justification}
          onChangeText={(value) => updateFormData("justification", value)}
          placeholder="Explain why you need this book"
          multiline
          numberOfLines={4}
        />
        {errors.justification && (
          <Text style={styles.errorText}>{errors.justification}</Text>
        )}
      </View>

      {/* Optional Fields */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Additional Information (Optional)
        </Text>

        <Text style={styles.label}>ISBN</Text>
        <TextInput
          style={styles.input}
          value={formData.isbn}
          onChangeText={(value) => updateFormData("isbn", value)}
          placeholder="978-1234567890"
        />

        <Text style={styles.label}>Edition</Text>
        <TextInput
          style={styles.input}
          value={formData.edition}
          onChangeText={(value) => updateFormData("edition", value)}
          placeholder="1st Edition, 2nd Edition, etc."
        />

        <Text style={styles.label}>Estimated Price</Text>
        <TextInput
          style={[styles.input, errors.estimatedPrice && styles.inputError]}
          value={formData.estimatedPrice}
          onChangeText={(value) => updateFormData("estimatedPrice", value)}
          placeholder="0"
          keyboardType="numeric"
        />
        {errors.estimatedPrice && (
          <Text style={styles.errorText}>{errors.estimatedPrice}</Text>
        )}

        <Text style={styles.label}>Priority</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={formData.priority}
            onValueChange={(value) => updateFormData("priority", value)}
            style={styles.picker}
          >
            <Picker.Item label="Low" value="LOW" />
            <Picker.Item label="Medium" value="MEDIUM" />
            <Picker.Item label="High" value="HIGH" />
          </Picker>
        </View>
      </View>

      {/* Submit Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.submitButton,
            isSubmitting && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          <Text style={styles.submitButtonText}>
            {isSubmitting ? "Submitting..." : "Submit Request"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#333",
  },
  section: {
    marginBottom: 25,
    backgroundColor: "white",
    padding: 15,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 5,
    color: "#555",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  inputError: {
    borderColor: "#e74c3c",
  },
  textArea: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 10,
    backgroundColor: "#fff",
    height: 80,
    textAlignVertical: "top",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  picker: {
    height: 50,
  },
  errorText: {
    color: "#e74c3c",
    fontSize: 14,
    marginBottom: 10,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    marginBottom: 30,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#6c757d",
    padding: 15,
    borderRadius: 8,
    marginRight: 10,
    alignItems: "center",
  },
  cancelButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  submitButton: {
    flex: 1,
    backgroundColor: "#007bff",
    padding: 15,
    borderRadius: 8,
    marginLeft: 10,
    alignItems: "center",
  },
  submitButtonDisabled: {
    backgroundColor: "#6c757d",
  },
  submitButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default BookRequestForm;
```

---

## 5) Book Request List Component

```javascript
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
} from "react-native";

const BookRequestList = ({ userId, navigation }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRequests = async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else setLoading(true);

      const response = await fetch(`/api/book-requests?userId=${userId}`, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setRequests(data);
    } catch (error) {
      console.error("Error fetching requests:", error);
      Alert.alert("Error", "Failed to fetch book requests");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [userId]);

  const handleRefresh = () => {
    fetchRequests(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "PENDING":
        return "#ffc107";
      case "APPROVED":
        return "#28a745";
      case "REJECTED":
        return "#dc3545";
      default:
        return "#6c757d";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "PENDING":
        return "Under Review";
      case "APPROVED":
        return "Approved";
      case "REJECTED":
        return "Rejected";
      default:
        return "Unknown";
    }
  };

  const renderRequestItem = ({ item }) => (
    <TouchableOpacity
      style={styles.requestItem}
      onPress={() =>
        navigation.navigate("RequestDetails", { requestId: item.id })
      }
    >
      <View style={styles.requestHeader}>
        <Text style={styles.bookTitle} numberOfLines={2}>
          {item.bookTitle}
        </Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) },
          ]}
        >
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>

      <Text style={styles.bookAuthor}>by {item.author}</Text>

      <View style={styles.requestDetails}>
        <Text style={styles.requestDate}>
          Requested: {new Date(item.dateRequested).toLocaleDateString()}
        </Text>
        {item.priority && (
          <Text style={styles.priority}>Priority: {item.priority}</Text>
        )}
      </View>

      {item.notes && (
        <Text style={styles.librarianNotes} numberOfLines={2}>
          {item.notes}
        </Text>
      )}
    </TouchableOpacity>
  );

  if (loading && requests.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading requests...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderRequestItem}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No book requests found</Text>
            <TouchableOpacity
              style={styles.newRequestButton}
              onPress={() => navigation.navigate("NewRequest")}
            >
              <Text style={styles.newRequestButtonText}>Make a Request</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#666",
  },
  requestItem: {
    backgroundColor: "white",
    margin: 10,
    padding: 15,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  bookTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
    marginRight: 10,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  bookAuthor: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  requestDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  requestDate: {
    fontSize: 12,
    color: "#888",
  },
  priority: {
    fontSize: 12,
    color: "#888",
    fontWeight: "bold",
  },
  librarianNotes: {
    fontSize: 12,
    color: "#555",
    fontStyle: "italic",
    marginTop: 5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
    marginBottom: 20,
  },
  newRequestButton: {
    backgroundColor: "#007bff",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  newRequestButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default BookRequestList;
```

---

## 6) Error Handling

### Common Error Scenarios

1. **Validation Errors (400)**

```javascript
const handleValidationError = (error) => {
  Alert.alert("Validation Error", error.error || "Missing required fields");
};
```

2. **Duplicate Request (200)**

```javascript
const handleDuplicateRequest = (data) => {
  Alert.alert(
    "Duplicate Request",
    "A similar request was recently submitted. Please wait before submitting another request.",
    [{ text: "OK" }]
  );
};
```

3. **Network Errors**

```javascript
const handleNetworkError = (error) => {
  if (error.name === "TypeError" && error.message.includes("fetch")) {
    Alert.alert(
      "Connection Error",
      "Please check your internet connection and try again.",
      [{ text: "Retry", onPress: () => retryAction() }]
    );
  } else {
    Alert.alert("Error", error.message);
  }
};
```

---

## 7) Testing Scenarios

### Test Cases

1. **Valid Request Submission**

   - All required fields provided (userId, bookTitle, author, publisher, justification)
   - Should return 201 with request object

2. **Validation Errors**

   - Missing required fields
   - Should return 400 with error message

3. **Duplicate Request**

   - Same book title, author, publisher, edition within 10 seconds
   - Should return 200 with duplicate message

4. **Request Status Updates**
   - PENDING → APPROVED (admin review)
   - PENDING → REJECTED (admin review)

---

## 8) Sample API Calls

### Submit Book Request

```bash
curl -X POST "https://your-api.com/api/book-requests" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "usr_123",
    "bookTitle": "Clean Architecture",
    "author": "Robert C. Martin",
    "isbn": "9780134494166",
    "publisher": "Pearson",
    "edition": "1",
    "estimatedPrice": 2500,
    "justification": "Required for Software Engineering course",
    "priority": "HIGH"
  }'
```

### Get User's Requests

```bash
curl -X GET "https://your-api.com/api/book-requests?userId=usr_123&status=pending" \
  -H "Content-Type: application/json"
```

### Review Request (Admin)

```bash
curl -X PATCH "https://your-api.com/api/book-requests" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "uuid",
    "status": "APPROVED",
    "reviewedBy": "admin_001",
    "adminStatus": "For Q4 procurement",
    "notes": "Approved for purchase"
  }'
```

---

## 9) Integration Checklist

### Backend Integration

- [ ] Use correct endpoint: `POST /api/book-requests`
- [ ] Include `Content-Type: application/json` header
- [ ] Validate all required fields on client side
- [ ] Handle validation errors (400)
- [ ] Handle duplicate requests (200 with message)
- [ ] Handle network errors gracefully

### UI/UX Requirements

- [ ] Show clear form validation messages
- [ ] Display request status with appropriate colors
- [ ] Show loading states during API calls
- [ ] Implement pull-to-refresh for request list
- [ ] Handle empty states gracefully
- [ ] Show success/error messages after submission

### Data Flow

- [ ] Fetch user's requests on app load
- [ ] Refresh request list after creating new request
- [ ] Show request status updates
- [ ] Display admin notes when available

---

## Notes

- All timestamps are in ISO 8601 format
- Duplicate requests are detected by book title, author, publisher, and edition within 10 seconds
- Request priority affects processing order (HIGH requests processed first)
- Admin can review and update request status with notes
- Idempotency is handled automatically by the backend
- All required fields must be provided to prevent errors
