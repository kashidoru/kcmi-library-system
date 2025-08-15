# QR Code Implementation Guide

## Overview

The library management system now includes real QR codes for each book that can be printed and scanned for efficient book management.

## Features

### 1. Real QR Code Generation

- Each book gets a unique QR code containing:
  - Book ID
  - ISBN
  - Timestamp
  - Library identification

### 2. QR Code Display

- **Books Table**: Small QR codes (40x40px) for quick reference
- **Book Details View**: Large QR codes (150x150px) with print/download options
- **Copies Table**: Small QR codes (30x30px) for individual copy identification

### 3. Text Formatting

All book input fields now automatically format text to proper cases:

#### Title Fields

- Automatically converts to **Title Case**
- Example: "the art of computer programming" → "The Art of Computer Programming"

#### Author Fields

- Formats multiple authors properly
- Handles separators (commas, "and", "&")
- Example: "donald e. knuth" → "Donald E. Knuth"
- Example: "john smith, jane doe" → "John Smith, Jane Doe"

#### Publisher/Category/Edition Fields

- Converts to **Sentence Case**
- Example: "addison-wesley professional" → "Addison-wesley Professional"

### 4. Print and Download

- **Download**: Save QR code as PNG image
- **Print**: Print QR code with book information label
- Optimized for printing on labels

## QR Code Data Structure

```json
{
  "type": "LIBRARY_BOOK",
  "bookId": "BK001",
  "isbn": "978-0-123456-78-9",
  "timestamp": 1640995200000
}
```

## Implementation Details

### Files Created/Modified

1. **lib/qr-utils.ts** - QR code generation utilities and text formatting
2. **components/ui/qr-code.tsx** - Reusable QR code component
3. **components/modules/book-inventory-enhanced.tsx** - Enhanced with QR codes and formatting
4. **components/modules/book-inventory.tsx** - Basic inventory with QR codes and formatting

### Dependencies Added

- **qrcode**: QR code generation library
- **@types/qrcode**: TypeScript types for qrcode

## Usage in Borrow Books Module

When implementing the camera scanning feature in the borrow books module:

1. Use a QR code scanning library (like `qr-scanner` or `html5-qrcode`)
2. Parse the scanned data using `parseBookQRData()` from `lib/qr-utils.ts`
3. Extract the `bookId` from the parsed data to identify the book

Example:

```typescript
import { parseBookQRData } from "@/lib/qr-utils";

const handleQRScan = (scannedData: string) => {
  const bookData = parseBookQRData(scannedData);
  if (bookData) {
    // Use bookData.bookId to find and borrow the book
    borrowBook(bookData.bookId);
  }
};
```

## Printing Guidelines

- QR codes are optimized for printing at 150x150px (1.5 inches at 100 DPI)
- Each QR code includes book ID and ISBN for manual identification
- Print on white labels for best scanning results
- Ensure good contrast between QR code and background

## Troubleshooting

### QR Code Not Generating

- Check that both `bookId` and `isbn` are provided
- Verify network connectivity for QR generation
- Check browser console for error messages

### Scanning Issues

- Ensure good lighting when scanning
- Hold camera steady and at appropriate distance
- Clean the QR code surface if printed
- Verify QR code is not damaged or distorted
