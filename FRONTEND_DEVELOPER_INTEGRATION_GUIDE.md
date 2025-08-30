# Frontend Developer Integration Guide
## Enhanced Book Inventory System with Shelf Location Integration

### 🎯 **Overview**

The book inventory system has been enhanced to support the Kings College of Marbel library catalog structure. This includes new fields for shelf location prefixes, course programs, and borrowable status. This guide explains all changes and how to integrate them properly.

## 🚨 **Critical Changes Made**

### 1. **Book Interface Updates**

The `Book` interface has been extended with new fields:

```typescript
interface Book {
  // ... existing fields ...
  
  // NEW FIELDS - ADD THESE TO YOUR INTERFACE
  shelfLocationPrefix?: string; // "Fi", "Fi/HS", "Fi/E", "Fi/K", "Fi/senH"
  courseProgram?: string;       // "BEED", "BSED", or null
  isBorrowable?: boolean;       // true for borrowable, false for reference
  
  // ... rest of existing fields ...
}
```

### 2. **Form Data Structure Updates**

The form data now includes these new fields:

```typescript
const [formData, setFormData] = useState({
  // ... existing fields ...
  shelfLocationPrefix: "Fi",        // NEW
  courseProgram: "",                // NEW
  isBorrowable: true,               // NEW
  // ... rest of existing fields ...
});
```

### 3. **Enhanced Input Handling**

The `handleInputChange` function now supports both string and boolean values:

```typescript
const handleInputChange = (field: string, value: string | boolean) => {
  let formattedValue = value;

  // Apply proper formatting based on field type
  if (typeof value === 'string') {
    switch (field) {
      case "title":
        formattedValue = toTitleCase(value);
        break;
      case "author":
        formattedValue = formatAuthorName(value);
        break;
      // ... other string formatting cases
    }
  }

  setFormData((prev) => ({ ...prev, [field]: formattedValue }));
};
```

## 🔧 **Required Frontend Updates**

### 1. **Update Your Book Interface**

**IMMEDIATE ACTION REQUIRED** - Update your Book interface to avoid runtime errors:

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
  shelfLocationPrefix?: string;    // Shelf location prefix
  courseProgram?: string;          // Course program (nullable)
  isBorrowable?: boolean;          // Whether book can be borrowed
}
```

### 2. **Update Form Components**

Add the new form fields to your add/edit book forms:

```typescript
// Shelf Location Prefix Field
<div className="grid gap-2">
  <Label htmlFor="shelfLocationPrefix">Shelf Location Prefix</Label>
  <Select
    value={formData.shelfLocationPrefix}
    onValueChange={(value: string) =>
      handleInputChange("shelfLocationPrefix", value)
    }
  >
    <SelectTrigger>
      <SelectValue placeholder="Select location" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="Fi">College (Fi)</SelectItem>
      <SelectItem value="Fi/senH">Senior High School (Fi/senH)</SelectItem>
      <SelectItem value="Fi/HS">High School (Fi/HS)</SelectItem>
      <SelectItem value="Fi/E">Elementary (Fi/E)</SelectItem>
      <SelectItem value="Fi/K">Kindergarten (Fi/K)</SelectItem>
    </SelectContent>
  </Select>
</div>

// Course Program Field
<div className="grid gap-2">
  <Label htmlFor="courseProgram">Course Program</Label>
  <Select
    value={formData.courseProgram}
    onValueChange={(value: string) =>
      handleInputChange("courseProgram", value)
    }
  >
    <SelectTrigger>
      <SelectValue placeholder="Select program" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="">Not specified</SelectItem>
      <SelectItem value="BEED">Bachelor of Elementary Education</SelectItem>
      <SelectItem value="BSED">Bachelor of Secondary Education</SelectItem>
    </SelectContent>
  </Select>
</div>

// Borrowable Status Field
<div className="grid gap-2">
  <Label htmlFor="isBorrowable">Borrowable Status</Label>
  <Select
    value={formData.isBorrowable.toString()}
    onValueChange={(value: string) =>
      handleInputChange("isBorrowable", value === "true")
    }
  >
    <SelectTrigger>
      <SelectValue placeholder="Select status" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="true">Borrowable</SelectItem>
      <SelectItem value="false">Reference Only</SelectItem>
    </SelectContent>
  </Select>
</div>
```

### 3. **Update Table Display**

Enhance your book table to show the new information:

```typescript
// Call Number Column (shows full call number)
<TableCell>
  <div className="font-mono text-sm bg-gray-100 px-2 py-1 rounded border">
    {book.shelfLocationPrefix || "Fi"} {book.ddcClassification} {book.callNumber} {book.year}
  </div>
</TableCell>

// Enhanced Shelf Location Column
<TableCell>
  <div className="space-y-1">
    <div className="text-sm font-medium">
      {book.shelfLocation}
    </div>
    <div className="flex items-center gap-1">
      <Badge variant="outline" className="text-xs">
        {book.shelfLocationPrefix || "Fi"}
      </Badge>
      <Badge
        variant={
          book.isBorrowable !== false ? "default" : "destructive"
        }
        className="text-xs"
      >
        {book.isBorrowable !== false ? "Borrowable" : "Reference"}
      </Badge>
    </div>
    {book.courseProgram && (
      <div className="text-xs text-gray-500">
        {book.courseProgram}
      </div>
    )}
  </div>
</TableCell>
```

### 4. **Update Book Display Cards**

Enhance your book cards to show the new information:

```typescript
const BookCard = ({ book }: { book: Book }) => {
  return (
    <div className="book-card">
      <h3>{book.title}</h3>
      <p>{book.author}</p>
      
      {/* NEW: Shelf Location Badge */}
      <div className="shelf-location-badge">
        {book.shelfLocationPrefix || "Fi"}
      </div>
      
      {/* NEW: Borrowable Status */}
      <div className={`borrowable-badge ${book.isBorrowable !== false ? 'borrowable' : 'reference'}`}>
        {book.isBorrowable !== false ? "Borrowable" : "Reference Only"}
      </div>
      
      {/* NEW: Course Program */}
      {book.courseProgram && (
        <div className="course-program">
          Program: {book.courseProgram}
        </div>
      )}
      
      {/* NEW: Full Call Number */}
      <div className="call-number">
        {book.shelfLocationPrefix || "Fi"} {book.ddcClassification} {book.callNumber} {book.year}
      </div>
    </div>
  );
};
```

## 📊 **Shelf Location System**

### 1. **Shelf Location Categories**

```typescript
const SHELF_LOCATIONS = [
  { id: "Fi", name: "College", description: "College collection" },
  { id: "Fi/senH", name: "Senior High School", description: "Senior High School collection" },
  { id: "Fi/HS", name: "High School", description: "High School collection" },
  { id: "Fi/E", name: "Elementary", description: "Elementary collection" },
  { id: "Fi/K", name: "Kindergarten", description: "Kindergarten collection" }
];
```

### 2. **Course Programs**

```typescript
const COURSE_PROGRAMS = [
  { id: "BEED", name: "Bachelor of Elementary Education" },
  { id: "BSED", name: "Bachelor of Secondary Education" }
];
```

### 3. **Subject Categories by Level**

```typescript
const SUBJECTS_BY_LEVEL = {
  "Fi/K": [          // Kindergarten
    "Language Development", "Basic Mathematics", "Social Studies", 
    "Arts & Crafts", "Physical Education"
  ],
  "Fi/E": [          // Elementary
    "Language Arts", "Mathematics", "Science", "Social Studies", 
    "Values Education", "MAPEH", "Technology & Livelihood Education"
  ],
  "Fi/HS": [         // High School
    "English", "Filipino", "Mathematics", "Science", "Social Studies", 
    "MAPEH", "Technology & Livelihood Education", "Values Education"
  ],
  "Fi/senH": [       // Senior High School
    "Core Subjects", "Applied Subjects", "Specialized Subjects (STEM)",
    "Specialized Subjects (HUMSS)", "Specialized Subjects (ABM)", 
    "Specialized Subjects (GAS)"
  ],
  "Fi": [            // College
    "General Education", "Professional Education", "Specialization Courses",
    "Research Methods", "Field Study", "Practice Teaching"
  ]
};
```

## 🔄 **API Integration**

### 1. **Book Creation/Update API**

When creating or updating books, include the new fields:

```typescript
const bookData = {
  // ... existing fields ...
  shelfLocationPrefix: "Fi/HS",    // NEW
  courseProgram: "BEED",           // NEW
  isBorrowable: true               // NEW
};

const response = await fetch('/api/books', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(bookData)
});
```

### 2. **Book Search API**

Use the new filter parameters:

```typescript
const searchParams = {
  q: "search query",
  filters: JSON.stringify({
    // ... existing filters ...
    shelfLocation: "Fi/HS",        // NEW
    courseProgram: "BEED",         // NEW
    borrowable: "true"             // NEW
  })
};
```

### 3. **API Response Handling**

Handle the new fields in API responses:

```typescript
const response = await fetch('/api/books');
const data = await response.json();

// Ensure new fields exist with defaults
const books = data.books.map(book => ({
  ...book,
  shelfLocationPrefix: book.shelfLocationPrefix || 'Fi',
  courseProgram: book.courseProgram || null,
  isBorrowable: book.isBorrowable !== false
}));
```

## 🎨 **UI/UX Enhancements**

### 1. **Shelf Location Selection**

Implement a shelf location selector:

```typescript
const ShelfLocationSelector = ({ onSelect }: { onSelect: (location: string) => void }) => {
  return (
    <div className="shelf-location-grid">
      {SHELF_LOCATIONS.map((location) => (
        <button
          key={location.id}
          onClick={() => onSelect(location.id)}
          className="location-button"
        >
          <div className="location-name">{location.name}</div>
          <div className="location-code">({location.id})</div>
          <div className="location-description">{location.description}</div>
        </button>
      ))}
    </div>
  );
};
```

### 2. **Subject Category Filtering**

Show subject categories after selecting a shelf location:

```typescript
const SubjectCategoryFilter = ({ 
  shelfLocation, 
  onSelect 
}: { 
  shelfLocation: string; 
  onSelect: (subject: string) => void 
}) => {
  const subjects = SUBJECTS_BY_LEVEL[shelfLocation] || [];
  
  return (
    <div className="subject-categories">
      <h4>Select Subject Category</h4>
      <div className="subject-grid">
        {subjects.map((subject) => (
          <button
            key={subject}
            onClick={() => onSelect(subject)}
            className="subject-button"
          >
            {subject}
          </button>
        ))}
      </div>
    </div>
  );
};
```

### 3. **Enhanced Search and Filtering**

Add new filter options:

```typescript
const AdvancedFilters = ({ filters, onFilterChange }) => {
  return (
    <div className="advanced-filters">
      {/* Shelf Location Filter */}
      <Select
        value={filters.shelfLocation}
        onValueChange={(value) => onFilterChange('shelfLocation', value)}
      >
        <SelectTrigger>
          <SelectValue placeholder="All Locations" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Locations</SelectItem>
          {SHELF_LOCATIONS.map((loc) => (
            <SelectItem key={loc.id} value={loc.id}>
              {loc.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Course Program Filter */}
      <Select
        value={filters.courseProgram}
        onValueChange={(value) => onFilterChange('courseProgram', value)}
      >
        <SelectTrigger>
          <SelectValue placeholder="All Programs" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Programs</SelectItem>
          {COURSE_PROGRAMS.map((prog) => (
            <SelectItem key={prog.id} value={prog.id}>
              {prog.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Borrowable Status Filter */}
      <Select
        value={filters.borrowable}
        onValueChange={(value) => onFilterChange('borrowable', value)}
      >
        <SelectTrigger>
          <SelectValue placeholder="All Books" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Books</SelectItem>
          <SelectItem value="true">Borrowable Only</SelectItem>
          <SelectItem value="false">Reference Only</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};
```

## 🚨 **Error Handling**

### 1. **Missing Fields Error**

Handle books without new fields gracefully:

```typescript
const safeBook = {
  ...book,
  shelfLocationPrefix: book.shelfLocationPrefix || 'Fi',
  courseProgram: book.courseProgram || null,
  isBorrowable: book.isBorrowable !== false
};
```

### 2. **API Error Handling**

Validate new fields in API responses:

```typescript
try {
  const response = await fetch('/api/books');
  const data = await response.json();
  
  // Validate new fields exist
  if (!data.books?.every(book => 'shelfLocationPrefix' in book)) {
    console.warn('Some books missing new fields - using defaults');
  }
  
  return data;
} catch (error) {
  console.error('Failed to fetch books:', error);
  // Handle error appropriately
}
```

## 🧪 **Testing Checklist**

### 1. **Interface Updates**
- [ ] Book interface includes new fields
- [ ] Form data structure updated
- [ ] Input handling supports boolean values

### 2. **Form Components**
- [ ] Shelf location prefix selector works
- [ ] Course program selector works
- [ ] Borrowable status selector works
- [ ] Form validation handles new fields

### 3. **Display Components**
- [ ] Book table shows new information
- [ ] Book cards display new fields
- [ ] Call numbers display correctly
- [ ] Badges show proper status

### 4. **API Integration**
- [ ] Book creation includes new fields
- [ ] Book updates handle new fields
- [ ] Search filters work correctly
- [ ] Error handling works for missing fields

## 🔄 **Migration Strategy**

### **Phase 1: Critical Updates (Week 1)**
1. Update Book interface
2. Update form data structure
3. Fix input handling function
4. Test basic functionality

### **Phase 2: UI Updates (Week 2)**
1. Add new form fields
2. Update table display
3. Enhance book cards
4. Test form submission

### **Phase 3: Enhanced Features (Week 3)**
1. Implement shelf location selector
2. Add subject category filtering
3. Enhance search and filters
4. Test complete workflow

## 📞 **Support & Questions**

If you encounter issues:

1. **Check this guide first** - most common issues are covered
2. **Verify interface updates** - ensure all new fields are included
3. **Test with sample data** - use the provided examples
4. **Check browser console** - look for missing field errors

## 🎯 **Success Metrics**

Your integration is successful when:
- ✅ No runtime errors related to missing fields
- ✅ New form fields work correctly
- ✅ Book display shows new information
- ✅ Search and filtering work as expected
- ✅ API calls include new fields

---

## 🚀 **Next Steps**

1. **Immediate**: Update Book interface and form data
2. **Short-term**: Add new form fields and display components
3. **Long-term**: Implement enhanced navigation and filtering

The enhanced system will significantly improve book management and user experience by providing better organization and categorization capabilities.
