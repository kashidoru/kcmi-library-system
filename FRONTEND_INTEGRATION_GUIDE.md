# Frontend Integration Guide - Profile Images, Book Recommendations & Requests Hub

## Overview

This guide provides complete frontend integration for:

1. **Profile Image Display & Upload** - Cloudinary integration for user 2x2 profile photos
2. **Book Recommendations System** - Personalized book recommendations based on user history
3. **Email Notifications** - Account verification and photo approval notifications
4. **Requests Hub** - Unified screen for Book Requests and Reservations/Renewals tabs

---

## 1. Profile Image System

### A. API Endpoints

#### Get User Profile (with Profile Image)

```typescript
GET /api/mobile/users/[id]/profile
Authorization: Bearer <jwt_token>

Response:
{
  "success": true,
  "data": {
    "id": "user_123",
    "firstName": "John",
    "lastName": "Doe",
    "fullName": "John Doe",
    "email": "john@example.com",
    "role": "STUDENT",
    "status": "ACTIVE",
    "profileImage": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/student-photos/user_123.jpg",
    "studentPhoto": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/student-photos/user_123.jpg",
    "qrCodeData": {...},
    "qrCodeImage": "data:image/png;base64,...",
    "studentInfo": {
      "studentId": "2024-001",
      "courseProgram": "Computer Science",
      "yearLevel": "3rd Year"
    }
  }
}
```

#### Upload Profile Image

```typescript
POST /api/upload
Content-Type: multipart/form-data
Authorization: Bearer <jwt_token>

FormData:
- file: File (2x2 image, max 5MB)
- userId: string
- type: "student-photo"

Response:
{
  "success": true,
  "data": {
    "url": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/student-photos/user_123.jpg",
    "publicId": "student-photos/user_123",
    "secureUrl": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/student-photos/user_123.jpg"
  }
}
```

#### Update User Profile

```typescript
PATCH /api/users/{userId}
Content-Type: application/json
Authorization: Bearer <jwt_token>

Body:
{
  "studentPhoto": "https://res.cloudinary.com/your-cloud/image/upload/v1234567890/student-photos/user_123.jpg"
}

Response:
{
  "success": true,
  "message": "Profile updated successfully"
}
```

### B. Frontend Components

#### Profile Image Upload Component

```tsx
import React, { useState } from "react";
import { toast } from "react-hot-toast";

interface ProfileImageUploadProps {
  userId: string;
  currentImage?: string;
  onImageUpdate: (imageUrl: string) => void;
}

export const ProfileImageUpload: React.FC<ProfileImageUploadProps> = ({
  userId,
  currentImage,
  onImageUpdate,
}) => {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentImage || null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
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
      formData.append("type", "student-photo");

      const response = await fetch("/api/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        // Update user profile with new image URL
        await updateUserProfile(result.data.url);
        onImageUpdate(result.data.url);
        toast.success("Profile image updated successfully!");
      } else {
        throw new Error(result.message || "Upload failed");
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload image. Please try again.");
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
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ studentPhoto: imageUrl }),
    });

    if (!response.ok) {
      throw new Error("Failed to update profile");
    }
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Profile Image Display */}
      <div className="relative">
        <img
          src={preview || "/default-avatar.png"}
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

#### Profile Display Component

```tsx
import React, { useState, useEffect } from "react";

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
  studentInfo?: {
    studentId: string;
    courseProgram: string;
    yearLevel: string;
  };
}

export const ProfileDisplay: React.FC<{ userId: string }> = ({ userId }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, [userId]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`/api/mobile/users/${userId}/profile`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const result = await response.json();

      if (result.success) {
        setProfile(result.data);
      } else {
        console.error("Failed to fetch profile:", result.message);
      }
    } catch (error) {
      console.error("Profile fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpdate = (imageUrl: string) => {
    if (profile) {
      setProfile({
        ...profile,
        profileImage: imageUrl,
        studentPhoto: imageUrl,
      });
    }
  };

  if (loading) {
    return <div className="animate-pulse bg-gray-200 h-64 rounded-lg"></div>;
  }

  if (!profile) {
    return <div className="text-red-500">Failed to load profile</div>;
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center space-x-6">
        {/* Profile Image */}
        <img
          src={
            profile.profileImage ||
            profile.studentPhoto ||
            "/default-avatar.png"
          }
          alt={profile.fullName}
          className="w-24 h-24 rounded-full object-cover border-4 border-gray-200"
        />

        {/* Profile Info */}
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-800">
            {profile.fullName}
          </h2>
          <p className="text-gray-600">{profile.email}</p>
          <p className="text-sm text-gray-500 capitalize">
            {profile.role.toLowerCase()}
          </p>

          {profile.studentInfo && (
            <div className="mt-2 space-y-1">
              <p className="text-sm">
                <span className="font-medium">Student ID:</span>{" "}
                {profile.studentInfo.studentId}
              </p>
              <p className="text-sm">
                <span className="font-medium">Course:</span>{" "}
                {profile.studentInfo.courseProgram}
              </p>
              <p className="text-sm">
                <span className="font-medium">Year:</span>{" "}
                {profile.studentInfo.yearLevel}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
```

---

## 2. Book Recommendations System

### A. API Endpoint

#### Get Book Recommendations

```typescript
GET /api/mobile/users/[id]/recommendations
Authorization: Bearer <jwt_token>

Response:
{
  "success": true,
  "data": {
    "recommendations": [
      {
        "id": "book_123",
        "title": "Advanced Mathematics",
        "author": "John Smith",
        "category": "Mathematics",
        "publisher": "Academic Press",
        "courseProgram": "Calculus",
        "shelfLocation": "A-1-2",
        "ddcClassification": "510.2",
        "year": 2023,
        "availableCopies": 3,
        "totalCopies": 5,
        "isbn": "978-1234567890",
        "recommendationScore": 15,
        "recommendationType": "Highly Recommended",
        "recommendationReasons": [
          "Similar to your favorite category: Mathematics",
          "From your preferred publisher: Academic Press",
          "Currently available"
        ]
      }
    ],
    "preferences": {
      "topCategories": [
        {"category": "Mathematics", "count": 5},
        {"category": "Science", "count": 3}
      ],
      "topAuthors": [
        {"author": "John Smith", "count": 4}
      ],
      "topPublishers": [
        {"publisher": "Academic Press", "count": 3}
      ],
      "topCoursePrograms": [
        {"courseProgram": "Calculus", "count": 2}
      ],
      "topShelfLocations": [
        {"location": "A-1-2", "count": 4}
      ],
      "topDdcPrefixes": [
        {"ddc": "510", "count": 3}
      ],
      "readingStats": {
        "totalBooksBorrowed": 12,
        "averageBorrowDuration": 14,
        "seasonalPatterns": {
          "Spring": 3,
          "Summer": 5,
          "Fall": 2,
          "Winter": 2
        }
      }
    },
    "analysis": {
      "totalBooksAnalyzed": 150,
      "userHistoryCount": 12,
      "recommendationCount": 20,
      "lastUpdated": "2025-01-11T21:42:29.000Z"
    }
  }
}
```

### B. Frontend Components

#### Book Recommendations Component

```tsx
import React, { useState, useEffect } from "react";
import { BookOpen, Star, Clock, MapPin, Calendar } from "lucide-react";

interface BookRecommendation {
  id: string;
  title: string;
  author: string;
  category: string;
  publisher: string;
  courseProgram: string;
  shelfLocation: string;
  ddcClassification: string;
  year: number;
  availableCopies: number;
  totalCopies: number;
  isbn: string;
  recommendationScore: number;
  recommendationType: string;
  recommendationReasons: string[];
}

interface UserPreferences {
  topCategories: Array<{ category: string; count: number }>;
  topAuthors: Array<{ author: string; count: number }>;
  topPublishers: Array<{ publisher: string; count: number }>;
  topCoursePrograms: Array<{ courseProgram: string; count: number }>;
  topShelfLocations: Array<{ location: string; count: number }>;
  topDdcPrefixes: Array<{ ddc: string; count: number }>;
  readingStats: {
    totalBooksBorrowed: number;
    averageBorrowDuration: number;
    seasonalPatterns: {
      Spring: number;
      Summer: number;
      Fall: number;
      Winter: number;
    };
  };
}

interface RecommendationsData {
  recommendations: BookRecommendation[];
  preferences: UserPreferences;
  analysis: {
    totalBooksAnalyzed: number;
    userHistoryCount: number;
    recommendationCount: number;
    lastUpdated: string;
  };
}

export const BookRecommendations: React.FC<{ userId: string }> = ({
  userId,
}) => {
  const [data, setData] = useState<RecommendationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRecommendations();
  }, [userId]);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/mobile/users/${userId}/recommendations`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      const result = await response.json();

      if (result.success) {
        setData(result.data);
      } else {
        setError(result.message || "Failed to fetch recommendations");
      }
    } catch (error) {
      console.error("Recommendations fetch error:", error);
      setError("Failed to load recommendations");
    } finally {
      setLoading(false);
    }
  };

  const getRecommendationTypeColor = (type: string) => {
    switch (type) {
      case "Highly Recommended":
        return "bg-green-100 text-green-800 border-green-200";
      case "Strong Match":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Good Match":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handleBorrowBook = async (bookId: string) => {
    try {
      // Implement borrow book functionality
      console.log("Borrowing book:", bookId);
      // Add your borrow book API call here
    } catch (error) {
      console.error("Borrow error:", error);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="animate-pulse bg-gray-200 h-32 rounded-lg"
          ></div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-500 mb-4">{error}</p>
        <button
          onClick={fetchRecommendations}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!data || data.recommendations.length === 0) {
    return (
      <div className="text-center py-8">
        <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No Recommendations Yet
        </h3>
        <p className="text-gray-500">
          Start borrowing books to get personalized recommendations!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Recommended Books</h2>
        <div className="text-sm text-gray-500">
          Last updated:{" "}
          {new Date(data.analysis.lastUpdated).toLocaleDateString()}
        </div>
      </div>

      {/* Reading Stats */}
      <div className="bg-blue-50 rounded-lg p-4">
        <h3 className="font-medium text-blue-900 mb-2">Your Reading Profile</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-blue-700 font-medium">Books Borrowed:</span>
            <span className="ml-2 text-blue-600">
              {data.preferences.readingStats.totalBooksBorrowed}
            </span>
          </div>
          <div>
            <span className="text-blue-700 font-medium">Avg. Duration:</span>
            <span className="ml-2 text-blue-600">
              {data.preferences.readingStats.averageBorrowDuration} days
            </span>
          </div>
          <div>
            <span className="text-blue-700 font-medium">Books Analyzed:</span>
            <span className="ml-2 text-blue-600">
              {data.analysis.totalBooksAnalyzed}
            </span>
          </div>
          <div>
            <span className="text-blue-700 font-medium">Recommendations:</span>
            <span className="ml-2 text-blue-600">
              {data.analysis.recommendationCount}
            </span>
          </div>
        </div>
      </div>

      {/* Recommendations List */}
      <div className="space-y-4">
        {data.recommendations.map((book) => (
          <div
            key={book.id}
            className="bg-white rounded-lg shadow-md border border-gray-200 p-6"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {book.title}
                </h3>
                <p className="text-gray-600 mb-1">by {book.author}</p>
                <p className="text-sm text-gray-500">
                  {book.publisher} • {book.year}
                </p>
              </div>

              <div className="flex flex-col items-end space-y-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${getRecommendationTypeColor(
                    book.recommendationType
                  )}`}
                >
                  {book.recommendationType}
                </span>
                <div className="flex items-center text-sm text-gray-500">
                  <Star className="h-4 w-4 text-yellow-400 mr-1" />
                  {book.recommendationScore} points
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
              <div className="flex items-center">
                <BookOpen className="h-4 w-4 text-gray-400 mr-2" />
                <span className="text-gray-600">{book.category}</span>
              </div>
              <div className="flex items-center">
                <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                <span className="text-gray-600">{book.shelfLocation}</span>
              </div>
              <div className="flex items-center">
                <Clock className="h-4 w-4 text-gray-400 mr-2" />
                <span className="text-gray-600">
                  {book.availableCopies}/{book.totalCopies} available
                </span>
              </div>
              <div className="flex items-center">
                <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                <span className="text-gray-600">{book.ddcClassification}</span>
              </div>
            </div>

            {/* Recommendation Reasons */}
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 mb-2">
                Why we recommend this:
              </h4>
              <ul className="space-y-1">
                {book.recommendationReasons.map((reason, index) => (
                  <li
                    key={index}
                    className="text-sm text-gray-600 flex items-start"
                  >
                    <span className="text-green-500 mr-2">•</span>
                    {reason}
                  </li>
                ))}
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-500">ISBN: {book.isbn}</div>
              <button
                onClick={() => handleBorrowBook(book.id)}
                disabled={book.availableCopies === 0}
                className={`px-4 py-2 rounded-lg font-medium ${
                  book.availableCopies > 0
                    ? "bg-blue-500 text-white hover:bg-blue-600"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                {book.availableCopies > 0 ? "Borrow Book" : "Not Available"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* User Preferences Summary */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="font-medium text-gray-900 mb-4">
          Your Reading Preferences
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Top Categories */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Favorite Categories
            </h4>
            <div className="space-y-1">
              {data.preferences.topCategories.slice(0, 3).map((item, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span className="text-gray-600">{item.category}</span>
                  <span className="text-gray-500">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Authors */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Favorite Authors
            </h4>
            <div className="space-y-1">
              {data.preferences.topAuthors.slice(0, 3).map((item, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span className="text-gray-600">{item.author}</span>
                  <span className="text-gray-500">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Course Programs */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Course Programs
            </h4>
            <div className="space-y-1">
              {data.preferences.topCoursePrograms
                .slice(0, 3)
                .map((item, index) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span className="text-gray-600">{item.courseProgram}</span>
                    <span className="text-gray-500">{item.count}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
```

---

## 3. Email Notifications

### A. Email Service Integration

```typescript
// lib/email-service.ts
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransporter({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendAccountVerificationEmail = async (
  email: string,
  fullName: string
) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Account Verification - Library System",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Account Verification Required</h2>
        <p>Hello ${fullName},</p>
        <p>Your account has been created successfully. Please verify your account to access all features.</p>
        <p>Your profile photo is pending approval and you will be notified once it's reviewed.</p>
        <p>Thank you for using our library system!</p>
      </div>
    `,
  };

  return await transporter.sendMail(mailOptions);
};

export const sendPhotoApprovalEmail = async (
  email: string,
  fullName: string,
  approved: boolean
) => {
  const subject = approved
    ? "Profile Photo Approved"
    : "Profile Photo Rejected";
  const message = approved
    ? "Your profile photo has been approved and is now visible on your profile."
    : "Your profile photo has been rejected. Please upload a new 2x2 photo that meets our requirements.";

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: subject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: ${approved ? "#059669" : "#dc2626"};">
          ${subject}
        </h2>
        <p>Hello ${fullName},</p>
        <p>${message}</p>
        <p>Thank you for using our library system!</p>
      </div>
    `,
  };

  return await transporter.sendMail(mailOptions);
};
```

---

## 4. Complete Integration Example

### Main App Component

```tsx
import React, { useState, useEffect } from "react";
import { ProfileImageUpload } from "./components/ProfileImageUpload";
import { ProfileDisplay } from "./components/ProfileDisplay";
import { BookRecommendations } from "./components/BookRecommendations";

export const LibraryApp: React.FC = () => {
  const [userId, setUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"profile" | "recommendations">(
    "profile"
  );

  useEffect(() => {
    // Get user ID from authentication context or localStorage
    const storedUserId = localStorage.getItem("userId");
    if (storedUserId) {
      setUserId(storedUserId);
    }
  }, []);

  if (!userId) {
    return <div>Please log in to access your profile and recommendations.</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab("profile")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "profile"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Profile
            </button>
            <button
              onClick={() => setActiveTab("recommendations")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "recommendations"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Recommendations
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === "profile" && (
          <div className="space-y-8">
            <ProfileDisplay userId={userId} />
            <ProfileImageUpload
              userId={userId}
              onImageUpdate={(imageUrl) => {
                // Handle image update
                console.log("Image updated:", imageUrl);
              }}
            />
          </div>
        )}

        {activeTab === "recommendations" && (
          <BookRecommendations userId={userId} />
        )}
      </div>
    </div>
  );
};
```

---

## 5. Environment Variables

Create a `.env.local` file:

```env
# Cloudinary Configuration
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
NEXT_PUBLIC_CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email Configuration
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_app_password

# Database
DATABASE_URL=your_database_url
```

---

## 6. Dependencies

Add these to your `package.json`:

```json
{
  "dependencies": {
    "cloudinary": "^1.41.0",
    "nodemailer": "^6.9.7",
    "react-hot-toast": "^2.4.1",
    "lucide-react": "^0.294.0"
  }
}
```

---

## 7. Error Handling

### Common Error Scenarios

1. **Profile Image Upload Errors**:

   - File size too large (>5MB)
   - Invalid file type
   - Network errors
   - Cloudinary upload failures

2. **Recommendations API Errors**:

   - User not found (404)
   - No borrowing history
   - Database connection issues
   - Authentication failures

3. **Email Notification Errors**:
   - Invalid email address
   - SMTP configuration issues
   - Rate limiting

### Error Response Format

```typescript
{
  "success": false,
  "message": "Error description",
  "error": "ERROR_CODE",
  "details": {
    "field": "specific error details"
  }
}
```

---

## 8. Testing Checklist

### Profile Image System

- [ ] Upload 2x2 image successfully
- [ ] Display profile image in sidebar
- [ ] Handle file validation errors
- [ ] Update profile with new image URL
- [ ] Send email notification on upload

### Recommendations System

- [ ] Fetch recommendations for user with history
- [ ] Handle user with no borrowing history
- [ ] Display recommendation reasons
- [ ] Show user preferences summary
- [ ] Handle API errors gracefully

### Email Notifications

- [ ] Send verification email on account creation
- [ ] Send approval/rejection email for photos
- [ ] Handle email sending errors
- [ ] Test with different email providers

---

---

## 9. Requests Hub (Unified Requests + Reservations)

We added a wrapper component that combines `BookRequests` and `BookReservations` into a single module with two tabs, mirroring the Books | Copies UI. No API changes.

Usage:

```tsx
import RequestsHub from "@/components/modules/requests-hub";

export default function Page() {
  return <RequestsHub />;
}
```

Notes:
- Books tab shows `BookRequests` as-is.
- Copies tab shows `BookReservations` (includes approvals, queuing, renewals).
- All existing endpoints remain intact.

Routing option:
- If your dashboard uses a `module` query, render `RequestsHub` for `?module=requests-hub`.

This guide provides complete frontend integration for the profile image system, book recommendations, and the unified Requests Hub. All components are ready to use and include proper error handling, loading states, and user feedback.
