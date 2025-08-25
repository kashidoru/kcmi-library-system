import QRCode from 'qrcode';

/**
 * Generate a unique QR code data for a book copy
 * @param bookCopyId - The unique book copy identifier
 * @param bookId - The book identifier
 * @param isbn - The book's ISBN
 * @param title - The book's title
 * @returns QR code data string
 */
export function generateBookCopyQRData(bookCopyId: string, bookId: string, isbn: string, title: string): string {
  // Create a JSON string with book copy identification data
  const qrData = {
    type: 'LIBRARY_BOOK_COPY',
    bookCopyId,
    bookId,
    isbn,
    title,
    timestamp: new Date().getTime()
  };
  
  return JSON.stringify(qrData);
}

/**
 * Generate a unique QR code data for a book (legacy support)
 * @param bookId - The unique book identifier
 * @param isbn - The book's ISBN
 * @returns QR code data string
 */
export function generateBookQRData(bookId: string, isbn: string): string {
  // Create a JSON string with book identification data
  const qrData = {
    type: 'LIBRARY_BOOK',
    bookId,
    isbn,
    timestamp: new Date().getTime()
  };
  
  return JSON.stringify(qrData);
}

/**
 * Generate a unique QR code data for a student
 * @param studentId - The unique student identifier
 * @param firstName - The student's first name
 * @param lastName - The student's last name
 * @param email - The student's email
 * @param academicLevelType - The student's academic level
 * @param gradeLevel - The student's grade level
 * @param course - The student's course (for college)
 * @returns QR code data string
 */
export function generateStudentQRData(
  studentId: string, 
  firstName: string, 
  lastName: string, 
  email: string,
  academicLevelType?: string,
  gradeLevel?: string,
  course?: string
): string {
  // Create a JSON string with student identification data
  const qrData = {
    type: 'LIBRARY_USER',
    userType: 'STUDENT',
    userId: studentId,
    studentId,
    firstName,
    lastName,
    email,
    academicLevelType,
    gradeLevel,
    course,
    timestamp: new Date().getTime()
  };
  
  return JSON.stringify(qrData);
}

/**
 * Generate a unique QR code data for a teacher
 * @param teacherId - The unique teacher identifier
 * @param firstName - The teacher's first name
 * @param lastName - The teacher's last name
 * @param email - The teacher's email
 * @param department - The teacher's department
 * @returns QR code data string
 */
export function generateTeacherQRData(
  teacherId: string, 
  firstName: string, 
  lastName: string, 
  email: string,
  department?: string
): string {
  // Create a JSON string with teacher identification data
  const qrData = {
    type: 'LIBRARY_USER',
    userType: 'TEACHER',
    teacherId,
    firstName,
    lastName,
    email,
    department,
    timestamp: new Date().getTime()
  };
  
  return JSON.stringify(qrData);
}

/**
 * Generate a unique QR code data for a librarian
 * @param librarianId - The unique librarian identifier
 * @param firstName - The librarian's first name
 * @param lastName - The librarian's last name
 * @param email - The librarian's email
 * @param librarianRole - The librarian's role
 * @returns QR code data string
 */
export function generateLibrarianQRData(
  librarianId: string, 
  firstName: string, 
  lastName: string, 
  email: string,
  librarianRole?: string
): string {
  // Create a JSON string with librarian identification data
  const qrData = {
    type: 'LIBRARY_USER',
    userType: 'LIBRARIAN',
    librarianId,
    firstName,
    lastName,
    email,
    librarianRole,
    timestamp: new Date().getTime()
  };
  
  return JSON.stringify(qrData);
}

/**
 * Generate a unique QR code data for any user (generic function)
 * @param userId - The unique user identifier
 * @param firstName - The user's first name
 * @param lastName - The user's last name
 * @param email - The user's email
 * @param role - The user's role (STUDENT, TEACHER, LIBRARIAN)
 * @param additionalData - Additional role-specific data
 * @returns QR code data string
 */
export function generateUserQRData(
  userId: string, 
  firstName: string, 
  lastName: string, 
  email: string,
  role: 'STUDENT' | 'TEACHER' | 'LIBRARIAN',
  additionalData?: Record<string, any>
): string {
  // Create a JSON string with user identification data
  const qrData = {
    type: 'LIBRARY_USER',
    userType: role,
    userId,
    firstName,
    lastName,
    email,
    ...additionalData,
    timestamp: new Date().getTime()
  };
  
  return JSON.stringify(qrData);
}

/**
 * Generate QR code as Data URL (base64)
 * @param data - The data to encode in QR code
 * @param options - QR code generation options
 * @returns Promise<string> - Data URL for the QR code image
 */
export async function generateQRCodeDataURL(
  data: string,
  options: {
    width?: number;
    margin?: number;
    color?: {
      dark?: string;
      light?: string;
    };
  } = {}
): Promise<string> {
  try {
    const qrOptions = {
      width: options.width || 200,
      margin: options.margin || 2,
      color: {
        dark: options.color?.dark || '#000000',
        light: options.color?.light || '#FFFFFF'
      }
    };

    return await QRCode.toDataURL(data, qrOptions);
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Failed to generate QR code');
  }
}

/**
 * Generate QR code as SVG string
 * @param data - The data to encode in QR code
 * @param options - QR code generation options
 * @returns Promise<string> - SVG string for the QR code
 */
export async function generateQRCodeSVG(
  data: string,
  options: {
    width?: number;
    margin?: number;
    color?: {
      dark?: string;
      light?: string;
    };
  } = {}
): Promise<string> {
  try {
    const qrOptions = {
      width: options.width || 200,
      margin: options.margin || 2,
      color: {
        dark: options.color?.dark || '#000000',
        light: options.color?.light || '#FFFFFF'
      }
    };

    return await QRCode.toString(data, { 
      type: 'svg',
      ...qrOptions
    });
  } catch (error) {
    console.error('Error generating QR code SVG:', error);
    throw new Error('Failed to generate QR code SVG');
  }
}

/**
 * Parse QR code data to extract book copy information
 * @param qrData - The scanned QR code data
 * @returns Parsed book copy data or null if invalid
 */
export function parseBookCopyQRData(qrData: string): {
  type: string;
  bookCopyId: string;
  bookId: string;
  isbn: string;
  title: string;
  timestamp: number;
} | null {
  try {
    const parsed = JSON.parse(qrData);
    
    if (parsed.type === 'LIBRARY_BOOK_COPY' && parsed.bookCopyId && parsed.bookId && parsed.isbn) {
      return parsed;
    }
    
    return null;
  } catch (error) {
    console.error('Error parsing QR code data:', error);
    return null;
  }
}

/**
 * Parse QR code data to extract book information (legacy support)
 * @param qrData - The scanned QR code data
 * @returns Parsed book data or null if invalid
 */
export function parseBookQRData(qrData: string): {
  type: string;
  bookId: string;
  isbn: string;
  timestamp: number;
} | null {
  try {
    const parsed = JSON.parse(qrData);
    
    if (parsed.type === 'LIBRARY_BOOK' && parsed.bookId && parsed.isbn) {
      return parsed;
    }
    
    return null;
  } catch (error) {
    console.error('Error parsing QR code data:', error);
    return null;
  }
}

/**
 * Parse student QR code data to extract student information
 * @param qrData - The scanned QR code data
 * @returns Parsed student data or null if invalid
 */
export function parseStudentQRData(qrData: string): {
  type: string;
  userType: string;
  studentId: string;
  userId?: string;
  firstName: string;
  lastName: string;
  email: string;
  academicLevelType?: string;
  gradeLevel?: string;
  course?: string;
  timestamp: number;
} | null {
  try {
    const parsed = JSON.parse(qrData);
    
    if (parsed.type === 'LIBRARY_USER' && 
        parsed.userType === 'STUDENT' && 
        (parsed.studentId || parsed.userId) && 
        parsed.firstName && 
        parsed.lastName && 
        parsed.email) {
      // Normalize to include userId for downstream compatibility
      return { ...parsed, userId: parsed.userId || parsed.studentId };
    }
    
    return null;
  } catch (error) {
    console.error('Error parsing student QR code data:', error);
    return null;
  }
}

/**
 * Parse user QR code data to extract user information (supports all user types)
 * @param qrData - The scanned QR code data
 * @returns Parsed user data or null if invalid
 */
export function parseUserQRData(qrData: string): {
  type: string;
  userType: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  [key: string]: any;
} | null {
  try {
    const parsed = JSON.parse(qrData);
    
    if (parsed.type === 'LIBRARY_USER' && 
        parsed.userType && 
        parsed.userId && 
        parsed.firstName && 
        parsed.lastName && 
        parsed.email) {
      return parsed;
    }
    
    return null;
  } catch (error) {
    console.error('Error parsing user QR code data:', error);
    return null;
  }
}

/**
 * Parse QR code data to extract either book copy, book, or user information
 * @param qrData - The scanned QR code data
 * @returns Parsed data or null if invalid
 */
export function parseLibraryQRData(qrData: string): {
  type: 'LIBRARY_BOOK_COPY';
  bookCopyId: string;
  bookId: string;
  isbn: string;
  title: string;
  timestamp: number;
} | {
  type: 'LIBRARY_BOOK';
  bookId: string;
  isbn: string;
  timestamp: number;
} | {
  type: 'LIBRARY_USER';
  userType: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  [key: string]: any;
} | null {
  try {
    // Check if it's a data URL (base64 image) instead of JSON
    if (qrData.startsWith('data:image/')) {
      console.error('Received data URL instead of QR code content:', qrData.substring(0, 50) + '...');
      throw new Error('Invalid QR data: received image data URL instead of QR code content');
    }
    
    // Trim whitespace
    const cleanData = qrData.trim();
    
    if (!cleanData) {
      throw new Error('Empty QR data');
    }
    
    console.log('Attempting to parse QR data:', cleanData.substring(0, 100) + (cleanData.length > 100 ? '...' : ''));
    
    const parsed = JSON.parse(cleanData);
    
    if (parsed.type === 'LIBRARY_BOOK_COPY' && parsed.bookCopyId && parsed.bookId && parsed.isbn) {
      return parsed;
    }
    
    if (parsed.type === 'LIBRARY_BOOK' && parsed.bookId && parsed.isbn) {
      return parsed;
    }
    
    if (parsed.type === 'LIBRARY_USER' && parsed.userType && parsed.userId && parsed.firstName && parsed.lastName && parsed.email) {
      return parsed;
    }
    
    console.error('Invalid QR data structure:', parsed);
    return null;
  } catch (error) {
    console.error('Error parsing QR code data:', error);
    console.error('Raw QR data received:', qrData.substring(0, 200) + (qrData.length > 200 ? '...' : ''));
    return null;
  }
}

/**
 * Format text to proper sentence case
 * @param text - The text to format
 * @returns Formatted text in sentence case
 */
export function toSentenceCase(text: string): string {
  if (!text) return '';
  
  return text
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Format author names properly
 * @param author - The author name(s)
 * @returns Properly formatted author name(s)
 */
export function formatAuthorName(author: string): string {
  if (!author) return '';
  
  // Handle multiple authors separated by commas or "and"
  return author
    .split(/,|&|\band\b/i)
    .map(name => name.trim())
    .map(name => toSentenceCase(name))
    .join(', ');
}

/**
 * Format title to proper title case
 * @param title - The title to format
 * @returns Formatted title in title case
 */
export function toTitleCase(title: string): string {
  if (!title) return '';
  
  const smallWords = ['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'if', 'in', 'nor', 'of', 'on', 'or', 'so', 'the', 'to', 'up', 'yet'];
  
  return title
    .toLowerCase()
    .split(' ')
    .map((word, index) => {
      // Always capitalize first and last word
      if (index === 0 || index === title.split(' ').length - 1) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }
      
      // Don't capitalize small words unless they're the first or last word
      if (smallWords.includes(word)) {
        return word;
      }
      
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}
