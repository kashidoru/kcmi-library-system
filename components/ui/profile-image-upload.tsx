import React, { useState, useRef } from "react";
import { cloudinaryService } from "@/lib/cloudinary";

interface ProfileImageUploadProps {
  userId: string;
  currentImage?: string;
  onImageUpdate: (imageUrl: string) => void;
  type?: "studentPhoto" | "idPhoto";
  disabled?: boolean;
  size?: number;
}

export const ProfileImageUpload: React.FC<ProfileImageUploadProps> = ({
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pickImage = () => {
    if (disabled) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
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

  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);
      formData.append("userId", userId);

      console.log("📤 Uploading image...", { type, userId });

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Upload failed");
      }

      console.log("✅ Upload successful:", data.data.url);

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

  const getOptimizedImageUrl = (url: string) => {
    if (!url) return "";

    // Use Cloudinary service to get optimized URL
    try {
      return cloudinaryService.buildProfilePhotoUrl(url, size);
    } catch (error) {
      console.warn("Failed to optimize image URL:", error);
      return url; // Fallback to original URL
    }
  };

  const getPlaceholderText = () => {
    switch (type) {
      case "studentPhoto":
        return "Tap to add\nstudent photo";
      case "idPhoto":
        return "Tap to add\nID photo";
      default:
        return "Tap to add\nphoto";
    }
  };

  const getInstructionText = () => {
    switch (type) {
      case "studentPhoto":
        return "2x2 inches (1:1 ratio)\nClear headshot recommended";
      case "idPhoto":
        return "2x2 inches (1:1 ratio)\nClear document image";
      default:
        return "2x2 inches (1:1 ratio)";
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
              {getPlaceholderText()}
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
        {getInstructionText()}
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
