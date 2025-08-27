# 📱 Frontend API Integration Guide

## 🎯 **Overview**

This guide provides frontend developers with specific instructions for integrating with the library management system APIs, including mobile registration with Cloudinary images, email notifications, and book copy availability.

## 📚 **Book Availability System**

### **Key Concepts**
- **Book Level**: Aggregated counts (totalCopies, availableCopies)
- **Copy Level**: Individual copy status and details
- **No Single Availability Field**: Never rely on a single "availability" string for entire books

### **API Response Structure**

#### **Catalog/List View (`GET /api/books`)**
```typescript
interface BookCatalogItem {
  id: string;
  title: string;
  author: string;
  subject?: string;
  ddc?: string;
  isbn?: string;
  publisher?: string;
  publicationYear?: number;
  description?: string;
  totalCopies: number;        // ✅ Use this for total count
  availableCopies: number;    // ✅ Use this for available count
  coverImage?: string;
  // ❌ NO "availability" field
  // ❌ NO "copies" array in catalog view
}
```

#### **Book Details View (`GET /api/books/{id}` or `/api/mobile/books/{id}`)**
```typescript
interface BookDetails {
  id: string;
  title: string;
  author: string;
  // ... other book fields
  totalCopies: number;
  availableCopies: number;
  copies: BookCopy[];         // ✅ Individual copy details
}

interface BookCopy {
  id: string;
  copyNumber: string;         // e.g., "MATH-001"
  status: 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'DAMAGED' | 'LOST' | 'MAINTENANCE';
  location?: string;          // e.g., "Shelf A-1"
  condition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
  borrowedBy?: {
    id: string;
    name: string;
  };
  dueDate?: string;
}
```

## 🔧 **Frontend Implementation Guidelines**

### **1. Catalog/List Views**

#### **✅ Correct Implementation:**
```typescript
// Display availability counts
const AvailabilityBadge = ({ book }: { book: BookCatalogItem }) => {
  const isAvailable = book.availableCopies > 0;
  
  return (
    <Badge variant={isAvailable ? "default" : "secondary"}>
      {isAvailable 
        ? `${book.availableCopies} of ${book.totalCopies} available`
        : "No copies available"
      }
    </Badge>
  );
};

// Borrow button logic
const BorrowButton = ({ book }: { book: BookCatalogItem }) => {
  const canBorrow = book.availableCopies > 0;
  
  return (
    <Button 
      disabled={!canBorrow}
      onClick={() => handleBorrow(book.id)}
    >
      {canBorrow ? "Borrow" : "Unavailable"}
    </Button>
  );
};
```

#### **❌ Wrong Implementation:**
```typescript
// Don't do this
const AvailabilityBadge = ({ book }: { book: any }) => {
  return (
    <Badge>
      {book.availability}  // ❌ Single availability field
    </Badge>
  );
};
```

### **2. Book Details Views**

#### **✅ Correct Implementation:**
```typescript
const BookDetailsView = ({ book }: { book: BookDetails }) => {
  return (
    <div>
      <h1>{book.title}</h1>
      <p>Total Copies: {book.totalCopies}</p>
      <p>Available: {book.availableCopies}</p>
      
      {/* Show individual copies */}
      <div className="copies-list">
        {book.copies.map(copy => (
          <CopyCard key={copy.id} copy={copy} />
        ))}
      </div>
    </div>
  );
};

const CopyCard = ({ copy }: { copy: BookCopy }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'AVAILABLE': return 'green';
      case 'BORROWED': return 'orange';
      case 'RESERVED': return 'blue';
      case 'DAMAGED': return 'red';
      default: return 'gray';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Copy {copy.copyNumber}</CardTitle>
        <Badge variant={getStatusColor(copy.status)}>
          {copy.status}
        </Badge>
      </CardHeader>
      <CardContent>
        <p>Location: {copy.location}</p>
        <p>Condition: {copy.condition}</p>
        {copy.borrowedBy && (
          <p>Borrowed by: {copy.borrowedBy.name}</p>
        )}
        {copy.dueDate && (
          <p>Due: {new Date(copy.dueDate).toLocaleDateString()}</p>
        )}
      </CardContent>
    </Card>
  );
};
```

### **3. Borrowing Flow**

#### **✅ Correct Implementation:**
```typescript
// Step 1: Show available copies for selection
const BorrowModal = ({ book }: { book: BookDetails }) => {
  const [selectedCopyId, setSelectedCopyId] = useState<string | null>(null);
  
  const availableCopies = book.copies.filter(copy => copy.status === 'AVAILABLE');
  
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Select Copy to Borrow</DialogTitle>
        </DialogHeader>
        
        <div className="copies-grid">
          {availableCopies.map(copy => (
            <CopySelectionCard
              key={copy.id}
              copy={copy}
              selected={selectedCopyId === copy.id}
              onSelect={() => setSelectedCopyId(copy.id)}
            />
          ))}
        </div>
        
        <Button 
          disabled={!selectedCopyId}
          onClick={() => handleBorrow(selectedCopyId!)}
        >
          Borrow Selected Copy
        </Button>
      </DialogContent>
    </Dialog>
  );
};

// Step 2: API call with specific copy ID
const handleBorrow = async (copyId: string) => {
  try {
    const response = await fetch(`/api/books/${bookId}/borrow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        copyId: copyId,           // ✅ Specific copy ID
        userId: currentUserId,
        expectedReturnDate: dueDate
      })
    });
    
    if (!response.ok) throw new Error('Borrow failed');
    
    // Handle success
  } catch (error) {
    // Handle error
  }
};
```

### **4. Mobile API Integration**

#### **User Books (`GET /api/mobile/users/{userId}/books`)**
```typescript
interface MobileUserBook {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCover: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  status: 'borrowed' | 'returned' | 'overdue';
  daysRemaining: number;
  isOverdue: boolean;
  fineAmount: number;
  fineStatus: 'none' | 'pending' | 'paid';
  renewalCount: number;
  maxRenewals: number;
}

const fetchUserBooks = async (userId: string, status = 'all') => {
  const response = await fetch(`/api/mobile/users/${userId}/books?status=${status}`);
  const data = await response.json();
  return data.data;
};
```

#### **Book Availability (`GET /api/mobile/books/availability`)**
```typescript
interface BookAvailability {
  bookId: string;
  title: string;
  author: string;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  reservedCopies: number;
  damagedCopies: number;
  copies: {
    id: string;
    copyNumber: string;
    status: string;
    location?: string;
    condition: string;
  }[];
}

const checkAvailability = async (bookId: string) => {
  const response = await fetch(`/api/mobile/books/availability?bookId=${bookId}`);
  const data = await response.json();
  return data.data;
};
```

### **5. QR Code Integration**

#### **User QR Scanning**
```typescript
// QR data structure (already normalized in backend)
interface UserQRData {
  userId: string;      // ✅ Primary identifier
  studentId?: string;  // ✅ Fallback for legacy
  name: string;
  email: string;
}

const handleUserQRScan = (scanData: UserQRData) => {
  // ✅ Use userId as primary, fallback to studentId
  const userId = scanData.userId || scanData.studentId;
  
  if (!userId) {
    throw new Error('Invalid QR code: No user ID found');
  }
  
  // Pre-populate borrower information
  setBorrowerInfo({
    id: userId,
    name: scanData.name,
    email: scanData.email
  });
};
```

#### **Book QR Scanning**
```typescript
interface BookQRData {
  bookId: string;
  copyId: string;
  copyNumber: string;
  title: string;
  author: string;
}

const handleBookQRScan = (scanData: BookQRData) => {
  // Pre-populate book information
  setSelectedBook({
    id: scanData.bookId,
    copyId: scanData.copyId,
    title: scanData.title,
    author: scanData.author,
    copyNumber: scanData.copyNumber
  });
};
```

## 🚨 **Common Pitfalls to Avoid**

### **1. Availability Display**
```typescript
// ❌ Wrong: Using single availability field
const availability = book.availability; // Don't do this

// ✅ Correct: Using counts
const isAvailable = book.availableCopies > 0;
const availabilityText = `${book.availableCopies} of ${book.totalCopies} available`;
```

### **2. Borrowing Without Copy Selection**
```typescript
// ❌ Wrong: Borrowing without specific copy
const borrowBook = async (bookId: string) => {
  await fetch(`/api/books/${bookId}/borrow`, {
    method: 'POST',
    body: JSON.stringify({ userId }) // Missing copyId
  });
};

// ✅ Correct: Borrowing specific copy
const borrowCopy = async (bookId: string, copyId: string) => {
  await fetch(`/api/books/${bookId}/borrow`, {
    method: 'POST',
    body: JSON.stringify({ 
      userId, 
      copyId,  // Specific copy
      expectedReturnDate 
    })
  });
};
```

### **3. User ID Mismatches**
```typescript
// ❌ Wrong: Inconsistent ID comparison
if (id !== userid) { // Different casing
  // handle mismatch
}

// ✅ Correct: Consistent ID handling
if (id !== userId) { // Same casing
  // handle mismatch
}

// ✅ Better: Normalize IDs
const normalizedId = id?.toString().toLowerCase();
const normalizedUserId = userId?.toString().toLowerCase();
if (normalizedId !== normalizedUserId) {
  // handle mismatch
}
```

## 📊 **Status Management**

### **Copy Status Transitions**
```typescript
const getStatusColor = (status: string) => {
  const statusColors = {
    'AVAILABLE': 'bg-green-100 text-green-800',
    'BORROWED': 'bg-orange-100 text-orange-800',
    'RESERVED': 'bg-blue-100 text-blue-800',
    'DAMAGED': 'bg-red-100 text-red-800',
    'LOST': 'bg-gray-100 text-gray-800',
    'MAINTENANCE': 'bg-yellow-100 text-yellow-800'
  };
  return statusColors[status] || 'bg-gray-100 text-gray-800';
};

const getStatusIcon = (status: string) => {
  const statusIcons = {
    'AVAILABLE': CheckCircle,
    'BORROWED': Clock,
    'RESERVED': Bookmark,
    'DAMAGED': AlertTriangle,
    'LOST': XCircle,
    'MAINTENANCE': Wrench
  };
  return statusIcons[status] || Circle;
};
```

### **Availability Calculations**
```typescript
const calculateAvailability = (copies: BookCopy[]) => {
  const total = copies.length;
  const available = copies.filter(c => c.status === 'AVAILABLE').length;
  const borrowed = copies.filter(c => c.status === 'BORROWED').length;
  const reserved = copies.filter(c => c.status === 'RESERVED').length;
  const damaged = copies.filter(c => c.status === 'DAMAGED').length;
  const lost = copies.filter(c => c.status === 'LOST').length;
  
  return {
    total,
    available,
    borrowed,
    reserved,
    damaged,
    lost,
    percentage: total > 0 ? Math.round((available / total) * 100) : 0
  };
};
```

## 🔍 **Search and Filter Implementation**

### **Availability-Based Filtering**
```typescript
const filterBooksByAvailability = (books: BookCatalogItem[], filter: string) => {
  switch (filter) {
    case 'available':
      return books.filter(book => book.availableCopies > 0);
    case 'unavailable':
      return books.filter(book => book.availableCopies === 0);
    case 'multiple':
      return books.filter(book => book.availableCopies > 1);
    default:
      return books;
  }
};
```

### **Copy Status Filtering**
```typescript
const filterCopiesByStatus = (copies: BookCopy[], status: string) => {
  if (status === 'all') return copies;
  return copies.filter(copy => copy.status === status.toUpperCase());
};
```

## 📱 **Mobile-Specific Considerations**

### **Responsive Design**
```typescript
// Ensure copy selection works on mobile
const CopySelectionGrid = ({ copies }: { copies: BookCopy[] }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {copies.map(copy => (
        <CopyCard key={copy.id} copy={copy} />
      ))}
    </div>
  );
};
```

### **Touch-Friendly Interactions**
```typescript
// Make copy selection touch-friendly
const CopyCard = ({ copy, onSelect }: { copy: BookCopy; onSelect: () => void }) => {
  return (
    <Card 
      className="cursor-pointer hover:shadow-md transition-shadow"
      onClick={onSelect}
    >
      {/* Card content */}
    </Card>
  );
};
```

## 🧪 **Testing Guidelines**

### **Unit Tests**
```typescript
describe('Book Availability', () => {
  test('should show correct availability counts', () => {
    const book = {
      totalCopies: 3,
      availableCopies: 2
    };
    
    render(<AvailabilityBadge book={book} />);
    
    expect(screen.getByText('2 of 3 available')).toBeInTheDocument();
  });
  
  test('should disable borrow button when no copies available', () => {
    const book = {
      totalCopies: 3,
      availableCopies: 0
    };
    
    render(<BorrowButton book={book} />);
    
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
```

### **Integration Tests**
```typescript
describe('Borrowing Flow', () => {
  test('should require copy selection before borrowing', async () => {
    render(<BorrowModal book={mockBook} />);
    
    const borrowButton = screen.getByText('Borrow Selected Copy');
    expect(borrowButton).toBeDisabled();
    
    // Select a copy
    const copyCard = screen.getByText('Copy MATH-001');
    fireEvent.click(copyCard);
    
    expect(borrowButton).toBeEnabled();
  });
});
```

## 📋 **Checklist for Frontend Developers**

- [ ] **Catalog Views**: Use `totalCopies` and `availableCopies` counts
- [ ] **Details Views**: Display individual copy information
- [ ] **Borrowing**: Require specific copy selection
- [ ] **QR Integration**: Handle both user and book QR codes
- [ ] **Status Display**: Use proper status colors and icons
- [ ] **Mobile Responsive**: Ensure touch-friendly interactions
- [ ] **Error Handling**: Display user-friendly error messages
- [ ] **Loading States**: Show loading indicators during API calls
- [ ] **Validation**: Validate user inputs before API calls
- [ ] **Testing**: Write unit and integration tests

## 🔗 **API Endpoints Reference**

### **Web APIs**
- `GET /api/books` - Book catalog with counts
- `GET /api/books/{id}` - Book details with copies
- `POST /api/books/{id}/borrow` - Borrow specific copy
- `POST /api/books/{id}/return` - Return book

### **Mobile APIs**
- `GET /api/mobile/books` - Mobile book catalog
- `GET /api/mobile/books/{id}` - Mobile book details
- `GET /api/mobile/books/availability` - Check availability
- `GET /api/mobile/users/{id}/books` - User's borrowed books
- `POST /api/mobile/users/{id}/books/{bookId}/borrow` - Mobile borrow
- `POST /api/mobile/users/{id}/books/{bookId}/return` - Mobile return

## 📞 **Support**

If you encounter issues:
1. Check the API response structure matches the interfaces
2. Verify you're using the correct endpoint for your use case
3. Ensure proper error handling for API failures
4. Test with different copy statuses and availability scenarios

This guide ensures your frontend properly integrates with the copy-level availability system! 🚀

---

## 🖼️ Mobile Registration: Photos via Cloudinary

Preferred approach for mobile: upload to Cloudinary in the app, then send only the Cloudinary URL or public_id to the server.

### Required server env (.env)

- `CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME`
- `NEXTAUTH_URL=https://your-app.vercel.app` (or `http://localhost:3000` for local)
- `EMAIL_USER` and `EMAIL_PASS` (Gmail App Password) for notifications
- Optional: `EMAIL_FROM` to override sender

### Register API

- `POST /api/users` (JSON recommended)
- Send Cloudinary public_id OR full HTTPS URL OR base64.

Example JSON:

```json
{
  "firstName": "Juan",
  "lastName": "Dela Cruz",
  "email": "juan@example.com",
  "password": "optional",
  "role": "STUDENT",
  "academicLevelType": "COLLEGE",
  "course": "BSIT",
  "studentPhoto": "library_system/user_123_studentPhoto_1700000000",
  "idPhoto": "https://res.cloudinary.com/<cloud>/image/upload/v170.../library_system/user_123_id.jpg"
}
```

Notes:
- If the value looks like base64 (starts with `data:image/` or long base64 string), the server will upload it to Cloudinary.
- If it looks like a Cloudinary URL or a public_id, the server will store it directly.
- You may also send multipart/form-data with fields `studentPhoto` and `idPhoto` as files.

### Update user photos

- `PATCH /api/users/{id}`
- Accepts JSON or form-data; same rules for `studentPhoto` and `idPhoto`.

### Optional upload helper

- `POST /api/upload` (multipart/form-data)
  - `file`: image file
  - `type`: `studentPhoto` | `idPhoto`
  - `userId`: user id
  - Response contains `{ url, publicId }` from Cloudinary.

## ✉️ Email notifications

Emails are sent when:
- A photo is approved or rejected: `POST /api/users/{id}/photo-approval`
  - Body: `{ photoType: "studentPhoto"|"idPhoto", action: "approve"|"reject", rejectionReason?: string, librarianId: string }`
- Both photos are approved (account activated automatically)
- Manual account approval: `POST /api/users/{id}/approve`

Ensure the following env vars are set on the server:
- `EMAIL_USER`, `EMAIL_PASS` (or `GMAIL_APP_PASSWORD`), and optional `EMAIL_FROM`.

## 🖼️ Rendering images on web

Use helpers from `lib/cloudinary.ts`:
- `buildProfilePhotoUrl(publicIdOrUrl, size?)`
- `buildThumbnailUrl(publicIdOrUrl, size?)`

These accept either full URLs or public_ids and generate optimized Cloudinary URLs.

## 🧩 Troubleshooting

- Images not showing: verify `CLOUDINARY_URL` and that stored values are valid Cloudinary URLs/public_ids.
- Emails not sending: verify `EMAIL_USER`/`EMAIL_PASS` and check `/api/test-email`.
- Local dev: set `NEXTAUTH_URL=http://localhost:3000`.
