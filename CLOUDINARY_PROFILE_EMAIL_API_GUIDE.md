# Cloudinary Profile Image & Email Notification API Guide

This guide provides comprehensive instructions for implementing user profile image uploads using Cloudinary and email notifications for account verification.

## Overview

The system supports:

- **2x2 profile image uploads** via Cloudinary
- **Automatic email notifications** for account verification
- **Real-time profile updates** across the system
- **Optimized image delivery** with transformations

---

## 1) Cloudinary Profile Image Upload

### Endpoint

```
POST /api/upload
```

### Request Headers

```
Content-Type: multipart/form-data
```

### Request Body (FormData)

| Field  | Type   | Required | Description                   |
| ------ | ------ | -------- | ----------------------------- |
| file   | File   | Yes      | Image file (JPG, PNG, WebP)   |
| type   | String | Yes      | "studentPhoto" or "idPhoto"   |
| userId | String | Yes      | User ID for file organization |

### Response Format

#### Success Response (200 OK)

```json
{
  "success": true,
  "data": {
    "url": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/library_system/user_123_studentPhoto_1234567890.jpg",
    "publicId": "library_system/user_123_studentPhoto_1234567890"
  }
}
```

#### Error Response (400 Bad Request)

```json
{
  "success": false,
  "message": "Only image files are allowed"
}
```

### Implementation Example (React/JavaScript)

```javascript
const uploadProfileImage = async (file, userId, type = "studentPhoto") => {
  try {
    // Validate file type
    if (!file.type.startsWith("image/")) {
      throw new Error("Only image files are allowed");
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("File size must be less than 5MB");
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);
    formData.append("userId", userId);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Upload failed");
    }

    return data.data;
  } catch (error) {
    console.error("Upload error:", error);
    throw error;
  }
};

// Usage example
const handleImageUpload = async (imageFile, userId) => {
  try {
    const uploadResult = await uploadProfileImage(
      imageFile,
      userId,
      "studentPhoto"
    );

    // Update user profile with new image URL
    await updateUserProfile(userId, {
      studentPhoto: uploadResult.url,
    });

    console.log("Profile image updated:", uploadResult.url);
  } catch (error) {
    console.error("Failed to upload image:", error);
  }
};
```

---

## 2) Update User Profile with Image

### Endpoint

```
PATCH /api/users/{userId}
```

### Request Headers

```
Content-Type: application/json
```

### Request Body

```json
{
  "studentPhoto": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/library_system/user_123_studentPhoto_1234567890.jpg",
  "idPhoto": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/library_system/user_123_idPhoto_1234567890.jpg"
}
```

### Response Format

```json
{
  "id": "user_123",
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "studentPhoto": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/library_system/user_123_studentPhoto_1234567890.jpg",
  "idPhoto": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/library_system/user_123_idPhoto_1234567890.jpg",
  "status": "PENDING",
  "studentPhotoApproved": false,
  "idPhotoApproved": false
}
```

---

## 3) Profile Image Display with Optimizations

### Cloudinary Image Transformations

The system automatically optimizes images for different use cases:

#### Profile Photo (2x2 inches equivalent)

```javascript
// 200x200px with face detection and auto-crop
const profileUrl = buildProfilePhotoUrl(publicId, 200);
// Result: https://res.cloudinary.com/your-cloud/image/upload/c_fill,g_face,h_200,w_200,q_80,f_auto/library_system/user_123_studentPhoto_1234567890.jpg
```

#### Thumbnail (for lists)

```javascript
// 150x150px thumbnail
const thumbnailUrl = buildThumbnailUrl(publicId, 150);
// Result: https://res.cloudinary.com/your-cloud/image/upload/c_thumb,g_auto,h_150,w_150,q_70,f_auto/library_system/user_123_studentPhoto_1234567890.jpg
```

### React Component Example

```javascript
import React, { useState, useRef } from "react";
import { cloudinaryService } from "@/lib/cloudinary";

const ProfileImageUpload = ({
  userId,
  currentImage,
  onImageUpdate,
  type = "studentPhoto",
  disabled = false,
  size = 200,
}) => {
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(currentImage || "");
  const [showImageModal, setShowImageModal] = useState(false);
  const fileInputRef = useRef(null);

  const pickImage = () => {
    if (disabled) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be less than 5MB");
      return;
    }

    await uploadImage(file);
  };

  const uploadImage = async (file) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);
      formData.append("userId", userId);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Upload failed");
      }

      // Update user profile with new image URL
      const updateResponse = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          [type]: data.data.url,
        }),
      });

      if (updateResponse.ok) {
        setImageUrl(data.data.url);
        onImageUpdate(data.data.url);
        alert("Profile image updated successfully!");
      } else {
        throw new Error("Failed to update profile");
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert(error instanceof Error ? error.message : "Please try again");
    } finally {
      setUploading(false);
    }
  };

  const getOptimizedImageUrl = (url) => {
    if (!url) return "";
    try {
      return cloudinaryService.buildProfilePhotoUrl(url, size);
    } catch (error) {
      console.warn("Failed to optimize image URL:", error);
      return url;
    }
  };

  return (
    <div className="flex flex-col items-center my-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        onClick={pickImage}
        disabled={disabled || uploading}
        className={`relative rounded-full border-2 border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden ${
          disabled
            ? "opacity-60 cursor-not-allowed"
            : "cursor-pointer hover:border-blue-500"
        }`}
        style={{ width: size, height: size }}
      >
        {imageUrl ? (
          <img
            src={getOptimizedImageUrl(imageUrl)}
            alt="Profile"
            className="w-full h-full object-cover rounded-full"
            onClick={() => setShowImageModal(true)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center p-5 text-center">
            <span
              className="text-gray-500 font-medium"
              style={{ fontSize: size * 0.08 }}
            >
              Tap to add{" "}
              {type === "studentPhoto" ? "student photo" : "ID photo"}
            </span>
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 bg-black bg-opacity-70 flex flex-col items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <span className="text-white mt-2 text-sm font-medium">
              Uploading...
            </span>
          </div>
        )}

        {!uploading && !disabled && (
          <div className="absolute bottom-1 right-1 bg-blue-500 rounded-full w-8 h-8 flex items-center justify-center border-2 border-white">
            <span className="text-white text-sm">📷</span>
          </div>
        )}
      </button>

      <p
        className="mt-2 text-gray-500 text-center text-sm"
        style={{ fontSize: size * 0.06 }}
      >
        2x2 inches (1:1 ratio) recommended
      </p>

      {/* Image Preview Modal */}
      {showImageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
          <div className="flex flex-col items-center">
            <img
              src={getOptimizedImageUrl(imageUrl)}
              alt="Profile Preview"
              className="max-w-[90vw] max-h-[90vh] object-contain"
            />
            <button
              onClick={() => setShowImageModal(false)}
              className="mt-5 text-white text-base font-medium"
            >
              Click to close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileImageUpload;
```

---

## 4) Email Notification System

### Account Verification Email

When a user's account is verified, an email notification is automatically sent.

#### Email Templates

**Account Approved:**

- Subject: "Account Approved - KCMI Library System"
- Content: Welcome message with account activation details

**Account Rejected:**

- Subject: "Account Rejected - KCMI Library System"
- Content: Rejection reason and next steps

**Photo Approved/Rejected:**

- Subject: "Student Photo Approved/Rejected - KCMI Library System"
- Content: Photo status and requirements

### Backend Integration

The email service is automatically triggered when:

1. **Account Status Changes** (PENDING → ACTIVE)
2. **Photo Approval/Rejection**
3. **Account Rejection**

#### Example: Account Approval with Email

```javascript
// In your user approval API endpoint
import { sendUserApprovalEmail } from "@/lib/email-service";

export async function approveUser(userId) {
  try {
    // Update user status
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        status: "ACTIVE",
        // ... other fields
      },
    });

    // Send approval email
    await sendUserApprovalEmail(
      user.email,
      user.firstName,
      user.lastName,
      "account",
      "approved"
    );

    return { success: true, user };
  } catch (error) {
    console.error("Approval error:", error);
    throw error;
  }
}
```

---

## 5) Environment Configuration

### Required Environment Variables

```env
# Cloudinary Configuration
CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name

# Email Configuration
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-gmail@gmail.com
```

### Cloudinary Setup

1. **Create Cloudinary Account**

   - Sign up at [cloudinary.com](https://cloudinary.com)
   - Get your Cloud Name, API Key, and API Secret

2. **Configure Environment Variables**

   ```env
   CLOUDINARY_URL=cloudinary://123456789012345:abcdefghijklmnopqrstuvwxyz1234567890abcd@your-cloud-name
   ```

3. **Test Upload**
   ```bash
   curl -X GET "http://localhost:3000/api/upload"
   ```

### Email Setup (Gmail)

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Generate App Password**

   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"

3. **Configure Environment Variables**
   ```env
   EMAIL_USER=your-gmail@gmail.com
   EMAIL_PASS=your-16-character-app-password
   EMAIL_FROM=your-gmail@gmail.com
   ```

---

## 6) Database Schema Updates

### User Table Fields

The following fields are already available in the user table:

```sql
-- Profile images
studentPhoto VARCHAR(255) NULL,           -- Cloudinary URL for student photo
idPhoto VARCHAR(255) NULL,                -- Cloudinary URL for ID photo

-- Photo approval status
studentPhotoApproved BOOLEAN DEFAULT FALSE,
studentPhotoApprovedAt DATETIME NULL,
studentPhotoApprovedBy VARCHAR(255) NULL,
studentPhotoRejected BOOLEAN DEFAULT FALSE,
studentPhotoRejectionReason VARCHAR(255) NULL,

idPhotoApproved BOOLEAN DEFAULT FALSE,
idPhotoApprovedAt DATETIME NULL,
idPhotoApprovedBy VARCHAR(255) NULL,
idPhotoRejected BOOLEAN DEFAULT FALSE,
idPhotoRejectionReason VARCHAR(255) NULL,
```

### No Database Changes Required

The current schema already supports all required fields for profile images and email notifications.

---

## 7) API Endpoints Summary

| Endpoint                         | Method   | Purpose                            | Authentication |
| -------------------------------- | -------- | ---------------------------------- | -------------- |
| `/api/upload`                    | POST     | Upload profile image to Cloudinary | None (public)  |
| `/api/users/{id}`                | PATCH    | Update user profile with image URL | None (public)  |
| `/api/users/{id}/approve`        | POST     | Approve user account + send email  | Admin          |
| `/api/users/{id}/reject`         | POST     | Reject user account + send email   | Admin          |
| `/api/users/{id}/photo-approval` | POST     | Approve/reject photos + send email | Admin          |
| `/api/test-email`                | GET/POST | Test email configuration           | None (public)  |

---

## 8) Frontend Integration Checklist

### Cloudinary Integration

- [ ] Set up Cloudinary environment variables
- [ ] Implement image upload component
- [ ] Add image validation (type, size)
- [ ] Handle upload progress and errors
- [ ] Display optimized images with transformations

### Email Notifications

- [ ] Configure Gmail SMTP settings
- [ ] Test email delivery
- [ ] Implement email templates
- [ ] Add error handling for email failures
- [ ] Set up email logging

### User Experience

- [ ] Add loading states during upload
- [ ] Show upload progress
- [ ] Display success/error messages
- [ ] Implement image preview before upload
- [ ] Add image cropping functionality

---

## 9) Error Handling

### Common Upload Errors

```javascript
const handleUploadError = (error) => {
  switch (error.message) {
    case "Only image files are allowed":
      alert("Invalid File", "Please select an image file (JPG, PNG, WebP)");
      break;
    case "File size must be less than 5MB":
      alert("File Too Large", "Please select an image smaller than 5MB");
      break;
    case "Cloudinary configuration missing":
      alert("Service Error", "Image upload service is temporarily unavailable");
      break;
    default:
      alert("Upload Failed", "Please try again later");
  }
};
```

### Email Error Handling

```javascript
const handleEmailError = (error) => {
  console.error("Email sending failed:", error);
  // Log error but don't block user operations
  // Email failures should not prevent account approval
};
```

---

## 10) Testing

### Upload Testing

```bash
# Test upload endpoint
curl -X POST "http://localhost:3000/api/upload" \
  -F "file=@test-image.jpg" \
  -F "type=studentPhoto" \
  -F "userId=test_user_123"
```

### Email Testing

```bash
# Test email configuration
curl -X GET "http://localhost:3000/api/test-email"
```

---

## Notes

- **Image Optimization**: All images are automatically optimized for web delivery
- **Security**: Uploads are validated for file type and size
- **Performance**: Images are served via CDN for fast loading
- **Email Reliability**: Multiple SMTP configurations for redundancy
- **User Experience**: Real-time feedback during upload and approval processes
- **Data Integrity**: All profile changes are logged and auditable

The system is designed to handle high-volume image uploads and email notifications efficiently while maintaining data security and user experience standards.
