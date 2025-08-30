# Mobile App Frontend Developer Guide
## OPAC Shelf Location System Integration

### Overview
This guide explains the changes made to the library system API to support the Kings College of Marbel library catalog structure. Your mobile app needs to be updated to handle the new shelf location system, course programs, and enhanced categorization.

## 🚨 **BREAKING CHANGES - READ FIRST**

### 1. **New Required Fields in Book Objects**
All book objects now include these **MANDATORY** fields:
```typescript
interface Book {
  // ... existing fields ...
  shelfLocationPrefix: string;    // NEW: "Fi", "Fi/HS", "Fi/E", "Fi/K", "Fi/senH"
  courseProgram?: string;         // NEW: "BEED", "BSED", or null
  isBorrowable: boolean;          // NEW: true for borrowable, false for reference
}
```

### 2. **Updated API Response Structure**
The search APIs now return books with the new fields. **Update your Book interface immediately** to avoid runtime errors.

## 📱 **Mobile App Required Updates**

### 1. **Update Book Interface**
```typescript
// OLD INTERFACE (will cause errors)
interface Book {
  id: string;
  title: string;
  author: string;
  // ... other fields
}

// NEW INTERFACE (required)
interface Book {
  id: string;
  title: string;
  author: string;
  // ... existing fields ...
  
  // NEW FIELDS - ADD THESE
  shelfLocationPrefix: string;    // Shelf location prefix
  courseProgram?: string;         // Course program (nullable)
  isBorrowable: boolean;          // Whether book can be borrowed
}
```

### 2. **Update Book Display Components**
```typescript
// Add shelf location display
const BookCard = ({ book }: { book: Book }) => {
  return (
    <View>
      <Text>{book.title}</Text>
      <Text>{book.author}</Text>
      
      {/* NEW: Shelf Location Badge */}
      <View style={styles.shelfLocationBadge}>
        <Text>{book.shelfLocationPrefix}</Text>
      </View>
      
      {/* NEW: Borrowable Status */}
      <View style={styles.borrowableBadge}>
        <Text>{book.isBorrowable ? "Borrowable" : "Reference Only"}</Text>
      </View>
      
      {/* NEW: Course Program (if available) */}
      {book.courseProgram && (
        <Text style={styles.courseProgram}>{book.courseProgram}</Text>
      )}
    </View>
  );
};
```

### 3. **Update Search and Filter Logic**
```typescript
// OLD: Simple category filter
const filterByCategory = (books: Book[], category: string) => {
  return books.filter(book => book.category === category);
};

// NEW: Enhanced filtering with shelf locations
const filterByShelfLocation = (books: Book[], shelfLocation: string) => {
  return books.filter(book => book.shelfLocationPrefix === shelfLocation);
};

const filterByCourseProgram = (books: Book[], program: string) => {
  return books.filter(book => book.courseProgram === program);
};

const filterByBorrowable = (books: Book[], borrowable: boolean) => {
  return books.filter(book => book.isBorrowable === borrowable);
};
```

## 🔍 **API Changes Summary**

### 1. **Book Search API** (`/api/books/search`)
**NEW FILTERS AVAILABLE:**
```typescript
// Request parameters
const searchParams = {
  q: "search query",
  filters: JSON.stringify({
    // ... existing filters ...
    
    // NEW FILTERS
    shelfLocation: "Fi/HS",        // Filter by shelf location
    courseProgram: "BEED",         // Filter by course program
    borrowable: "true"             // Filter by borrowable status
  })
};
```

**RESPONSE CHANGES:**
```typescript
// Books now include new fields
{
  success: true,
  data: {
    books: [
      {
        id: "book_id",
        title: "Book Title",
        // ... existing fields ...
        
        // NEW FIELDS
        shelfLocationPrefix: "Fi/HS",
        courseProgram: "BEED",
        isBorrowable: true
      }
    ]
  }
}
```

### 2. **Mobile Book Search API** (`/api/mobile/books/search`)
**IMPORTANT:** This API now automatically filters to show only borrowable books by default.

**NEW RESPONSE FIELDS:**
```typescript
{
  success: true,
  data: [
    {
      // ... existing fields ...
      shelfLocationPrefix: "Fi/HS",    // NEW
      courseProgram: "BEED",           // NEW
      isBorrowable: true               // NEW
    }
  ]
}
```

### 3. **Books API** (`/api/books`)
**NEW FIELDS IN BOOK CREATION/UPDATES:**
```typescript
// When creating/updating books
const bookData = {
  // ... existing fields ...
  shelfLocationPrefix: "Fi/HS",    // NEW
  courseProgram: "BEED",           // NEW
  isBorrowable: true               // NEW
};
```

## 🎯 **Shelf Location System**

### 1. **Shelf Location Categories**
```typescript
const SHELF_LOCATIONS = {
  "Fi": "College",
  "Fi/senH": "Senior High School",
  "Fi/HS": "High School", 
  "Fi/E": "Elementary",
  "Fi/K": "Kindergarten"
};
```

### 2. **Course Programs**
```typescript
const COURSE_PROGRAMS = {
  "BEED": "Bachelor of Elementary Education",
  "BSED": "Bachelor of Secondary Education"
};
```

### 3. **Subject Categories by Level**
```typescript
const SUBJECTS_BY_LEVEL = {
  "Fi/K": [          // Kindergarten
    "Language Development",
    "Basic Mathematics", 
    "Social Studies",
    "Arts & Crafts",
    "Physical Education"
  ],
  
  "Fi/E": [          // Elementary
    "Language Arts",
    "Mathematics",
    "Science",
    "Social Studies",
    "Values Education",
    "MAPEH (Music, Arts, PE, Health)",
    "Technology & Livelihood Education"
  ],
  
  "Fi/HS": [         // High School
    "English",
    "Filipino", 
    "Mathematics",
    "Science",
    "Social Studies",
    "MAPEH",
    "Technology & Livelihood Education",
    "Values Education"
  ],
  
  "Fi/senH": [       // Senior High School
    "Core Subjects",
    "Applied Subjects",
    "Specialized Subjects (STEM)",
    "Specialized Subjects (HUMSS)",
    "Specialized Subjects (ABM)",
    "Specialized Subjects (GAS)"
  ],
  
  "Fi": [            // College
    "General Education",
    "Professional Education",
    "Specialization Courses",
    "Research Methods",
    "Field Study",
    "Practice Teaching"
  ]
};
```

## 🎨 **UI Implementation Guide**

### 1. **Shelf Location Selection Screen**
```typescript
const ShelfLocationScreen = () => {
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Library Section</Text>
      
      {/* Shelf Location Boxes */}
      <View style={styles.locationGrid}>
        {Object.entries(SHELF_LOCATIONS).map(([key, name]) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.locationBox,
              selectedLocation === key && styles.selectedLocationBox
            ]}
            onPress={() => setSelectedLocation(key)}
          >
            <Text style={styles.locationText}>{name}</Text>
            <Text style={styles.locationCode}>({key})</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      {/* Subject Categories (shown after location selection) */}
      {selectedLocation && (
        <View style={styles.subjectsContainer}>
          <Text style={styles.subtitle}>Select Subject Category</Text>
          <View style={styles.subjectsGrid}>
            {SUBJECTS_BY_LEVEL[selectedLocation]?.map((subject) => (
              <TouchableOpacity
                key={subject}
                style={styles.subjectBox}
                onPress={() => navigateToBooks(selectedLocation, subject)}
              >
                <Text style={styles.subjectText}>{subject}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};
```

### 2. **Book List with New Information**
```typescript
const BookListScreen = () => {
  const [books, setBooks] = useState<Book[]>([]);
  
  return (
    <FlatList
      data={books}
      renderItem={({ item }) => (
        <View style={styles.bookCard}>
          <Text style={styles.bookTitle}>{item.title}</Text>
          <Text style={styles.bookAuthor}>{item.author}</Text>
          
          {/* NEW: Shelf Location Badge */}
          <View style={styles.shelfLocationContainer}>
            <Text style={styles.shelfLocationBadge}>
              {item.shelfLocationPrefix}
            </Text>
          </View>
          
          {/* NEW: Borrowable Status */}
          <View style={[
            styles.borrowableBadge,
            { backgroundColor: item.isBorrowable ? '#4CAF50' : '#F44336' }
          ]}>
            <Text style={styles.borrowableText}>
              {item.isBorrowable ? "Borrowable" : "Reference Only"}
            </Text>
          </View>
          
          {/* NEW: Course Program */}
          {item.courseProgram && (
            <Text style={styles.courseProgram}>
              Program: {item.courseProgram}
            </Text>
          )}
        </View>
      )}
    />
  );
};
```

## 🔧 **Required Mobile App Updates**

### 1. **Immediate Updates (Critical)**
- [ ] Update Book interface to include new fields
- [ ] Update all book display components
- [ ] Handle new API response structure
- [ ] Add error handling for missing fields

### 2. **Feature Updates (Recommended)**
- [ ] Implement shelf location selection screen
- [ ] Add subject category filtering
- [ ] Show borrowable status indicators
- [ ] Display course program information

### 3. **API Integration Updates**
- [ ] Update search API calls with new filters
- [ ] Handle new response fields
- [ ] Implement enhanced filtering logic
- [ ] Add shelf location and course program filters

## 🚨 **Error Handling**

### 1. **Missing Fields Error**
```typescript
// Handle books without new fields (backward compatibility)
const safeBook = {
  ...book,
  shelfLocationPrefix: book.shelfLocationPrefix || 'Fi',
  courseProgram: book.courseProgram || null,
  isBorrowable: book.isBorrowable !== false
};
```

### 2. **API Error Handling**
```typescript
try {
  const response = await fetch('/api/books/search', {
    // ... request config
  });
  
  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }
  
  const data = await response.json();
  
  // Validate new fields exist
  if (!data.data?.books?.every(book => 'shelfLocationPrefix' in book)) {
    console.warn('Some books missing new fields - using defaults');
  }
  
  return data;
} catch (error) {
  console.error('Search failed:', error);
  // Handle error appropriately
}
```

## 📱 **Mobile App Testing Checklist**

### 1. **API Integration Testing**
- [ ] Search API returns books with new fields
- [ ] New filters work correctly
- [ ] Error handling works for missing fields
- [ ] Backward compatibility maintained

### 2. **UI Testing**
- [ ] Shelf location selection works
- [ ] Subject categories display correctly
- [ ] Book cards show new information
- [ ] Filtering works as expected

### 3. **User Experience Testing**
- [ ] Navigation flow is intuitive
- [ ] Loading states handled properly
- [ ] Error messages are user-friendly
- [ ] Performance is acceptable

## 🔄 **Migration Strategy**

### 1. **Phase 1: Critical Updates (Week 1)**
- Update interfaces and basic components
- Ensure app doesn't crash with new API responses
- Add basic error handling

### 2. **Phase 2: Feature Implementation (Week 2-3)**
- Implement shelf location selection
- Add subject category filtering
- Enhance book display components

### 3. **Phase 3: Polish & Testing (Week 4)**
- UI/UX improvements
- Performance optimization
- Comprehensive testing

## 📞 **Support & Questions**

If you encounter issues or need clarification:

1. **Check this guide first** - most common issues are covered
2. **Review the API documentation** - all endpoints are documented
3. **Test with the web version** - compare behavior with mobile
4. **Check browser console** - API responses show the new structure

## 🎯 **Success Metrics**

Your implementation is successful when:
- ✅ App handles new API responses without crashes
- ✅ Users can navigate by shelf location and subject
- ✅ Book information displays correctly
- ✅ Filtering and search work as expected
- ✅ Performance remains acceptable

---

**Remember:** The new fields are **mandatory** in the API responses. Update your interfaces immediately to avoid runtime errors. The enhanced categorization system will significantly improve user experience once implemented.
