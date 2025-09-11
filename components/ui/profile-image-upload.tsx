import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  Image, 
  TouchableOpacity, 
  Alert, 
  StyleSheet, 
  ActivityIndicator,
  Modal,
  Dimensions
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { cloudinaryService } from '@/lib/cloudinary';

interface ProfileImageUploadProps {
  userId: string;
  currentImage?: string;
  onImageUpdate: (imageUrl: string) => void;
  type?: 'studentPhoto' | 'idPhoto';
  disabled?: boolean;
  size?: number;
}

const { width: screenWidth } = Dimensions.get('window');

export const ProfileImageUpload: React.FC<ProfileImageUploadProps> = ({
  userId,
  currentImage,
  onImageUpdate,
  type = 'studentPhoto',
  disabled = false,
  size = 200
}) => {
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(currentImage || '');
  const [showImageModal, setShowImageModal] = useState(false);

  const pickImage = async () => {
    if (disabled) return;

    try {
      // Request permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please grant camera roll permissions to upload images.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Show action sheet
      Alert.alert(
        'Select Image',
        'Choose how you want to add your photo',
        [
          {
            text: 'Camera',
            onPress: () => openCamera(),
          },
          {
            text: 'Photo Library',
            onPress: () => openImageLibrary(),
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to open image picker');
    }
  };

  const openCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera permissions.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1], // 1:1 aspect ratio for 2x2
        quality: 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const openImageLibrary = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1], // 1:1 aspect ratio for 2x2
        quality: 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Image library error:', error);
      Alert.alert('Error', 'Failed to select image');
    }
  };

  const uploadImage = async (asset: ImagePicker.ImagePickerAsset) => {
    setUploading(true);
    try {
      // Validate file size (max 5MB)
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Please select an image smaller than 5MB');
        return;
      }

      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: `profile_${Date.now()}.jpg`,
      } as any);
      formData.append('type', type);
      formData.append('userId', userId);

      console.log('📤 Uploading image...', { type, userId });

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Upload failed');
      }

      console.log('✅ Upload successful:', data.data.url);

      // Update user profile with new image URL
      const updateResponse = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          [type]: data.data.url,
        }),
      });

      if (updateResponse.ok) {
        setImageUrl(data.data.url);
        onImageUpdate(data.data.url);
        Alert.alert(
          'Success',
          'Profile image updated successfully!',
          [{ text: 'OK' }]
        );
      } else {
        throw new Error('Failed to update profile');
      }
    } catch (error) {
      console.error('Upload error:', error);
      Alert.alert('Upload Failed', error.message || 'Please try again');
    } finally {
      setUploading(false);
    }
  };

  const getOptimizedImageUrl = (url: string) => {
    if (!url) return '';
    
    // Use Cloudinary service to get optimized URL
    try {
      return cloudinaryService.buildProfilePhotoUrl(url, size);
    } catch (error) {
      console.warn('Failed to optimize image URL:', error);
      return url; // Fallback to original URL
    }
  };

  const getPlaceholderText = () => {
    switch (type) {
      case 'studentPhoto':
        return 'Tap to add\nstudent photo';
      case 'idPhoto':
        return 'Tap to add\nID photo';
      default:
        return 'Tap to add\nphoto';
    }
  };

  const getInstructionText = () => {
    switch (type) {
      case 'studentPhoto':
        return '2x2 inches (1:1 ratio)\nClear headshot recommended';
      case 'idPhoto':
        return '2x2 inches (1:1 ratio)\nClear document image';
      default:
        return '2x2 inches (1:1 ratio)';
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.imageContainer,
          { width: size, height: size, borderRadius: size / 2 },
          disabled && styles.disabled
        ]}
        onPress={pickImage}
        disabled={disabled || uploading}
      >
        {imageUrl ? (
          <Image 
            source={{ uri: getOptimizedImageUrl(imageUrl) }} 
            style={[
              styles.profileImage,
              { width: size, height: size, borderRadius: size / 2 }
            ]}
            onPress={() => setShowImageModal(true)}
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={[styles.placeholderText, { fontSize: size * 0.08 }]}>
              {getPlaceholderText()}
            </Text>
          </View>
        )}
        
        {uploading && (
          <View style={styles.uploadingOverlay}>
            <ActivityIndicator size="large" color="#007bff" />
            <Text style={styles.uploadingText}>Uploading...</Text>
          </View>
        )}
        
        {!uploading && !disabled && (
          <View style={styles.editIcon}>
            <Text style={styles.editIconText}>📷</Text>
          </View>
        )}
      </TouchableOpacity>
      
      <Text style={[styles.instructionText, { fontSize: size * 0.06 }]}>
        {getInstructionText()}
      </Text>

      {/* Image Preview Modal */}
      <Modal
        visible={showImageModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowImageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalCloseArea}
            onPress={() => setShowImageModal(false)}
          >
            <View style={styles.modalContent}>
              <Image
                source={{ uri: getOptimizedImageUrl(imageUrl) }}
                style={styles.modalImage}
                resizeMode="contain"
              />
              <Text style={styles.modalCloseText}>Tap to close</Text>
            </View>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 20,
  },
  imageContainer: {
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#dee2e6',
    position: 'relative',
  },
  profileImage: {
    backgroundColor: '#f8f9fa',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  placeholderText: {
    color: '#6c757d',
    textAlign: 'center',
    fontWeight: '500',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingText: {
    color: 'white',
    marginTop: 10,
    fontSize: 16,
    fontWeight: '500',
  },
  editIcon: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: '#007bff',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  editIconText: {
    fontSize: 14,
  },
  instructionText: {
    marginTop: 10,
    color: '#6c757d',
    textAlign: 'center',
    fontWeight: '400',
  },
  disabled: {
    opacity: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseArea: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    alignItems: 'center',
  },
  modalImage: {
    width: screenWidth * 0.9,
    height: screenWidth * 0.9,
    maxWidth: 500,
    maxHeight: 500,
  },
  modalCloseText: {
    color: 'white',
    marginTop: 20,
    fontSize: 16,
    fontWeight: '500',
  },
});

export default ProfileImageUpload;
