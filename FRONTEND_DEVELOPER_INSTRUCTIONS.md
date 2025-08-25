# 🎨 Frontend Developer Integration Guide - Book Reservation System

## 🚨 **CRITICAL: Breaking Changes Alert**

⚠️ **The backend reservation system has been updated and REQUIRES condition assessment for ALL reservations. Old reservation requests will FAIL.**

---

## 📱 **Mobile App Integration Requirements**

### **1. MANDATORY Field Changes**

#### **Before (OLD - Will Break):**

```typescript
// ❌ This will FAIL and return error
const reservationData = {
  expectedReturnDate: "2024-02-15T00:00:00.000Z",
  // Missing initialCondition - REQUIRED NOW
};
```

#### **After (NEW - Required):**

```typescript
// ✅ This will work correctly
const reservationData = {
  expectedReturnDate: "2024-02-15T00:00:00.000Z",
  initialCondition: "GOOD", // ← REQUIRED FIELD
  conditionNotes: "Minor wear on cover", // ← OPTIONAL but recommended
};
```

---

## 🔧 **Required Frontend Changes**

### **1. Update Reservation Form Components**

#### **Add Condition Assessment Fields:**

```typescript
// Add these fields to your reservation form
const [initialCondition, setInitialCondition] = useState<string>("");
const [conditionNotes, setConditionNotes] = useState<string>("");

// Condition options (MUST match backend exactly)
const conditionOptions = [
  { value: "EXCELLENT", label: "Excellent" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
  { value: "POOR", label: "Poor" },
  { value: "DAMAGED", label: "Damaged" },
];
```

#### **Update Form Validation:**

```typescript
// Add validation for required condition field
const validateReservationForm = () => {
  if (!expectedReturnDate) {
    setError("Please select expected return date");
    return false;
  }

  if (!initialCondition) {
    setError("Book condition assessment is required"); // ← NEW VALIDATION
    return false;
  }

  return true;
};
```

### **2. Update API Call Functions**

#### **Reservation API Call:**

```typescript
const reserveBook = async (bookId: string, userId: string) => {
  try {
    const response = await fetch(
      `/api/mobile/users/${userId}/books/${bookId}/reserve`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          expectedReturnDate: expectedReturnDate.toISOString(),
          initialCondition: initialCondition, // ← REQUIRED
          conditionNotes: conditionNotes || null, // ← OPTIONAL
        }),
      }
    );

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error?.message || "Reservation failed");
    }

    return data;
  } catch (error) {
    console.error("Reservation error:", error);
    throw error;
  }
};
```

---

## 🎯 **UI/UX Implementation Guide**

### **1. Condition Assessment Interface**

#### **Condition Selection Component:**

```typescript
const ConditionSelector = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) => {
  return (
    <div className="condition-selector">
      <label className="form-label">Book Condition Assessment *</label>
      <div className="condition-options">
        {conditionOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`condition-option ${
              value === option.value ? "selected" : ""
            }`}
            onClick={() => onChange(option.value)}
          >
            <span className="condition-icon">
              {getConditionIcon(option.value)}
            </span>
            <span className="condition-label">{option.label}</span>
          </button>
        ))}
      </div>
      <p className="form-help">
        * Required: Assess the book's current condition
      </p>
    </div>
  );
};
```

#### **Condition Notes Field:**

```typescript
const ConditionNotesField = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) => {
  return (
    <div className="form-group">
      <label className="form-label">Additional Notes (Optional)</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Describe any specific damage, wear, or condition details..."
        className="form-textarea"
        rows={3}
      />
      <p className="form-help">
        Help librarians understand the book's current state
      </p>
    </div>
  );
};
```

### **2. Form Layout Updates**

#### **Updated Reservation Form Structure:**

```typescript
const ReservationForm = () => {
  return (
    <form onSubmit={handleSubmit} className="reservation-form">
      {/* Existing fields */}
      <div className="form-group">
        <label>Expected Return Date *</label>
        <DatePicker
          selected={expectedReturnDate}
          onChange={setExpectedReturnDate}
          minDate={new Date()}
          className="form-input"
        />
      </div>

      {/* NEW: Condition Assessment Section */}
      <div className="condition-section">
        <h3 className="section-title">Book Condition Assessment</h3>
        <ConditionSelector
          value={initialCondition}
          onChange={setInitialCondition}
        />
        <ConditionNotesField
          value={conditionNotes}
          onChange={setConditionNotes}
        />
      </div>

      <button type="submit" className="btn-primary">
        Reserve Book
      </button>
    </form>
  );
};
```

---

## 🚨 **Error Handling & User Feedback**

### **1. Handle Backend Validation Errors**

#### **Error Response Handling:**

```typescript
const handleReservationError = (error: any) => {
  switch (error.code) {
    case "MISSING_REQUIRED_FIELD":
      if (error.message.includes("initialCondition")) {
        setError("Book condition assessment is required");
        setFieldError("initialCondition", "Please select a condition");
      }
      break;

    case "INVALID_CONDITION_VALUE":
      setError("Invalid condition value selected");
      setFieldError("initialCondition", "Please select a valid condition");
      break;

    case "DUPLICATE_RESERVATION":
      setError("You already have a reservation for this book");
      break;

    case "OVERDUE_BOOKS":
      setError("Cannot reserve: You have overdue books");
      break;

    case "BOOK_AVAILABLE":
      setError("This book has available copies - no reservation needed");
      break;

    default:
      setError(error.message || "Reservation failed. Please try again.");
  }
};
```

### **2. User-Friendly Error Messages**

#### **Field-Specific Error Display:**

```typescript
const FieldError = ({ field, error }: { field: string; error: string }) => {
  if (!error) return null;

  return (
    <div className="field-error">
      <span className="error-icon">⚠️</span>
      <span className="error-text">{error}</span>
    </div>
  );
};

// Usage in form
<div className="form-group">
  <ConditionSelector value={initialCondition} onChange={setInitialCondition} />
  <FieldError field="initialCondition" error={fieldErrors.initialCondition} />
</div>;
```

---

## 📊 **Reservation Status Management**

### **1. Update Reservation Status Display**

#### **Status Badge Component:**

```typescript
const ReservationStatusBadge = ({ status }: { status: string }) => {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return { label: "Active", color: "bg-blue-500", icon: "⏳" };
      case "READY":
        return { label: "Ready for Pickup", color: "bg-green-500", icon: "✅" };
      case "EXPIRED":
        return { label: "Expired", color: "bg-red-500", icon: "⏰" };
      case "FULFILLED":
        return { label: "Fulfilled", color: "bg-gray-500", icon: "📚" };
      case "CANCELLED":
        return { label: "Cancelled", color: "bg-yellow-500", icon: "❌" };
      default:
        return { label: status, color: "bg-gray-400", icon: "❓" };
    }
  };

  const config = getStatusConfig(status);

  return (
    <span className={`status-badge ${config.color}`}>
      <span className="status-icon">{config.icon}</span>
      <span className="status-label">{config.label}</span>
    </span>
  );
};
```

### **2. Reservation List Updates**

#### **Enhanced Reservation Item:**

```typescript
const ReservationItem = ({ reservation }: { reservation: Reservation }) => {
  return (
    <div className="reservation-item">
      <div className="reservation-header">
        <h4 className="book-title">{reservation.book.title}</h4>
        <ReservationStatusBadge status={reservation.status} />
      </div>

      <div className="reservation-details">
        <div className="detail-row">
          <span className="detail-label">Reserved:</span>
          <span className="detail-value">
            {formatDate(reservation.reservationDate)}
          </span>
        </div>

        <div className="detail-row">
          <span className="detail-label">Expected Return:</span>
          <span className="detail-value">
            {formatDate(reservation.expectedReturnDate)}
          </span>
        </div>

        {/* NEW: Condition Information */}
        <div className="detail-row">
          <span className="detail-label">Initial Condition:</span>
          <span
            className={`condition-value condition-${reservation.initialCondition.toLowerCase()}`}
          >
            {reservation.initialCondition}
          </span>
        </div>

        {reservation.conditionNotes && (
          <div className="detail-row">
            <span className="detail-label">Notes:</span>
            <span className="detail-value">{reservation.conditionNotes}</span>
          </div>
        )}
      </div>

      <div className="reservation-actions">
        {reservation.status === "ACTIVE" && (
          <button
            onClick={() => handleCancelReservation(reservation.id)}
            className="btn-secondary"
          >
            Cancel Reservation
          </button>
        )}
      </div>
    </div>
  );
};
```

---

## 🧪 **Testing Checklist for Frontend**

### **1. Form Validation Testing**

- [ ] Form rejects submission without condition assessment
- [ ] Form accepts submission with valid condition data
- [ ] Error messages display correctly for missing fields
- [ ] Field-specific errors show in correct locations

### **2. API Integration Testing**

- [ ] Reservation request includes all required fields
- [ ] Error responses are handled gracefully
- [ ] Success responses update UI correctly
- [ ] Loading states work properly

### **3. User Experience Testing**

- [ ] Condition selection is intuitive
- [ ] Error messages are clear and actionable
- [ ] Form validation provides immediate feedback
- [ ] Reservation status updates are visible

---

## 🔗 **API Endpoint Reference**

### **1. Create Reservation**

```
POST /api/mobile/users/{userId}/books/{bookId}/reserve
```

**Required Headers:**

```typescript
{
  'Content-Type': 'application/json',
  'Authorization': 'Bearer {token}'
}
```

**Required Body:**

```typescript
{
  expectedReturnDate: string,    // ISO 8601 timestamp
  initialCondition: string,      // EXCELLENT | GOOD | FAIR | POOR | DAMAGED
  conditionNotes?: string        // Optional
}
```

### **2. Get User Reservations**

```
GET /api/mobile/users/{userId}/reservations
```

### **3. Cancel Reservation**

```
DELETE /api/mobile/users/{userId}/reservations/{reservationId}
```

---

## 🎨 **CSS Classes for Styling**

### **1. Condition Selector Styles**

```css
.condition-selector {
  margin-bottom: 1rem;
}

.condition-options {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.condition-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.75rem;
  border: 2px solid #e5e7eb;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.2s;
}

.condition-option.selected {
  border-color: #3b82f6;
  background-color: #eff6ff;
}

.condition-icon {
  font-size: 1.5rem;
  margin-bottom: 0.25rem;
}

.condition-label {
  font-size: 0.875rem;
  font-weight: 500;
}
```

### **2. Error State Styles**

```css
.field-error {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #dc2626;
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.error-icon {
  font-size: 1rem;
}

.error-text {
  font-weight: 500;
}
```

---

## 🚀 **Implementation Priority**

### **Phase 1 (Immediate - Critical)**

1. **Update reservation forms** to include condition assessment
2. **Add form validation** for required condition field
3. **Update API calls** to include condition data
4. **Test basic reservation flow** with new requirements

### **Phase 2 (This Week)**

1. **Enhance error handling** for all validation scenarios
2. **Update reservation display** to show condition information
3. **Add loading states** and better user feedback
4. **Test edge cases** and error scenarios

### **Phase 3 (Next Week)**

1. **Polish UI/UX** with better styling
2. **Add animations** and micro-interactions
3. **Performance optimization** for large reservation lists
4. **Accessibility improvements**

---

## 📞 **Support & Questions**

### **Frontend Team Contacts:**

- **UI/UX Questions**: Check design system documentation
- **API Integration**: Review this guide and backend documentation
- **Testing Issues**: Use the testing checklist above

### **Backend Team Contacts:**

- **API Changes**: Check `BOOK_RESERVATION_SYSTEM_IMPLEMENTATION.md`
- **Database Schema**: Review Prisma schema files
- **Business Logic**: Check reservation service files

---

## ✅ **Final Checklist**

### **Before Release:**

- [ ] All reservation forms include condition assessment
- [ ] Form validation prevents submission without condition
- [ ] API calls include required condition fields
- [ ] Error handling covers all validation scenarios
- [ ] Reservation display shows condition information
- [ ] User experience is smooth and intuitive
- [ ] Testing completed for all scenarios
- [ ] Mobile app builds successfully

---

## 🎯 **Key Success Factors**

1. **Condition Assessment is MANDATORY** - Don't skip this!
2. **User Experience First** - Make condition selection intuitive
3. **Clear Error Messages** - Help users understand what's needed
4. **Consistent Validation** - Apply same rules everywhere
5. **Test Thoroughly** - Don't assume it works without testing

---

## 🚨 **Remember: This is NOT Optional**

The backend **WILL REJECT** any reservation request that doesn't include condition assessment. This is a **breaking change** that requires immediate frontend updates.

**Start implementing these changes NOW** to ensure your app continues to work! 🚀

---

_Last Updated: January 2024_  
_Version: 2.0 - Condition Assessment Required_
