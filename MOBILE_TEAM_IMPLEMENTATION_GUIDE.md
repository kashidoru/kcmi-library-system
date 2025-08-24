# 📱 Mobile Team Implementation Guide

## 🚨 **CRITICAL: Mobile Team Must Read This Document**

This document outlines the **required changes** and **new features** that the mobile team MUST implement to work with the updated backend system. Failure to implement these changes will result in broken functionality.

---

## 📋 **What Has Changed in the Backend**

### **1. Book Condition Tracking System (NEW)**
- **Every book borrow/return now records condition changes**
- **Condition history is automatically tracked**
- **Book availability is affected by condition status**

### **2. Updated API Endpoints**
- **Borrow API**: Now records book condition during borrowing
- **Return API**: Now records book condition during return
- **New Enhanced APIs**: For condition history and statistics

---

## 🔧 **Required Mobile Implementation Changes**

### **1. Book Borrowing Screen - MANDATORY CHANGES**

#### **Before (Old Implementation):**
```typescript
// OLD - Just send borrow request
const borrowBook = async (bookId: string) => {
  const response = await fetch(`/api/mobile/users/${userId}/books/${bookId}/borrow`, {
    method: 'POST',
    body: JSON.stringify({ expectedReturnDate })
  })
}
```

#### **After (New Implementation):**
```typescript
// NEW - Must include condition assessment
const borrowBook = async (bookId: string, condition: BookCondition) => {
  const response = await fetch(`/api/mobile/users/${userId}/books/${bookId}/borrow`, {
    method: 'POST',
    body: JSON.stringify({ 
      expectedReturnDate,
      initialCondition: condition, // ← NEW FIELD REQUIRED
      conditionNotes: "Condition assessed during borrowing" // ← NEW FIELD OPTIONAL
    })
  })
}
```

#### **UI Changes Required:**
```typescript
// Add condition selection to borrow screen
const BorrowScreen = () => {
  const [selectedCondition, setSelectedCondition] = useState<BookCondition>('GOOD')
  
  return (
    <View>
      {/* Existing borrow form */}
      
      {/* NEW: Condition Assessment Section */}
      <View style={styles.conditionSection}>
        <Text style={styles.sectionTitle}>Book Condition Assessment</Text>
        <Text style={styles.requiredText}>* Required before borrowing</Text>
        
        <View style={styles.conditionOptions}>
          {['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'].map(condition => (
            <TouchableOpacity
              key={condition}
              style={[
                styles.conditionOption,
                selectedCondition === condition && styles.selectedCondition
              ]}
              onPress={() => setSelectedCondition(condition)}
            >
              <Text style={styles.conditionText}>{condition}</Text>
            </TouchableOpacity>
          ))}
        </View>
        
        <TextInput
          placeholder="Condition notes (optional)"
          style={styles.notesInput}
          multiline
          numberOfLines={3}
        />
      </View>
      
      <Button 
        title="Borrow Book" 
        onPress={() => borrowBook(bookId, selectedCondition)}
        disabled={!selectedCondition} // ← Disable if no condition selected
      />
    </View>
  )
}
```

### **2. Book Return Screen - MANDATORY CHANGES**

#### **Before (Old Implementation):**
```typescript
// OLD - Just send return request
const returnBook = async (bookId: string) => {
  const response = await fetch(`/api/mobile/users/${userId}/books/${bookId}/return`, {
    method: 'POST',
    body: JSON.stringify({ returnDate })
  })
}
```

#### **After (New Implementation):**
```typescript
// NEW - Must include return condition assessment
const returnBook = async (bookId: string, returnCondition: BookCondition) => {
  const response = await fetch(`/api/mobile/users/${userId}/books/${bookId}/return`, {
    method: 'POST',
    body: JSON.stringify({ 
      returnDate,
      condition: returnCondition, // ← NEW FIELD REQUIRED
      notes: "Condition assessed during return" // ← NEW FIELD OPTIONAL
    })
  })
}
```

#### **UI Changes Required:**
```typescript
// Add condition assessment to return screen
const ReturnScreen = () => {
  const [returnCondition, setReturnCondition] = useState<BookCondition>('GOOD')
  const [conditionNotes, setConditionNotes] = useState('')
  
  return (
    <View>
      {/* Existing return form */}
      
      {/* NEW: Return Condition Assessment Section */}
      <View style={styles.conditionSection}>
        <Text style={styles.sectionTitle}>Book Return Condition</Text>
        <Text style={styles.requiredText}>* Required for return processing</Text>
        
        <View style={styles.conditionOptions}>
          {['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'].map(condition => (
            <TouchableOpacity
              key={condition}
              style={[
                styles.conditionOption,
                returnCondition === condition && styles.selectedCondition
              ]}
              onPress={() => setReturnCondition(condition)}
            >
              <Text style={styles.conditionText}>{condition}</Text>
            </TouchableOpacity>
          ))}
        </View>
        
        <TextInput
          placeholder="Describe any damage or condition changes"
          style={styles.notesInput}
          multiline
          numberOfLines={3}
          value={conditionNotes}
          onChangeText={setConditionNotes}
        />
      </View>
      
      <Button 
        title="Return Book" 
        onPress={() => returnBook(bookId, returnCondition)}
        disabled={!returnCondition} // ← Disable if no condition selected
      />
    </View>
  )
}
```

### **3. Book Details Screen - NEW FEATURES TO ADD**

#### **Condition History Display:**
```typescript
// Add condition history to book details
const BookDetailsScreen = () => {
  const [conditionHistory, setConditionHistory] = useState([])
  
  useEffect(() => {
    fetchConditionHistory(bookId)
  }, [bookId])
  
  const fetchConditionHistory = async (bookId: string) => {
    try {
      const response = await fetch(`/api/book-condition-history/enhanced?bookId=${bookId}`)
      const data = await response.json()
      if (data.success) {
        setConditionHistory(data.data.history)
      }
    } catch (error) {
      console.error('Failed to fetch condition history:', error)
    }
  }
  
  return (
    <View>
      {/* Existing book details */}
      
      {/* NEW: Condition History Section */}
      <View style={styles.conditionHistorySection}>
        <Text style={styles.sectionTitle}>Condition History</Text>
        
        {conditionHistory.map((change, index) => (
          <View key={index} style={styles.historyItem}>
            <View style={styles.conditionChange}>
              <Text style={styles.conditionText}>
                {change.previousCondition} → {change.newCondition}
              </Text>
              <Text style={styles.changeDate}>
                {new Date(change.changeDate).toLocaleDateString()}
              </Text>
            </View>
            
            <Text style={styles.changeReason}>{change.reason}</Text>
            <Text style={styles.librarianName}>
              By: {change.librarianName}
            </Text>
            
            <View style={[
              styles.severityBadge,
              { backgroundColor: getSeverityColor(change.severity) }
            ]}>
              <Text style={styles.severityText}>{change.severity}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'IMPROVEMENT': return '#10B981' // Green
    case 'DETERIORATION': return '#EF4444' // Red
    case 'MAINTENANCE': return '#F59E0B' // Yellow
    default: return '#6B7280' // Gray
  }
}
```

### **4. Book Search/List Screen - NEW FEATURES TO ADD**

#### **Condition-Based Filtering:**
```typescript
// Add condition filters to book search
const BookSearchScreen = () => {
  const [conditionFilter, setConditionFilter] = useState('all')
  const [searchResults, setSearchResults] = useState([])
  
  const searchBooks = async (query: string) => {
    try {
      const params = new URLSearchParams({
        search: query,
        condition: conditionFilter !== 'all' ? conditionFilter : '',
        limit: '20'
      })
      
      const response = await fetch(`/api/mobile/books/search?${params}`)
      const data = await response.json()
      if (data.success) {
        setSearchResults(data.data.books)
      }
    } catch (error) {
      console.error('Search failed:', error)
    }
  }
  
  return (
    <View>
      {/* Existing search form */}
      
      {/* NEW: Condition Filter */}
      <View style={styles.filterSection}>
        <Text style={styles.filterTitle}>Filter by Condition:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {['all', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'].map(condition => (
            <TouchableOpacity
              key={condition}
              style={[
                styles.filterChip,
                conditionFilter === condition && styles.activeFilterChip
              ]}
              onPress={() => setConditionFilter(condition)}
            >
              <Text style={styles.filterChipText}>
                {condition === 'all' ? 'All Conditions' : condition}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      
      {/* Display search results with condition info */}
      {searchResults.map(book => (
        <View key={book.id} style={styles.bookItem}>
          <Text style={styles.bookTitle}>{book.title}</Text>
          <Text style={styles.bookAuthor}>{book.author}</Text>
          
          {/* NEW: Condition and Availability Info */}
          <View style={styles.bookInfo}>
            <Text style={styles.availabilityText}>
              Available: {book.availableCopies}/{book.totalCopies}
            </Text>
            <Text style={styles.conditionText}>
              Overall Condition: {book.condition || 'Not specified'}
            </Text>
          </View>
        </View>
      ))}
    </View>
  )
}
```

---

## 📱 **New Mobile Screens Required**

### **1. Condition Assessment Screen**
- **Purpose**: Dedicated screen for librarians to assess book conditions
- **Features**: Condition selection, photo capture, notes, severity indicators
- **Navigation**: Accessible from borrow/return flows

### **2. Condition History Screen**
- **Purpose**: View complete condition change history for any book
- **Features**: Timeline view, filter by date/condition/severity, search
- **Navigation**: Accessible from book details

### **3. Condition Statistics Screen**
- **Purpose**: View condition statistics for library collection
- **Features**: Charts, counts by condition, trends over time
- **Navigation**: Accessible from main menu

---

## 🔄 **API Integration Changes**

### **Updated Request Bodies:**

#### **Borrow API:**
```typescript
// OLD
{
  "expectedReturnDate": "2024-01-15"
}

// NEW
{
  "expectedReturnDate": "2024-01-15",
  "initialCondition": "GOOD",           // ← REQUIRED
  "conditionNotes": "Minor wear on cover" // ← OPTIONAL
}
```

#### **Return API:**
```typescript
// OLD
{
  "returnDate": "2024-01-10"
}

// NEW
{
  "returnDate": "2024-01-10",
  "condition": "FAIR",                  // ← REQUIRED
  "notes": "Pages slightly bent"        // ← OPTIONAL
}
```

### **New API Endpoints to Use:**

#### **Enhanced Condition History:**
```typescript
GET /api/book-condition-history/enhanced
Query params: bookId, bookCopyId, librarianId, condition, operation, startDate, endDate, limit
```

#### **Book Condition Statistics:**
```typescript
GET /api/book-condition-history/enhanced?bookId={bookId}
// Returns condition statistics in response.data.statistics
```

---

## 🎨 **UI/UX Requirements**

### **Condition Selection Design:**
- **Visual Indicators**: Use colors and icons for different conditions
- **Accessibility**: Ensure screen readers can identify condition options
- **Validation**: Prevent form submission without condition selection

### **Condition History Display:**
- **Timeline View**: Show changes chronologically
- **Severity Indicators**: Color-coded badges for improvement/deterioration
- **Search/Filter**: Allow users to find specific condition changes

### **Error Handling:**
- **Condition Required**: Show clear error if condition not selected
- **API Failures**: Handle condition update failures gracefully
- **Validation Errors**: Show specific error messages for invalid conditions

---

## 🧪 **Testing Requirements**

### **Test Cases for Mobile Team:**

#### **1. Condition Assessment Flow:**
- [ ] Can select condition during borrowing
- [ ] Can select condition during return
- [ ] Form validation prevents submission without condition
- [ ] Condition is properly sent to backend

#### **2. Condition History Display:**
- [ ] Condition history loads correctly
- [ ] History items display all required information
- [ ] Filtering and search work properly
- [ ] Severity indicators display correctly

#### **3. API Integration:**
- [ ] Borrow API receives condition data
- [ ] Return API receives condition data
- [ ] Error handling works for API failures
- [ ] Response data is properly parsed

#### **4. UI/UX:**
- [ ] Condition selection is intuitive
- [ ] Required fields are clearly marked
- [ ] Error messages are helpful
- [ ] Loading states are implemented

---

## 🚨 **Breaking Changes - What Will Break**

### **If Mobile Team Doesn't Implement These Changes:**

1. **Book Borrowing Will Fail**
   - Backend now requires `initialCondition` field
   - Missing field will return 400 Bad Request error

2. **Book Returning Will Fail**
   - Backend now requires `condition` field
   - Missing field will return 400 Bad Request error

3. **Condition History Won't Be Recorded**
   - Books borrowed/returned without condition assessment
   - Audit trail will be incomplete

4. **Book Availability May Be Incorrect**
   - Damaged books won't be properly marked
   - Available copy counts may be wrong

---

## 📅 **Implementation Timeline**

### **Phase 1 (Week 1) - Critical**
- [ ] Update borrow screen with condition assessment
- [ ] Update return screen with condition assessment
- [ ] Test API integration

### **Phase 2 (Week 2) - Important**
- [ ] Add condition history display to book details
- [ ] Implement condition-based filtering
- [ ] Add condition statistics

### **Phase 3 (Week 3) - Enhancement**
- [ ] Create dedicated condition assessment screen
- [ ] Add photo capture for condition documentation
- [ ] Implement advanced filtering and search

---

## 📞 **Support & Questions**

### **Contact Information:**
- **Backend Team**: For API questions and backend integration
- **Documentation**: Check `BOOK_CONDITION_TRACKING_SYSTEM.md`
- **API Testing**: Use Postman/Insomnia to test endpoints

### **Common Issues:**
- **Condition Field Missing**: Ensure all borrow/return requests include condition
- **Type Mismatches**: Use correct condition values (EXCELLENT, GOOD, FAIR, POOR, DAMAGED)
- **API Errors**: Check response status codes and error messages

---

## ✅ **Checklist for Mobile Team**

### **Before Release:**
- [ ] All borrow screens include condition assessment
- [ ] All return screens include condition assessment
- [ ] Condition history displays correctly
- [ ] API integration tested thoroughly
- [ ] Error handling implemented
- [ ] UI/UX reviewed and approved
- [ ] Performance tested with large datasets
- [ ] Accessibility requirements met

---

## 🎯 **Summary**

The mobile team **MUST** implement condition assessment in borrow/return flows to maintain system functionality. This is not optional - it's required for the system to work properly.

**Key Points:**
1. **Condition assessment is now MANDATORY** for all book operations
2. **New API fields are required** - old requests will fail
3. **Condition history provides valuable insights** for librarians
4. **Implementation should be prioritized** to avoid breaking existing functionality

**Failure to implement these changes will result in:**
- Broken borrow/return functionality
- Incomplete audit trails
- Incorrect book availability data
- Poor user experience

**Start implementation immediately** to ensure smooth system operation! 🚀
