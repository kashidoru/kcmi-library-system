# Statement of Account (SOA) System Implementation

## Overview

This document outlines the implementation of the improved Statement of Account system for the library fine management module. The system has been redesigned to provide a compact, receipt-sized SOA that borrowers can present to the cashier for payment processing.

## Key Changes

### 1. Compact SOA Layout (Receipt-Sized)

**Changed:** The Statement of Account is now compact (80mm x 140mm) instead of full A4 page.

**Location:** `librarynext2/lib/pdf-utils.ts`

**Features:**
- **Compact Size:** 80mm x 140mm (similar to receipt size)
- **Essential Information Only:**
  - Borrower name and ID
  - Fine ID and details
  - Book title (with text wrapping for long titles)
  - Fine type and date issued
  - **Highlighted amount to pay** in a bordered box
- **Payment Instructions:** Clear 4-step process
- **Librarian Signature Field:** Space for librarian to sign and date
- **Professional Layout:** Clean, organized format suitable for cashier processing

**Benefits:**
- Easy to print and handle
- Appropriate size for presenting to cashier
- Reduces paper waste
- Professional appearance

### 2. Web Application Updates

**Location:** `librarynext2/components/modules/fine-management.tsx`

**What Changed:**
- The "Print Statement" button now generates the new compact SOA format
- Automatically opens in a new browser tab for printing
- Includes librarian signature field for cashier validation

**How to Use:**
1. Navigate to Fine Management module
2. Find the fine record
3. Click the printer icon (🖨️) to generate SOA
4. PDF opens in new tab
5. Print and give to borrower

### 3. Mobile App - Download SOA Feature

**Location:** `LibraryApplication-main/app/`

**Files Updated:**
- `overdue-fines/index.jsx`
- `fines/outstanding.jsx`
- `package.json` (added expo-file-system and expo-sharing)

**What Changed:**
- **Removed:** "Pay Fine" button (payment not in system)
- **Added:** "Download SOA" button (green color)
- **Functionality:** Downloads PDF that can be saved/shared
- **Instructions:** Updated to guide users through cashier payment process

**How It Works:**
1. User views their fines in mobile app
2. Clicks "Download SOA" button
3. Confirmation dialog appears explaining the process
4. User confirms download
5. PDF is downloaded and share dialog opens
6. User can save to device or share via email/messaging
7. User presents SOA to cashier
8. Cashier processes payment
9. User shows cashier receipt to librarian
10. Librarian confirms payment in the system

### 4. Backend API Endpoint

**New Endpoint:** `/api/mobile/users/[id]/fines/[fineId]/download-soa`

**Location:** `librarynext2/src/app/api/mobile/users/[id]/fines/[fineId]/download-soa/route.ts`

**Features:**
- **Authentication:** Verifies user is authenticated
- **Authorization:** Ensures user can only download their own SOA
- **PDF Generation:** Creates compact SOA on-the-fly
- **Secure:** Validates fine ownership before generating document
- **File Naming:** `SOA_[fineId]_[date].pdf`

**API Details:**
```
Method: GET
Auth: Required (Bearer token)
Response: PDF file (application/pdf)
Status Codes:
  - 200: Success (PDF returned)
  - 401: Unauthorized (not logged in)
  - 403: Forbidden (accessing someone else's fine)
  - 404: Fine not found
  - 500: Server error
```

## Business Process Flow

### Old Process (Removed)
❌ "Pay Fine" button → Not implemented (cashier/payment system not in scope)

### New Process (Current)
✅ Complete workflow with external cashier processing:

1. **Fine Generated** (Web App - Librarian)
   - Librarian creates fine in Fine Management module
   - Fine appears in user's mobile app

2. **SOA Generation** (Mobile App - Borrower)
   - Borrower opens mobile app
   - Views outstanding fines
   - Clicks "Download SOA"
   - Downloads PDF statement

3. **Payment Processing** (External - Cashier)
   - Borrower presents SOA to cashier
   - Cashier processes payment
   - Cashier issues receipt
   - **Note:** Requires librarian signature on SOA

4. **Confirmation** (Web App - Librarian)
   - Borrower shows cashier receipt to librarian
   - Librarian verifies receipt matches SOA
   - Librarian confirms payment in Fine Management
   - Fine status updated to "PAID"

## Technical Implementation Details

### Web Application (Next.js)

**PDF Generation Library:** jsPDF
```typescript
// Compact size specification
const doc = new jsPDF({
  unit: 'mm',
  format: [80, 140]  // Width x Height in mm
});
```

**Key Functions:**
- `generateFineStatement(data, generatedBy)` - Opens in new tab for printing
- `generateFineStatementForDownload(data, generatedBy)` - Returns base64 for download

### Mobile Application (React Native/Expo)

**Required Packages:**
```json
{
  "expo-file-system": "~19.0.7",
  "expo-sharing": "~14.0.5"
}
```

**Download Implementation:**
```javascript
// Download to device
const downloadResult = await FileSystem.downloadAsync(
  downloadUrl,
  fileUri,
  { headers: authHeaders }
);

// Share/Save
await Sharing.shareAsync(downloadResult.uri, {
  mimeType: 'application/pdf',
  dialogTitle: 'Statement of Account'
});
```

### Backend API (Next.js API Routes)

**Database Query:**
```typescript
const fine = await prisma.fine.findUnique({
  where: { id: fineId },
  include: {
    user: { select: { id, firstName, lastName, email } },
    borrowtransaction: {
      include: { book: { select: { id, title, author } } }
    }
  }
});
```

## Installation & Deployment

### Web Application
No additional installation required. Changes are already in the codebase.

### Mobile Application
**Required:** Install new dependencies
```bash
cd LibraryApplication-main
npm install
```

This will install:
- `expo-file-system` - For downloading files
- `expo-sharing` - For sharing/saving PDFs

### Backend
No additional installation required. API endpoint is ready to use.

## User Instructions

### For Librarians (Web App)

**Generating SOA:**
1. Open Fine Management module
2. Navigate to Active Fines tab
3. Find the borrower's fine
4. Click printer icon (🖨️) in Actions column
5. SOA preview appears in dialog
6. Click "Print Statement"
7. PDF opens in new tab
8. Print and give to borrower

**Confirming Payment:**
1. Borrower returns with cashier receipt
2. Verify receipt matches SOA amount
3. Click "Confirm Payment" (✓) icon
4. Enter cashier receipt number
5. Click "Confirm Payment"
6. Fine marked as PAID

### For Borrowers (Mobile App)

**Downloading SOA:**
1. Open mobile app
2. Go to "Overdue & Fines" or "Fines" → "Outstanding"
3. Find your fine
4. Tap "Download SOA" button (green)
5. Read confirmation message
6. Tap "Download"
7. Choose to save or share the PDF

**Paying Fine:**
1. Present downloaded SOA to cashier
2. Pay the amount shown on SOA
3. Get receipt from cashier
4. Show receipt to librarian
5. Wait for librarian confirmation
6. Fine will be marked as paid in your app

## Important Notes

### For Administrators
- ⚠️ **Payment system is NOT included** - Cashier handles actual payment
- ✅ **Librarian signature field** is included on SOA for cashier validation
- 📱 **Mobile app does not process payments** - only downloads SOA
- 🔒 **Security:** Users can only download their own SOAs
- 📊 **Tracking:** Receipt numbers are stored for audit trail

### For Developers
- 🔧 **PDF Generation:** Server-side (backend API) for security
- 📦 **File Format:** PDF (80mm x 140mm receipt size)
- 🔐 **Authentication:** Required for all download requests
- 📝 **Logging:** Download attempts should be logged for audit
- ⚡ **Performance:** PDF generated on-demand, not cached

## Testing Checklist

### Web Application
- [ ] SOA generates with correct borrower information
- [ ] SOA displays correct fine amount
- [ ] PDF opens in new tab successfully
- [ ] Printer icon is visible and functional
- [ ] Payment confirmation workflow works
- [ ] Receipt number is saved correctly

### Mobile Application  
- [ ] Download SOA button is visible
- [ ] Download works on Android
- [ ] Download works on iOS
- [ ] Share dialog appears after download
- [ ] PDF can be saved to device
- [ ] PDF can be shared via email/messaging
- [ ] Error handling works (no internet, auth failure, etc.)

### Backend API
- [ ] Authentication required and working
- [ ] Authorization prevents accessing other user's SOAs
- [ ] PDF generates with correct data
- [ ] File download headers are correct
- [ ] Error responses are appropriate
- [ ] Fine not found returns 404
- [ ] Unauthorized access returns 403

## Troubleshooting

### Web App Issues

**Problem:** PDF doesn't open
- **Solution:** Check browser popup blocker settings
- **Alternative:** Allow popups for the library domain

**Problem:** SOA shows "Unknown Book"
- **Solution:** Fine record may be incomplete, check database
- **Fix:** Ensure fine has proper borrowtransaction relationship

### Mobile App Issues

**Problem:** Download fails
- **Solution:** Check internet connection
- **Solution:** Verify user is logged in
- **Solution:** Ensure backend API is running

**Problem:** Packages not installed
- **Solution:** Run `npm install` in mobile app directory
- **Solution:** Clear cache: `expo start -c`

**Problem:** Share dialog doesn't appear (iOS)
- **Solution:** Check iOS permissions for file sharing
- **Alternative:** File is saved to Documents directory

### Backend Issues

**Problem:** 500 error on download
- **Solution:** Check server logs for specific error
- **Common:** Database connection issue
- **Common:** jsPDF library not installed properly

**Problem:** Unauthorized error
- **Solution:** Verify authentication token is being sent
- **Solution:** Check token expiration

## Future Enhancements

Potential improvements for future iterations:

1. **Email SOA:** Send SOA directly to borrower's email
2. **QR Code:** Add QR code to SOA for quick verification
3. **Batch Download:** Download multiple SOAs at once
4. **Print History:** Track when SOAs were generated/downloaded
5. **Custom Templates:** Allow library to customize SOA layout
6. **Multi-language:** Support for different languages
7. **Digital Signature:** Add digital signature instead of manual signature
8. **Payment Gateway:** Integrate online payment option (if required)

## Support & Maintenance

### Regular Maintenance
- Monitor download success/failure rates
- Review user feedback on SOA clarity
- Update payment instructions if cashier process changes
- Ensure PDF generation library stays updated

### Backup & Recovery
- SOAs are generated on-demand, no need to back up
- Ensure fine records are properly backed up
- Receipt numbers are stored for audit trail

## Conclusion

The new Statement of Account system provides a streamlined, professional solution for fine payment processing while maintaining the separation between the library system and cashier/payment operations. The compact receipt-sized format is easier to handle and more appropriate for cashier processing than the previous full-page layout.

**Key Benefits:**
✅ Professional receipt-sized SOA
✅ Mobile app integration for easy access
✅ Proper workflow with cashier integration
✅ Librarian signature field for validation
✅ Secure, user-specific document access
✅ No payment processing in system (as designed)
✅ Clear instructions for all users

---

**Document Version:** 1.0  
**Last Updated:** October 23, 2025  
**Status:** Implemented and Ready for Use

