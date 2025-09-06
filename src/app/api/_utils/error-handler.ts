// Error Handling System for Mobile App Integration
// Provides user-friendly error messages while hiding technical errors

export interface ApiError {
  code: string;
  message: string;
  type: 'USER_ERROR' | 'SYSTEM_ERROR' | 'CODE_ERROR';
  debug?: string;
}

export interface ErrorResponse {
  success: false;
  error: ApiError;
}

export interface SuccessResponse<T = any> {
  success: true;
  data: T;
}

// User-friendly error messages (SHOW to users)
export const USER_FRIENDLY_ERRORS = {
  BORROW_LIMIT: "You have reached your maximum borrowing limit. Please return some books before requesting new ones.",
  BOOK_UNAVAILABLE: "This book is no longer available for borrowing.",
  USER_NOT_FOUND: "User account not found. Please log in again.",
  INVALID_COPY: "The selected copy is no longer available.",
  ALREADY_BORROWED: "You have already borrowed this book.",
  ALREADY_RESERVED: "You have already reserved this book.",
  ACCOUNT_SUSPENDED: "Your account is currently suspended. Please contact the library.",
  OVERDUE_BOOKS: "You have overdue books. Please return them before borrowing new ones.",
  NETWORK_ERROR: "Network connection issue. Please check your internet connection and try again.",
  AUTHENTICATION_ERROR: "Authentication failed. Please log in again.",
  BOOK_NOT_FOUND: "The requested book could not be found.",
  COPY_NOT_FOUND: "The selected book copy is no longer available.",
  RESERVATION_NOT_FOUND: "Reservation not found or has been cancelled.",
  RESERVATION_ALREADY_CANCELLED: "This reservation has already been cancelled.",
  RESERVATION_FULFILLED: "This reservation has already been fulfilled.",
  DUPLICATE_RESERVATION: "You already have an active reservation for this book.",
  BOOK_AVAILABLE: "This book is available for direct borrowing. No reservation needed.",
  INVALID_CONDITION: "Invalid book condition. Please select a valid condition.",
  MISSING_REQUIRED_FIELD: "Please fill in all required fields.",
  INVALID_DATE: "Invalid date format. Please use the correct date format.",
  EXPIRED_RESERVATION: "This reservation has expired.",
  USER_INACTIVE: "Your account is not active. Please contact the library.",
  UNAUTHORIZED_ACCESS: "You don't have permission to perform this action.",
  RATE_LIMIT_EXCEEDED: "Too many requests. Please wait a moment and try again.",
  MAINTENANCE_MODE: "The system is currently under maintenance. Please try again later."
};

// Code errors (HIDE from users - show generic message)
export const CODE_ERRORS = [
  "TypeError",
  "ReferenceError", 
  "SyntaxError",
  "Internal Server Error",
  "Database Connection Error",
  "API Gateway Error",
  "PrismaClientKnownRequestError",
  "PrismaClientUnknownRequestError",
  "PrismaClientValidationError",
  "PrismaClientInitializationError",
  "PrismaClientRustPanicError"
];

// Error types for categorization
export enum ErrorType {
  USER_ERROR = 'USER_ERROR',
  SYSTEM_ERROR = 'SYSTEM_ERROR', 
  CODE_ERROR = 'CODE_ERROR'
}

// Create user-friendly error response
export function createUserError(code: keyof typeof USER_FRIENDLY_ERRORS, debug?: string): ErrorResponse {
  return {
    success: false,
    error: {
      code,
      message: USER_FRIENDLY_ERRORS[code],
      type: ErrorType.USER_ERROR,
      debug: process.env.NODE_ENV === 'development' ? debug : undefined
    }
  };
}

// Create system error response
export function createSystemError(message: string, code: string = 'SYSTEM_ERROR', debug?: string): ErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      type: ErrorType.SYSTEM_ERROR,
      debug: process.env.NODE_ENV === 'development' ? debug : undefined
    }
  };
}

// Create code error response (for debugging)
export function createCodeError(error: Error, debug?: string): ErrorResponse {
  const isCodeError = CODE_ERRORS.some(codeError => 
    error.name === codeError || error.message.includes(codeError)
  );

  if (isCodeError) {
    return {
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong. Please try again later.',
        type: ErrorType.CODE_ERROR,
        debug: process.env.NODE_ENV === 'development' ? 
          `${error.name}: ${error.message}${debug ? ` | ${debug}` : ''}` : undefined
      }
    };
  }

  // If it's not a known code error, treat as system error
  return createSystemError(
    'An unexpected error occurred. Please try again.',
    'UNEXPECTED_ERROR',
    process.env.NODE_ENV === 'development' ? `${error.name}: ${error.message}` : undefined
  );
}

// Handle API errors with proper categorization
export function handleApiError(error: any, context?: string): ErrorResponse {
  console.error(`API Error${context ? ` in ${context}` : ''}:`, error);

  // Handle known Prisma errors
  if (error.code) {
    switch (error.code) {
      case 'P2002':
        return createUserError('DUPLICATE_RESERVATION', `Unique constraint failed: ${error.meta?.target}`);
      case 'P2025':
        return createUserError('BOOK_NOT_FOUND', `Record not found: ${error.meta?.cause}`);
      case 'P2003':
        return createUserError('INVALID_COPY', `Foreign key constraint failed: ${error.meta?.field_name}`);
      default:
        return createCodeError(error, `Prisma error code: ${error.code}`);
    }
  }

  // Handle validation errors
  if (error.name === 'ValidationError' || error.message?.includes('validation')) {
    return createUserError('MISSING_REQUIRED_FIELD', error.message);
  }

  // Handle authentication errors
  if (error.message?.includes('Unauthorized') || error.message?.includes('authentication')) {
    return createUserError('AUTHENTICATION_ERROR', error.message);
  }

  // Handle network errors
  if (error.message?.includes('network') || error.message?.includes('connection')) {
    return createUserError('NETWORK_ERROR', error.message);
  }

  // Handle rate limiting
  if (error.message?.includes('rate limit') || error.message?.includes('too many requests')) {
    return createUserError('RATE_LIMIT_EXCEEDED', error.message);
  }

  // Default to code error handling
  return createCodeError(error, context);
}

// Success response helper
export function createSuccessResponse<T>(data: T): SuccessResponse<T> {
  return {
    success: true,
    data
  };
}

// Error handling for mobile app integration
export function handleMobileError(error: any, operation: string): ErrorResponse {
  const context = `Mobile ${operation}`;
  return handleApiError(error, context);
}

// Validate required fields
export function validateRequiredFields(fields: Record<string, any>, requiredFields: string[]): string | null {
  for (const field of requiredFields) {
    if (!fields[field] || (typeof fields[field] === 'string' && fields[field].trim() === '')) {
      return field;
    }
  }
  return null;
}

// Create validation error
export function createValidationError(missingField: string): ErrorResponse {
  return createUserError('MISSING_REQUIRED_FIELD', `Missing required field: ${missingField}`);
}

// Date validation
export function validateDate(dateString: string): boolean {
  const date = new Date(dateString);
  return !isNaN(date.getTime()) && date > new Date();
}

// Create date validation error
export function createDateValidationError(): ErrorResponse {
  return createUserError('INVALID_DATE', 'Date must be in the future');
}

// Condition validation
export function validateCondition(condition: string): boolean {
  const validConditions = ['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'];
  return validConditions.includes(condition);
}

// Create condition validation error
export function createConditionValidationError(): ErrorResponse {
  return createUserError('INVALID_CONDITION', 'Condition must be one of: EXCELLENT, GOOD, FAIR, POOR, DAMAGED');
}

// Export error types for use in API routes
export const ErrorCodes = {
  BORROW_LIMIT: 'BORROW_LIMIT',
  BOOK_UNAVAILABLE: 'BOOK_UNAVAILABLE',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  INVALID_COPY: 'INVALID_COPY',
  ALREADY_BORROWED: 'ALREADY_BORROWED',
  ALREADY_RESERVED: 'ALREADY_RESERVED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  OVERDUE_BOOKS: 'OVERDUE_BOOKS',
  NETWORK_ERROR: 'NETWORK_ERROR',
  AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
  BOOK_NOT_FOUND: 'BOOK_NOT_FOUND',
  COPY_NOT_FOUND: 'COPY_NOT_FOUND',
  RESERVATION_NOT_FOUND: 'RESERVATION_NOT_FOUND',
  RESERVATION_ALREADY_CANCELLED: 'RESERVATION_ALREADY_CANCELLED',
  RESERVATION_FULFILLED: 'RESERVATION_FULFILLED',
  DUPLICATE_RESERVATION: 'DUPLICATE_RESERVATION',
  BOOK_AVAILABLE: 'BOOK_AVAILABLE',
  INVALID_CONDITION: 'INVALID_CONDITION',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  INVALID_DATE: 'INVALID_DATE',
  EXPIRED_RESERVATION: 'EXPIRED_RESERVATION',
  USER_INACTIVE: 'USER_INACTIVE',
  UNAUTHORIZED_ACCESS: 'UNAUTHORIZED_ACCESS',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  MAINTENANCE_MODE: 'MAINTENANCE_MODE'
} as const;
