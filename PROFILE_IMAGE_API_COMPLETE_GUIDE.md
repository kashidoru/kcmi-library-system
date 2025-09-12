# Complete Profile Image API Guide - Cloudinary Integration

## Overview

This guide provides the complete and correct API implementation for user profile images using Cloudinary. The system supports 2x2 profile photos that display properly in both web and mobile interfaces.

---

## 1. Profile Image API Endpoints

### A. Get User Profile with Images

```typescript
GET /api/mobile/users/[id]/profile
Authorization: Bearer <jwt_token>

Response:
{
  "success": true,
  "data": {
    "id": "user_1757136413169_i5j8zi",
    "firstName": "Davie",
    "lastName": "Villar",
    "fullName": "Davie Villar",
    "email": "jadelawrencea@gmail.com",
    "role": "TEACHER",
    "status": "ACTIVE",

    // CRITICAL: Profile image fields
    "profileImage": "https://res.cloudinary.com/dabtmqfym/image/upload/c_thumb,g_auto/w_128/h_128/library_system/anonymous_studentPhoto_1757136409412",
    "studentPhoto": "https://res.cloudinary.com/dabtmqfym/image/upload/c_thumb,g_auto/w_128/h_128/library_system/anonymous_studentPhoto_1757136409412",
    "idPhoto": "https://res.cloudinary.com/dabtmqfym/image/upload/c_thumb,g_auto/w_128/h_128/library_system/anonymous_idPhoto_1757136411772",

    // QR Code data
    "qrCodeData": {
      "type": "LIBRARY_USER",
      "userType": "STUDENT",
      "userId": "user_1757136413169_i5j8zi",
      "studentId": "user_1757136413169_i5j8zi",
      "firstName": "Davie",
      "lastName": "Villar",
      "email": "jadelawrencea@gmail.com"
    },
    "qrCodeImage": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",

    // Role-specific information
    "teacherInfo": {
      "department": "Social Studies",
      "employeeId": "user_1757136413169_i5j8zi"
    },

    // Statistics
    "statistics": {
      "borrowedBooks": 2,
      "overdueBooks": 0,
      "totalFines": 0,
      "maxBorrows": 3,
      "currentBorrows": 2
    }
  }
}
```

### B. Upload Profile Image

```typescript
POST /api/upload
Content-Type: multipart/form-data
Authorization: Bearer <jwt_token>

FormData:
- file: File (2x2 image, max 5MB)
- userId: string
- type: "studentPhoto" | "idPhoto"

Response (Success):
{
  "success": true,
  "data": {
    "url": "https://res.cloudinary.com/dabtmqfym/image/upload/v1757136409412/library_system/anonymous_studentPhoto_1757136409412",
    "publicId": "library_system/anonymous_studentPhoto_1757136409412",
    "secureUrl": "https://res.cloudinary.com/dabtmqfym/image/upload/v1757136409412/library_system/anonymous_studentPhoto_1757136409412"
  }
}

Response (Error):
{
  "success": false,
  "message": "Only image files are allowed"
}
```

### C. Update User Profile with Image

```typescript
PATCH /api/users/{userId}
Content-Type: application/json
Authorization: Bearer <jwt_token>

Body:
{
  "studentPhoto": "https://res.cloudinary.com/dabtmqfym/image/upload/v1757136409412/library_system/anonymous_studentPhoto_1757136409412",
  "idPhoto": "https://res.cloudinary.com/dabtmqfym/image/upload/v1757136411772/library_system/anonymous_idPhoto_1757136411772"
}

Response:
{
  "success": true,
  "data": {
    "id": "user_1757136413169_i5j8zi",
    "firstName": "Davie",
    "lastName": "Villar",
    "email": "jadelawrencea@gmail.com",
    "studentPhoto": "https://res.cloudinary.com/dabtmqfym/image/upload/v1757136409412/library_system/anonymous_studentPhoto_1757136409412",
    "idPhoto": "https://res.cloudinary.com/dabtmqfym/image/upload/v1757136411772/library_system/anonymous_idPhoto_1757136411772",
    "status": "ACTIVE"
  }
}
```

---

## 2. Backend Implementation

### A. Profile API Route (Correct Implementation)

```typescript
// src/app/api/mobile/users/[id]/profile/route.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateUserQRData, generateQRCodeDataURL } from "@/lib/qr-utils";
import { corsHeaders } from "../../../../_utils/cors";

export const runtime = "nodejs";

export async function OPTIONS(request: NextRequest) {
  return new Response(null, {
    status: 204,
    headers: corsHeaders(request) as HeadersInit,
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;

    console.log("Mobile User Profile API: Fetching profile for user:", userId);

    // Basic Bearer token check
    const authHeader = request.headers.get("authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ success: false, message: "Unauthorized" }),
        {
          status: 401,
          headers: {
            "Content-Type": "application/json",
            ...(corsHeaders(request) as Record<string, string>),
          },
        }
      );
    }

    // Validate user exists and include ALL photo fields
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        status: true,
        lastLogin: true,
        academicLevelType: true,
        gradeLevel: true,
        course: true,
        department: true,
        librarianRole: true,
        studentPhoto: true, // CRITICAL: Include studentPhoto field
        idPhoto: true, // CRITICAL: Include idPhoto field
      },
    });

    if (!user) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { code: "USER_NOT_FOUND", message: "User not found" },
        }),
        {
          status: 404,
          headers: {
            "Content-Type": "application/json",
            ...(corsHeaders(request) as Record<string, string>),
          },
        }
      );
    }

    // Generate QR code data based on user role
    let qrCodeData = "";
    let qrCodeImage = "";
    let additionalData: Record<string, any> = {};

    try {
      if (user.role === "STUDENT") {
        additionalData = {
          academicLevelType: user.academicLevelType,
          gradeLevel: user.gradeLevel,
          course: user.course,
          studentId: user.id,
        };
      } else if (user.role === "TEACHER") {
        additionalData = {
          department: user.department,
          employeeId: user.id,
        };
      } else if (user.role === "LIBRARIAN") {
        additionalData = {
          department: user.department,
          employeeId: user.id,
          librarianRole: user.librarianRole,
        };
      }

      // Generate QR code data
      qrCodeData = generateUserQRData(
        user.id,
        user.firstName,
        user.lastName,
        user.email,
        user.role as "STUDENT" | "TEACHER" | "LIBRARIAN",
        additionalData
      );

      // Generate QR code image (base64 data URL)
      qrCodeImage = await generateQRCodeDataURL(qrCodeData, {
        width: 200,
        margin: 2,
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
      });
    } catch (qrError) {
      console.error(
        "Mobile User Profile API: QR code generation error:",
        qrError
      );
    }

    // Get user statistics
    const borrowedCount = await prisma.borrowtransaction.count({
      where: {
        userId: userId,
        returnDate: null,
        dueDate: { gte: new Date() },
      },
    });

    const overdueCount = await prisma.borrowtransaction.count({
      where: {
        userId: userId,
        returnDate: null,
        dueDate: { lt: new Date() },
      },
    });

    const totalFines = await prisma.fine.aggregate({
      where: {
        userId: userId,
        status: { in: ["UNPAID", "PARTIAL"] },
      },
      _sum: {
        amountDue: true,
      },
    });

    console.log(
      "Mobile User Profile API: Successfully fetched profile for user:",
      userId
    );

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          // Minimal display block for mobile UI
          display: {
            fullName: `${user.firstName} ${user.lastName}`,
            role: user.role,
          },

          // Contract-aligned QR fields
          qrCodeImage: qrCodeImage || "",
          qrCodeData: qrCodeData ? JSON.parse(qrCodeData) : null,

          // Core user information
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          fullName: `${user.firstName} ${user.lastName}`,
          email: user.email,
          role: user.role,
          status: user.status,
          lastLogin: user.lastLogin,

          // CRITICAL: Profile image fields with proper mapping
          profileImage: user.studentPhoto, // Map studentPhoto to profileImage for frontend compatibility
          studentPhoto: user.studentPhoto, // Keep original field name
          idPhoto: user.idPhoto,

          // Role-specific information
          studentInfo:
            user.role === "STUDENT"
              ? {
                  academicLevelType: user.academicLevelType,
                  gradeLevel: user.gradeLevel,
                  course: user.course,
                  studentId: user.id,
                }
              : null,

          teacherInfo:
            user.role === "TEACHER"
              ? {
                  department: user.department,
                  employeeId: user.id,
                }
              : null,

          librarianInfo:
            user.role === "LIBRARIAN"
              ? {
                  department: user.department,
                  employeeId: user.id,
                  librarianRole: user.librarianRole,
                }
              : null,

          // Statistics
          statistics: {
            borrowedBooks: borrowedCount,
            overdueBooks: overdueCount,
            totalFines: totalFines._sum.amountDue || 0,
            maxBorrows: 3,
            currentBorrows: borrowedCount,
          },
        },
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...(corsHeaders(request) as Record<string, string>),
        },
      }
    );
  } catch (error) {
    console.error("Mobile User Profile API Error:", error);
    return new Response(
      JSON.stringify({ success: false, message: "Internal server error" }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          ...(corsHeaders(request) as Record<string, string>),
        },
      }
    );
  }
}
```

### B. Upload API Route (Correct Implementation)

```typescript
// src/app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { corsHeaders } from "../_utils/cors";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const type = formData.get("type") as string; // "studentPhoto" or "idPhoto"
    const userId = (formData.get("userId") as string) || "";

    if (!file) {
      return new Response(
        JSON.stringify({ success: false, message: "No file provided" }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            ...(corsHeaders(request) as Record<string, string>),
          },
        }
      );
    }

    if (!type) {
      return new Response(
        JSON.stringify({ success: false, message: "Missing file type" }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            ...(corsHeaders(request) as Record<string, string>),
          },
        }
      );
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Only image files are allowed",
        }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            ...(corsHeaders(request) as Record<string, string>),
          },
        }
      );
    }

    // Get Cloudinary URL from environment variables
    const cloudinaryUrl = process.env.CLOUDINARY_URL;

    if (!cloudinaryUrl) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Cloudinary configuration missing",
        }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            ...(corsHeaders(request) as Record<string, string>),
          },
        }
      );
    }

    // Parse the CLOUDINARY_URL to extract components
    const urlMatch = cloudinaryUrl.match(
      /cloudinary:\/\/([^:]+):([^@]+)@([^\/]+)/
    );
    if (!urlMatch) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Invalid Cloudinary URL format",
        }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            ...(corsHeaders(request) as Record<string, string>),
          },
        }
      );
    }

    const [, apiKey, apiSecret, cloudName] = urlMatch;

    // Convert file to base64 for Cloudinary
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Image = buffer.toString("base64");
    const dataURI = `data:${file.type};base64,${base64Image}`;

    // Create the upload URL
    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

    // Prepare consistent publicId and timestamp for signing
    const userSegment = userId || "anonymous";
    const publicId = `${userSegment}_${type}_${Date.now()}`;
    const timestamp = Math.round(new Date().getTime() / 1000).toString();

    // Create form data for Cloudinary
    const cloudinaryFormData = new FormData();
    cloudinaryFormData.append("file", dataURI);
    cloudinaryFormData.append("public_id", publicId);
    cloudinaryFormData.append("folder", "library_system");
    cloudinaryFormData.append("api_key", apiKey);
    cloudinaryFormData.append("timestamp", timestamp);

    // Generate signature for signed upload
    const signatureString = `folder=library_system&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto
      .createHash("sha1")
      .update(signatureString)
      .digest("hex");
    cloudinaryFormData.append("signature", signature);

    console.log("🔄 Uploading to Cloudinary:", {
      cloudName,
      userId,
      type,
      fileSize: file.size,
      publicId,
    });

    // Upload to Cloudinary with signed upload
    const cloudinaryResponse = await fetch(uploadUrl, {
      method: "POST",
      body: cloudinaryFormData,
    });

    if (!cloudinaryResponse.ok) {
      const errorText = await cloudinaryResponse.text();
      console.error("Cloudinary upload error:", errorText);
      return new Response(
        JSON.stringify({ success: false, message: "Upload failed" }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            ...(corsHeaders(request) as Record<string, string>),
          },
        }
      );
    }

    const cloudinaryData = await cloudinaryResponse.json();

    console.log("✅ Upload successful:", cloudinaryData.secure_url);

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          url: cloudinaryData.secure_url,
          publicId: cloudinaryData.public_id,
          secureUrl: cloudinaryData.secure_url,
        },
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...(corsHeaders(request) as Record<string, string>),
        },
      }
    );
  } catch (error) {
    console.error("Upload API Error:", error);
    return new Response(
      JSON.stringify({ success: false, message: "Internal server error" }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          ...(corsHeaders(request) as Record<string, string>),
        },
      }
    );
  }
}
```

---

## 3. Frontend Implementation

### A. Profile Image Display Component

```tsx
import React, { useState, useEffect } from "react";
import { cloudinaryService } from "@/lib/cloudinary";

interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  profileImage?: string;
  studentPhoto?: string;
  idPhoto?: string;
}

interface ProfileImageDisplayProps {
  userId: string;
  size?: "small" | "medium" | "large";
  showIdPhoto?: boolean;
}

export const ProfileImageDisplay: React.FC<ProfileImageDisplayProps> = ({
  userId,
  size = "medium",
  showIdPhoto = false,
}) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProfile();
  }, [userId]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/mobile/users/${userId}/profile`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const result = await response.json();

      if (result.success) {
        setProfile(result.data);
      } else {
        setError(result.message || "Failed to fetch profile");
      }
    } catch (error) {
      console.error("Profile fetch error:", error);
      setError("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = () => {
    if (!profile) return "/default-avatar.png";

    // Use profileImage first, then studentPhoto as fallback
    const imageUrl = profile.profileImage || profile.studentPhoto;

    if (!imageUrl) return "/default-avatar.png";

    // Apply Cloudinary optimizations based on size
    const sizeMap = {
      small: 64,
      medium: 128,
      large: 256,
    };

    try {
      return cloudinaryService.buildProfilePhotoUrl(imageUrl, sizeMap[size]);
    } catch (error) {
      console.warn("Failed to optimize image URL:", error);
      return imageUrl;
    }
  };

  const getSizeClasses = () => {
    const sizeMap = {
      small: "w-16 h-16",
      medium: "w-32 h-32",
      large: "w-48 h-48",
    };
    return sizeMap[size];
  };

  if (loading) {
    return (
      <div
        className={`${getSizeClasses()} bg-gray-200 rounded-full animate-pulse`}
      ></div>
    );
  }

  if (error) {
    return (
      <div
        className={`${getSizeClasses()} bg-red-100 rounded-full flex items-center justify-center`}
      >
        <span className="text-red-500 text-xs">Error</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-2">
      {/* Main Profile Image */}
      <img
        src={getImageUrl()}
        alt={profile?.fullName || "Profile"}
        className={`${getSizeClasses()} rounded-full object-cover border-4 border-gray-200`}
        onError={(e) => {
          // Fallback to default avatar if image fails to load
          e.currentTarget.src = "/default-avatar.png";
        }}
      />

      {/* ID Photo (if requested) */}
      {showIdPhoto && profile?.idPhoto && (
        <div className="mt-2">
          <img
            src={cloudinaryService.buildProfilePhotoUrl(profile.idPhoto, 64)}
            alt="ID Photo"
            className="w-16 h-16 rounded object-cover border-2 border-gray-300"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>
      )}

      {/* User Info */}
      {profile && (
        <div className="text-center">
          <h3 className="font-semibold text-gray-800">{profile.fullName}</h3>
          <p className="text-sm text-gray-600 capitalize">
            {profile.role.toLowerCase()}
          </p>
          <span
            className={`inline-block px-2 py-1 text-xs rounded-full ${
              profile.status === "ACTIVE"
                ? "bg-green-100 text-green-800"
                : "bg-yellow-100 text-yellow-800"
            }`}
          >
            {profile.status}
          </span>
        </div>
      )}
    </div>
  );
};
```

### B. Profile Image Upload Component

```tsx
import React, { useState } from "react";
import { cloudinaryService } from "@/lib/cloudinary";

interface ProfileImageUploadProps {
  userId: string;
  currentImage?: string;
  onImageUpdate: (imageUrl: string) => void;
  type?: "studentPhoto" | "idPhoto";
}

export const ProfileImageUpload: React.FC<ProfileImageUploadProps> = ({
  userId,
  currentImage,
  onImageUpdate,
  type = "studentPhoto",
}) => {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentImage || null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file");
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must be less than 5MB");
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload file
    uploadImage(file);
  };

  const uploadImage = async (file: File) => {
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("userId", userId);
      formData.append("type", type);

      console.log("📤 Uploading image...", { type, userId });

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        console.log("✅ Upload successful:", result.data.url);

        // Update user profile with new image URL
        await updateUserProfile(result.data.url);
        onImageUpdate(result.data.url);
        alert("Profile image updated successfully!");
      } else {
        throw new Error(result.message || "Upload failed");
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert(error instanceof Error ? error.message : "Please try again");
      setPreview(currentImage || null);
    } finally {
      setUploading(false);
    }
  };

  const updateUserProfile = async (imageUrl: string) => {
    const response = await fetch(`/api/users/${userId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ [type]: imageUrl }),
    });

    if (!response.ok) {
      throw new Error("Failed to update profile");
    }
  };

  const getOptimizedImageUrl = (url: string) => {
    if (!url) return "/default-avatar.png";

    try {
      return cloudinaryService.buildProfilePhotoUrl(url, 128);
    } catch (error) {
      console.warn("Failed to optimize image URL:", error);
      return url;
    }
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Profile Image Display */}
      <div className="relative">
        <img
          src={getOptimizedImageUrl(preview || currentImage || "")}
          alt="Profile"
          className="w-32 h-32 rounded-full object-cover border-4 border-gray-200"
        />
        {uploading && (
          <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
        )}
      </div>

      {/* Upload Button */}
      <label className="cursor-pointer">
        <input
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          disabled={uploading}
          className="hidden"
        />
        <div className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50">
          {uploading ? "Uploading..." : "Change Photo"}
        </div>
      </label>

      <p className="text-sm text-gray-500 text-center">
        Upload a 2x2 photo (max 5MB)
        <br />
        Supported formats: JPG, PNG, GIF
      </p>
    </div>
  );
};
```

---

## 4. Mobile Integration

### A. React Native Profile Component

```tsx
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  profileImage?: string;
  studentPhoto?: string;
  idPhoto?: string;
}

interface MobileProfileProps {
  userId: string;
}

export const MobileProfile: React.FC<MobileProfileProps> = ({ userId }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, [userId]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/mobile/users/${userId}/profile`, {
        headers: {
          Authorization: `Bearer ${await getAuthToken()}`,
        },
      });

      const result = await response.json();

      if (result.success) {
        setProfile(result.data);
      } else {
        Alert.alert("Error", result.message || "Failed to fetch profile");
      }
    } catch (error) {
      console.error("Profile fetch error:", error);
      Alert.alert("Error", "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async () => {
    try {
      // Request permission
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permissionResult.granted === false) {
        Alert.alert(
          "Permission Required",
          "Permission to access camera roll is required!"
        );
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1], // 1:1 aspect ratio for 2x2 photos
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Image picker error:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const uploadImage = async (imageUri: string) => {
    try {
      const formData = new FormData();
      formData.append("file", {
        uri: imageUri,
        type: "image/jpeg",
        name: "profile.jpg",
      } as any);
      formData.append("userId", userId);
      formData.append("type", "studentPhoto");

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const result = await response.json();

      if (result.success) {
        // Update user profile
        await updateUserProfile(result.data.url);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                profileImage: result.data.url,
                studentPhoto: result.data.url,
              }
            : null
        );

        Alert.alert("Success", "Profile image updated successfully!");
      } else {
        throw new Error(result.message || "Upload failed");
      }
    } catch (error) {
      console.error("Upload error:", error);
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Please try again"
      );
    }
  };

  const updateUserProfile = async (imageUrl: string) => {
    const response = await fetch(`/api/users/${userId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ studentPhoto: imageUrl }),
    });

    if (!response.ok) {
      throw new Error("Failed to update profile");
    }
  };

  const getImageUrl = () => {
    if (!profile) return null;

    // Use profileImage first, then studentPhoto as fallback
    const imageUrl = profile.profileImage || profile.studentPhoto;

    if (!imageUrl) return null;

    // Apply Cloudinary optimizations for mobile
    try {
      // Use Cloudinary URL transformation for mobile optimization
      return `${imageUrl}?w_128,h_128,c_fill,g_auto,q_auto,f_auto`;
    } catch (error) {
      console.warn("Failed to optimize image URL:", error);
      return imageUrl;
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingPlaceholder} />
        <Text>Loading...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Failed to load profile</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Profile Image */}
      <TouchableOpacity
        onPress={handleImageUpload}
        style={styles.imageContainer}
      >
        <Image
          source={{ uri: getImageUrl() || "/default-avatar.png" }}
          style={styles.profileImage}
          defaultSource={require("./default-avatar.png")}
        />
        <View style={styles.uploadOverlay}>
          <Text style={styles.uploadText}>Tap to change</Text>
        </View>
      </TouchableOpacity>

      {/* User Info */}
      <Text style={styles.fullName}>{profile.fullName}</Text>
      <Text style={styles.email}>{profile.email}</Text>
      <Text style={styles.role}>{profile.role}</Text>

      <View style={styles.statusContainer}>
        <Text
          style={[
            styles.status,
            { color: profile.status === "ACTIVE" ? "#059669" : "#D97706" },
          ]}
        >
          {profile.status}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#f9fafb",
  },
  imageContainer: {
    position: "relative",
    marginBottom: 20,
  },
  profileImage: {
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 4,
    borderColor: "#e5e7eb",
  },
  uploadOverlay: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  uploadText: {
    color: "white",
    fontSize: 12,
    fontWeight: "500",
  },
  fullName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 4,
  },
  email: {
    fontSize: 16,
    color: "#6b7280",
    marginBottom: 4,
  },
  role: {
    fontSize: 14,
    color: "#6b7280",
    textTransform: "capitalize",
    marginBottom: 8,
  },
  statusContainer: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: "#f3f4f6",
  },
  status: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  loadingPlaceholder: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: "#e5e7eb",
    marginBottom: 20,
  },
  errorText: {
    fontSize: 16,
    color: "#dc2626",
  },
});
```

---

## 5. Cloudinary URL Structure

### A. Image URL Format

```
https://res.cloudinary.com/{cloud_name}/image/upload/{transformations}/{public_id}
```

### B. Common Transformations for Profile Images

```typescript
// 2x2 Profile Photo (128x128)
const profileUrl = `${baseUrl}?w_128,h_128,c_fill,g_auto,q_auto,f_auto`;

// Thumbnail (64x64)
const thumbnailUrl = `${baseUrl}?w_64,h_64,c_fill,g_auto,q_auto,f_auto`;

// Large Display (256x256)
const largeUrl = `${baseUrl}?w_256,h_256,c_fill,g_auto,q_auto,f_auto`;

// Mobile Optimized
const mobileUrl = `${baseUrl}?w_128,h_128,c_thumb,g_auto,q_80,f_auto`;
```

### C. Public ID Structure

```
library_system/{userId}_{type}_{timestamp}
```

Examples:

- `library_system/user_123_studentPhoto_1757136409412`
- `library_system/user_123_idPhoto_1757136411772`
- `library_system/anonymous_studentPhoto_1757136409412`

---

## 6. Environment Variables

```env
# Cloudinary Configuration
CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME

# For client-side usage (optional)
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
NEXT_PUBLIC_CLOUDINARY_API_KEY=your_api_key
```

---

## 7. Testing Checklist

### A. Profile Image Display

- [ ] Profile images load correctly in web interface
- [ ] Profile images load correctly in mobile interface
- [ ] Fallback to default avatar when image fails
- [ ] Proper Cloudinary URL transformations applied
- [ ] Images display in correct aspect ratio (1:1 for 2x2)

### B. Image Upload

- [ ] File validation (type and size)
- [ ] Successful upload to Cloudinary
- [ ] Database update with new image URL
- [ ] Real-time UI update after upload
- [ ] Error handling for failed uploads

### C. API Responses

- [ ] Profile API returns both `profileImage` and `studentPhoto` fields
- [ ] Upload API returns proper Cloudinary URLs
- [ ] Update API properly saves image URLs
- [ ] CORS headers included for mobile requests

---

This guide provides the complete and correct implementation for profile images using Cloudinary. The system ensures that 2x2 photos display properly in both web and mobile interfaces with proper URL transformations and fallback handling.
