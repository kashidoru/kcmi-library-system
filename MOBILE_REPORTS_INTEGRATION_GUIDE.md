# Mobile Reports Integration Guide

This guide provides step-by-step instructions for the mobile team to properly integrate with the lost/damaged reports system, including how to fetch existing reports and display them to users.

## Overview

The mobile app needs to:

1. Fetch user's existing reports from the backend
2. Display report status and details
3. Allow users to create new reports
4. Show payment/fine information for reports

---

## 1) Fetch User's Existing Reports

### Endpoint

```
GET /api/lost-damaged-reports?userId={userId}&status=all
```

### Request Headers

```
Authorization: Bearer {token}
Content-Type: application/json
```

### Response Format

```json
{
  "success": true,
  "data": [
    {
      "id": "report_123",
      "reportType": "LOST|DAMAGED",
      "borrowerName": "John Doe",
      "borrowerEmail": "john@example.com",
      "borrowerRole": "STUDENT",
      "bookTitle": "College English: Communication Skills",
      "bookAuthor": "Cruz, Juan P [Et.Al.]",
      "bookId": "book_abc",
      "bookIsbn": "978-1234567890",
      "bookCopyId": "copy_001",
      "bookCopyNumber": 1,
      "bookCopyCondition": "GOOD",
      "transactionId": "bt_123",
      "borrowDate": "2025-01-01T00:00:00.000Z",
      "dueDate": "2025-01-15T00:00:00.000Z",
      "reportDate": "2025-01-10T00:00:00.000Z",
      "reportedBy": "USER|LIBRARIAN",
      "description": "Book was lost during commute",
      "replacementCost": 500,
      "fineAmount": 500,
      "status": "PENDING|RESOLVED",
      "resolutionDate": "2025-01-12T00:00:00.000Z",
      "resolutionType": "FINE_PAID|WAIVED",
      "resolutionNotes": "Fine paid in full",
      "librarianName": "Jane Librarian"
    }
  ]
}
```

### Implementation Example (React Native/JavaScript)

```javascript
const fetchUserReports = async (userId, token) => {
  try {
    const response = await fetch(
      `/api/lost-damaged-reports?userId=${userId}&status=all`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching reports:", error);
    throw error;
  }
};
```

---

## 2) Display Reports in Mobile UI

### Report Status Mapping

Map backend statuses to user-friendly display:

```javascript
const getStatusDisplay = (status, resolutionType) => {
  switch (status) {
    case "PENDING":
      return {
        text: "Under Review",
        color: "#FFA500", // Orange
        icon: "clock",
      };
    case "RESOLVED":
      if (resolutionType === "FINE_PAID") {
        return {
          text: "Fine Paid",
          color: "#28A745", // Green
          icon: "check-circle",
        };
      } else if (resolutionType === "WAIVED") {
        return {
          text: "Fine Waived",
          color: "#17A2B8", // Blue
          icon: "info-circle",
        };
      }
      return {
        text: "Resolved",
        color: "#28A745",
        icon: "check-circle",
      };
    default:
      return {
        text: "Unknown",
        color: "#6C757D", // Gray
        icon: "question-circle",
      };
  }
};
```

### Report List Component Structure

```javascript
const ReportItem = ({ report }) => {
  const statusDisplay = getStatusDisplay(report.status, report.resolutionType);

  return (
    <View style={styles.reportItem}>
      <View style={styles.reportHeader}>
        <Text style={styles.bookTitle}>{report.bookTitle}</Text>
        <View
          style={[styles.statusBadge, { backgroundColor: statusDisplay.color }]}
        >
          <Text style={styles.statusText}>{statusDisplay.text}</Text>
        </View>
      </View>

      <Text style={styles.bookAuthor}>by {report.bookAuthor}</Text>
      <Text style={styles.copyInfo}>Copy #{report.bookCopyNumber}</Text>

      <View style={styles.reportDetails}>
        <Text style={styles.reportType}>
          {report.reportType === "LOST" ? "📚 Lost" : "🔧 Damaged"}
        </Text>
        <Text style={styles.reportDate}>
          Reported: {new Date(report.reportDate).toLocaleDateString()}
        </Text>
        {report.description && (
          <Text style={styles.description}>{report.description}</Text>
        )}
      </View>

      {report.fineAmount > 0 && (
        <View style={styles.fineInfo}>
          <Text style={styles.fineAmount}>Fine: ₱{report.fineAmount}</Text>
          {report.status === "PENDING" && (
            <TouchableOpacity style={styles.payButton}>
              <Text style={styles.payButtonText}>View Fine Details</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};
```

---

## 3) Create New Report

### Endpoint

```
POST /api/mobile/users/{userId}/books/{bookId}/report
```

### Request Headers

```
Authorization: Bearer {token}
Content-Type: application/json
```

### Request Body

```json
{
  "reportType": "LOST|DAMAGED",
  "description": "Optional description of what happened",
  "reportDate": "2025-01-10T00:00:00.000Z" // Optional, defaults to now
}
```

### Response Format

```json
{
  "success": true,
  "data": {
    "reportId": "report_123",
    "bookId": "book_abc",
    "reportType": "LOST",
    "description": "Book was lost during commute",
    "status": "PENDING",
    "reportDate": "2025-01-10T00:00:00.000Z"
  }
}
```

### Implementation Example

```javascript
const createReport = async (userId, bookId, reportType, description, token) => {
  try {
    const response = await fetch(
      `/api/mobile/users/${userId}/books/${bookId}/report`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reportType: reportType.toUpperCase(),
          description: description || "",
          reportDate: new Date().toISOString(),
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.message || `HTTP error! status: ${response.status}`
      );
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error creating report:", error);
    throw error;
  }
};
```

---

## 4) Handle Report Creation Flow

### Step-by-Step Implementation

1. **Get Active Borrows First**

```javascript
const getActiveBorrows = async (userId, token) => {
  const response = await fetch(
    `/api/mobile/users/${userId}/books?status=borrowed`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return response.json();
};
```

2. **Show Borrowed Books List**

```javascript
const BorrowedBooksList = ({ userId, token, onReportBook }) => {
  const [borrowedBooks, setBorrowedBooks] = useState([]);

  useEffect(() => {
    getActiveBorrows(userId, token).then((data) => {
      setBorrowedBooks(data.data?.books || []);
    });
  }, [userId, token]);

  return (
    <FlatList
      data={borrowedBooks}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.bookItem}
          onPress={() => onReportBook(item)}
        >
          <Text style={styles.bookTitle}>{item.bookTitle}</Text>
          <Text style={styles.dueDate}>
            Due: {new Date(item.dueDate).toLocaleDateString()}
          </Text>
          <Text style={styles.reportButton}>Report Issue</Text>
        </TouchableOpacity>
      )}
    />
  );
};
```

3. **Report Form Component**

```javascript
const ReportForm = ({ book, userId, token, onSuccess, onCancel }) => {
  const [reportType, setReportType] = useState("LOST");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await createReport(userId, book.bookId, reportType, description, token);
      onSuccess();
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.reportForm}>
      <Text style={styles.formTitle}>Report Book Issue</Text>
      <Text style={styles.bookInfo}>{book.bookTitle}</Text>

      <View style={styles.reportTypeContainer}>
        <Text style={styles.label}>Report Type:</Text>
        <View style={styles.radioGroup}>
          <TouchableOpacity
            style={[
              styles.radioButton,
              reportType === "LOST" && styles.radioSelected,
            ]}
            onPress={() => setReportType("LOST")}
          >
            <Text style={styles.radioText}>Lost Book</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.radioButton,
              reportType === "DAMAGED" && styles.radioSelected,
            ]}
            onPress={() => setReportType("DAMAGED")}
          >
            <Text style={styles.radioText}>Damaged Book</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TextInput
        style={styles.descriptionInput}
        placeholder="Describe what happened (optional)"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={3}
      />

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
            {isSubmitting ? "Submitting..." : "Submit Report"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
```

---

## 5) Error Handling

### Common Error Scenarios

1. **User Not Borrowing Book (403)**

```javascript
if (response.status === 403) {
  Alert.alert(
    "Cannot Report",
    "You can only report books you currently have borrowed.",
    [{ text: "OK" }]
  );
  return;
}
```

2. **Duplicate Report Prevention**
   The backend now handles duplicates automatically, but you can still show a message:

```javascript
const handleSubmit = async () => {
  try {
    const result = await createReport(
      userId,
      bookId,
      reportType,
      description,
      token
    );
    Alert.alert(
      "Report Submitted",
      "Your report has been submitted successfully.",
      [{ text: "OK", onPress: () => navigation.goBack() }]
    );
  } catch (error) {
    if (error.message.includes("already reported")) {
      Alert.alert("Already Reported", "You have already reported this book.");
    } else {
      Alert.alert("Error", error.message);
    }
  }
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
  }
};
```

---

## 6) Integration Checklist

### Backend Integration

- [ ] Use correct endpoint: `POST /api/mobile/users/{userId}/books/{bookId}/report`
- [ ] Include `Authorization: Bearer {token}` header
- [ ] Send `reportType` as "LOST" or "DAMAGED" (uppercase)
- [ ] Handle 403 error when user doesn't have active borrow
- [ ] Handle duplicate reports gracefully (backend now prevents them)

### UI/UX Requirements

- [ ] Show reports list with status badges
- [ ] Launch report form from borrowed books list
- [ ] Show confirmation dialog for LOST reports (will archive copy)
- [ ] Display fine information when available
- [ ] Show loading states during API calls
- [ ] Handle errors with user-friendly messages

### Data Flow

- [ ] Fetch user's existing reports on app load
- [ ] Refresh reports list after creating new report
- [ ] Update borrowed books list after reporting (book no longer borrowed)
- [ ] Show fine details and payment options for pending reports

---

## 7) Testing Scenarios

### Test Cases

1. **Report from Borrowed List**

   - User has active borrow → can report
   - User has no active borrow → show error

2. **Report Types**

   - LOST report → copy archived, borrow closed
   - DAMAGED report → copy marked damaged, borrow remains

3. **Duplicate Prevention**

   - Rapid taps → only one report created
   - Same report type → returns existing report

4. **Status Updates**
   - PENDING → shows "Under Review"
   - RESOLVED with FINE_PAID → shows "Fine Paid"
   - RESOLVED with WAIVED → shows "Fine Waived"

---

## 8) Sample API Calls

### Fetch Reports

```bash
curl -X GET "https://your-api.com/api/lost-damaged-reports?userId=user_123&status=all" \
  -H "Authorization: Bearer your_token_here" \
  -H "Content-Type: application/json"
```

### Create Report

```bash
curl -X POST "https://your-api.com/api/mobile/users/user_123/books/book_abc/report" \
  -H "Authorization: Bearer your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "reportType": "LOST",
    "description": "Book was lost during commute",
    "reportDate": "2025-01-10T00:00:00.000Z"
  }'
```

---

## Notes

- The backend automatically handles copy archiving for LOST reports
- Borrow transactions are automatically closed when LOST is reported
- Book available copies are recalculated automatically
- Reports are idempotent - duplicate submissions return the same report
- All timestamps are in ISO 8601 format
- Fine amounts are in the local currency (₱)
