## Mobile QR Code API Contract (for LibraryApplication)

Reference base URL: `https://kcmi-library-system.vercel.app`

### Frontend quick start (exact contract)

- Required headers on protected routes:

  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`

- GET `/api/mobile/users/{userId}/profile` response:

```json
{
  "success": true,
  "data": {
    "display": { "fullName": "John Doe", "role": "STUDENT" },
    "qrCodeImage": "data:image/png;base64,iVBORw0...",
    "qrCodeData": {
      "type": "LIBRARY_USER",
      "userType": "STUDENT",
      "userId": "usr_123",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "timestamp": 1705312800000
    }
  }
}
```

- GET `/api/mobile/books/{bookId}` response (trimmed):

```json
{
  "success": true,
  "data": {
    "id": "book_1",
    "title": "The Great Gatsby",
    "copies": [
      {
        "id": "copy_101",
        "copyNumber": "GAT-001",
        "status": "AVAILABLE",
        "location": "A-1-01",
        "condition": "GOOD",
        "qrCodeData": {
          "type": "LIBRARY_BOOK",
          "bookId": "book_1",
          "copyId": "copy_101",
          "title": "The Great Gatsby",
          "copyNumber": "GAT-001",
          "status": "AVAILABLE",
          "location": "A-1-01",
          "condition": "GOOD",
          "timestamp": 1705312800000
        },
        "qrCodeImage": "data:image/png;base64,iVBORw0..."
      }
    ]
  }
}
```

Notes for rendering:

- Prefer `qrCodeImage` for direct display. If it is missing or empty, render a QR locally from `qrCodeData`.
- Always treat responses as JSON with the envelope `{ success, data?, message? }`.

React Native rendering example (image first, fallback to data):

```tsx
import QRCode from "react-native-qrcode-svg";

function UserQR({ profile }) {
  const { qrCodeImage, qrCodeData } = profile;
  if (qrCodeImage) {
    return (
      <Image
        source={{ uri: qrCodeImage }}
        style={{ width: 200, height: 200 }}
      />
    );
  }
  if (qrCodeData) {
    return <QRCode value={JSON.stringify(qrCodeData)} size={200} />;
  }
  return null;
}
```

Curl examples:

```bash
curl -s -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     "https://kcmi-library-system.vercel.app/api/mobile/users/<userId>/profile"

curl -s -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     "https://kcmi-library-system.vercel.app/api/mobile/books/<bookId>"
```

Troubleshooting:

- If it “loads” forever, check that the request includes `Authorization: Bearer <token>` and that your dev origin matches allowed CORS origins (Expo dev and production). All responses, including errors, return JSON with CORS headers.

Authentication

- Send `Authorization: Bearer <token>` for all protected routes
- Content-Type: `application/json`

CORS

- Preflight supported. Allowed origins include Expo dev and production. If you see CORS errors, confirm your origin is allowed.

Endpoints

1. GET `/api/mobile/users/:userId/profile`

- Returns user QR payload and an optional base64 QR image.
- Response shape:

```json
{
  "success": true,
  "data": {
    "qrCodeImage": "data:image/png;base64,...",
    "qrCodeData": {
      "type": "LIBRARY_USER",
      "userType": "STUDENT|TEACHER|LIBRARIAN",
      "userId": "usr_...",
      "firstName": "...",
      "lastName": "...",
      "email": "...",
      "timestamp": 0
    },
    "display": { "fullName": "", "role": "" }
  }
}
```

2. GET `/api/mobile/books/:bookId`

- Returns book details with copies. Each copy includes QR payload and may include base64 QR image.
- Response shape (trimmed):

```json
{
  "success": true,
  "data": {
    "id": "book_...",
    "title": "...",
    "copies": [
      {
        "id": "copy_...",
        "copyNumber": "...",
        "status": "AVAILABLE|BORROWED|RESERVED|DAMAGED",
        "location": "...",
        "condition": "GOOD|FAIR|POOR",
        "qrCodeData": {
          "type": "LIBRARY_BOOK",
          "bookId": "book_...",
          "copyId": "copy_...",
          "title": "...",
          "copyNumber": "...",
          "status": "...",
          "location": "...",
          "condition": "...",
          "timestamp": 0
        },
        "qrCodeImage": "data:image/png;base64,..."
      }
    ]
  }
}
```

Error Envelope

```json
{ "success": false, "message": "Reason here" }
```

Notes

- Prefer `qrCodeImage` for direct display. If missing, render from `qrCodeData` on the device.
- Image assets (covers, avatars) should use Cloudinary URLs provided elsewhere in the API.
- IDs (`userId`, `bookId`, `copyId`) are stable across endpoints.

3. POST `/api/upload` (multipart/form-data)

- Fields: `file` (image), `type` (`studentPhoto` | `idPhoto`), `userId` (optional)
- Returns envelope: `{ success: true, data: { url, publicId } }`
- Do NOT set `Content-Type` manually in the client; let the browser set the boundary.

Updated: 2025-08-27

# 📱 Mobile QR Code Integration Guide

## 🎯 **QR Code Implementation for Mobile App**

This guide provides complete instructions for integrating QR code functionality in the mobile app, including user profile QR codes and scanning capabilities.

---

## 🔧 **Backend QR Code Implementation**

### **1. User Profile API with QR Code**

**Endpoint:** `GET /api/mobile/users/{userId}/profile`

**Response includes QR code data:**

```json
{
  "success": true,
  "data": {
    "id": "USER_ID",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "role": "STUDENT",
    "status": "ACTIVE",

    // QR Code information
    "qrCode": {
      "data": "{\"type\":\"LIBRARY_USER\",\"userType\":\"STUDENT\",\"userId\":\"USER_ID\",\"firstName\":\"John\",\"lastName\":\"Doe\",\"email\":\"john@example.com\",\"academicLevelType\":\"COLLEGE\",\"gradeLevel\":\"1ST_YEAR\",\"course\":\"Computer Science\",\"timestamp\":1705312800000}",
      "image": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
      "type": "LIBRARY_USER",
      "userType": "STUDENT"
    },

    // Role-specific data
    "studentInfo": {
      "academicLevelType": "COLLEGE",
      "gradeLevel": "1ST_YEAR",
      "course": "Computer Science",
      "studentId": "STU001"
    }
  }
}
```

### **2. QR Code Data Structure**

The QR code contains JSON data with the following structure:

```json
{
  "type": "LIBRARY_USER",
  "userType": "STUDENT|TEACHER|LIBRARIAN",
  "userId": "USER_ID",
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",

  // Student-specific fields
  "academicLevelType": "COLLEGE", // STUDENT only
  "gradeLevel": "1ST_YEAR", // STUDENT only
  "course": "Computer Science", // STUDENT only
  "studentId": "STU001", // STUDENT only

  // Teacher-specific fields
  "department": "IT", // TEACHER only
  "employeeId": "EMP001", // TEACHER only

  // Librarian-specific fields
  "librarianRole": "ADMIN", // LIBRARIAN only

  "timestamp": 1705312800000
}
```

---

## 📱 **Mobile App Implementation**

### **1. User Profile Screen**

#### **Display QR Code**

```javascript
// In your user profile component
const [userProfile, setUserProfile] = useState(null);

useEffect(() => {
  const fetchUserProfile = async () => {
    try {
      const response = await fetch(`/api/mobile/users/${userId}/profile`);
      const data = await response.json();
      if (data.success) {
        setUserProfile(data.data);
      }
    } catch (error) {
      console.error("Error fetching user profile:", error);
    }
  };

  fetchUserProfile();
}, [userId]);

// Render QR code
const renderQRCode = () => {
  if (!userProfile?.qrCode?.image) return null;

  return (
    <View style={styles.qrContainer}>
      <Text style={styles.qrTitle}>Your Library QR Code</Text>
      <Image
        source={{ uri: userProfile.qrCode.image }}
        style={styles.qrImage}
        resizeMode="contain"
      />
      <Text style={styles.qrInfo}>
        {userProfile.firstName} {userProfile.lastName}
      </Text>
      <Text style={styles.qrRole}>{userProfile.role}</Text>
    </View>
  );
};
```

#### **QR Code Styling**

```javascript
const styles = StyleSheet.create({
  qrContainer: {
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
    borderRadius: 10,
    margin: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  qrTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  qrImage: {
    width: 200,
    height: 200,
    marginBottom: 10,
  },
  qrInfo: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 5,
  },
  qrRole: {
    fontSize: 14,
    color: "#666",
    textTransform: "uppercase",
  },
});
```

### **2. QR Code Scanning**

#### **Install Dependencies**

```bash
npm install react-native-camera react-native-qrcode-scanner
# or
expo install expo-camera expo-barcode-scanner
```

#### **Scanner Component**

```javascript
import { BarCodeScanner } from "expo-barcode-scanner";
import { useState, useEffect } from "react";

const QRScanner = ({ onScan, onClose }) => {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setHasPermission(status === "granted");
    })();
  }, []);

  const handleBarCodeScanned = ({ type, data }) => {
    setScanned(true);
    try {
      const qrData = JSON.parse(data);
      if (qrData.type === "LIBRARY_USER") {
        onScan(qrData);
      } else {
        Alert.alert(
          "Invalid QR Code",
          "This QR code is not a valid library user code."
        );
      }
    } catch (error) {
      Alert.alert("Error", "Invalid QR code format.");
    }
  };

  if (hasPermission === null) {
    return <Text>Requesting camera permission...</Text>;
  }
  if (hasPermission === false) {
    return <Text>No access to camera</Text>;
  }

  return (
    <View style={styles.container}>
      <BarCodeScanner
        onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.overlay}>
        <View style={styles.scanFrame} />
        <Text style={styles.scanText}>Scan Library User QR Code</Text>
        {scanned && (
          <TouchableOpacity
            style={styles.scanAgainButton}
            onPress={() => setScanned(false)}
          >
            <Text style={styles.scanAgainText}>Tap to Scan Again</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeText}>Close</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
```

#### **QR Data Processing**

```javascript
const processQRData = (qrData) => {
  // Validate QR data structure
  if (!qrData.type || qrData.type !== "LIBRARY_USER") {
    throw new Error("Invalid QR code type");
  }

  if (
    !qrData.userId ||
    !qrData.firstName ||
    !qrData.lastName ||
    !qrData.email
  ) {
    throw new Error("Missing required user information");
  }

  // Extract user information
  const userInfo = {
    userId: qrData.userId,
    firstName: qrData.firstName,
    lastName: qrData.lastName,
    email: qrData.email,
    userType: qrData.userType,
    role: qrData.userType,
    timestamp: qrData.timestamp,
  };

  // Add role-specific information
  if (qrData.userType === "STUDENT") {
    userInfo.studentInfo = {
      academicLevelType: qrData.academicLevelType,
      gradeLevel: qrData.gradeLevel,
      course: qrData.course,
      studentId: qrData.studentId,
    };
  } else if (qrData.userType === "TEACHER") {
    userInfo.teacherInfo = {
      department: qrData.department,
      employeeId: qrData.employeeId,
    };
  } else if (qrData.userType === "LIBRARIAN") {
    userInfo.librarianInfo = {
      department: qrData.department,
      employeeId: qrData.employeeId,
      librarianRole: qrData.librarianRole,
    };
  }

  return userInfo;
};
```

### **3. User Information Display**

#### **Scanned User Profile**

```javascript
const ScannedUserProfile = ({ userInfo, onClose }) => {
  const renderRoleInfo = () => {
    if (userInfo.userType === "STUDENT" && userInfo.studentInfo) {
      return (
        <View style={styles.roleInfo}>
          <Text style={styles.roleLabel}>Student Information:</Text>
          <Text style={styles.roleText}>
            Level: {userInfo.studentInfo.academicLevelType}
          </Text>
          <Text style={styles.roleText}>
            Grade: {userInfo.studentInfo.gradeLevel}
          </Text>
          <Text style={styles.roleText}>
            Course: {userInfo.studentInfo.course}
          </Text>
          <Text style={styles.roleText}>
            Student ID: {userInfo.studentInfo.studentId}
          </Text>
        </View>
      );
    } else if (userInfo.userType === "TEACHER" && userInfo.teacherInfo) {
      return (
        <View style={styles.roleInfo}>
          <Text style={styles.roleLabel}>Teacher Information:</Text>
          <Text style={styles.roleText}>
            Department: {userInfo.teacherInfo.department}
          </Text>
          <Text style={styles.roleText}>
            Employee ID: {userInfo.teacherInfo.employeeId}
          </Text>
        </View>
      );
    } else if (userInfo.userType === "LIBRARIAN" && userInfo.librarianInfo) {
      return (
        <View style={styles.roleInfo}>
          <Text style={styles.roleLabel}>Librarian Information:</Text>
          <Text style={styles.roleText}>
            Department: {userInfo.librarianInfo.department}
          </Text>
          <Text style={styles.roleText}>
            Employee ID: {userInfo.librarianInfo.employeeId}
          </Text>
          <Text style={styles.roleText}>
            Role: {userInfo.librarianInfo.librarianRole}
          </Text>
        </View>
      );
    }
    return null;
  };

  return (
    <View style={styles.profileContainer}>
      <View style={styles.profileHeader}>
        <Text style={styles.profileName}>
          {userInfo.firstName} {userInfo.lastName}
        </Text>
        <Text style={styles.profileEmail}>{userInfo.email}</Text>
        <Text style={styles.profileRole}>{userInfo.userType}</Text>
      </View>

      {renderRoleInfo()}

      <View style={styles.profileActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => {
            // Navigate to user's books or perform other actions
            console.log("View user books:", userInfo.userId);
          }}
        >
          <Text style={styles.actionButtonText}>View Books</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.closeButton]}
          onPress={onClose}
        >
          <Text style={styles.closeButtonText}>Close</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
```

---

## 🎨 **UI/UX Guidelines**

### **1. QR Code Display**

- **Size**: 200x200 pixels minimum for good readability
- **Background**: White background with dark QR code
- **Border**: Subtle border or shadow for visual separation
- **Information**: Display user name and role below QR code

### **2. Scanner Interface**

- **Overlay**: Semi-transparent overlay with clear scan area
- **Instructions**: Clear text instructions for users
- **Feedback**: Visual and audio feedback on successful scan
- **Error Handling**: Clear error messages for invalid QR codes

### **3. User Profile Display**

- **Layout**: Clean, card-based layout
- **Information Hierarchy**: Name, role, and specific details
- **Actions**: Clear action buttons for next steps
- **Navigation**: Easy way to go back or close

---

## 🔒 **Security Considerations**

### **1. QR Code Data**

- QR codes contain sensitive user information
- Consider encryption for additional security
- Implement QR code expiration (timestamp validation)
- Validate QR code authenticity

### **2. Camera Permissions**

- Request camera permissions only when needed
- Handle permission denial gracefully
- Provide clear explanation of why camera access is needed

### **3. Data Validation**

- Always validate QR code data structure
- Check for required fields
- Validate timestamp to prevent replay attacks
- Sanitize user input before processing

---

## 🧪 **Testing Checklist**

### **QR Code Generation**

- [ ] QR codes generate correctly for all user types
- [ ] QR code data contains all required fields
- [ ] QR code images are properly sized and readable
- [ ] QR codes work with different scanning apps

### **QR Code Scanning**

- [ ] Scanner detects QR codes correctly
- [ ] Invalid QR codes show appropriate error messages
- [ ] Camera permissions are handled properly
- [ ] Scanned data is parsed correctly

### **User Profile Display**

- [ ] Scanned user information displays correctly
- [ ] Role-specific information shows appropriately
- [ ] Navigation and actions work as expected
- [ ] Error states are handled gracefully

---

## 🚀 **Implementation Steps**

### **Phase 1: Basic QR Display**

1. Implement user profile API integration
2. Display QR code in user profile screen
3. Add basic styling and layout

### **Phase 2: QR Scanning**

1. Add camera permissions
2. Implement QR code scanner
3. Add QR data parsing and validation
4. Display scanned user information

### **Phase 3: Advanced Features**

1. Add QR code sharing functionality
2. Implement QR code history
3. Add offline QR code support
4. Implement QR code security features

---

## 📱 **Example Usage**

### **Complete User Profile Screen**

```javascript
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import QRScanner from "./components/QRScanner";
import ScannedUserProfile from "./components/ScannedUserProfile";

const UserProfileScreen = ({ userId }) => {
  const [userProfile, setUserProfile] = useState(null);
  const [showScanner, setShowScanner] = useState(false);
  const [scannedUser, setScannedUser] = useState(null);

  useEffect(() => {
    fetchUserProfile();
  }, [userId]);

  const fetchUserProfile = async () => {
    try {
      const response = await fetch(`/api/mobile/users/${userId}/profile`);
      const data = await response.json();
      if (data.success) {
        setUserProfile(data.data);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load user profile");
    }
  };

  const handleQRScan = (qrData) => {
    try {
      const userInfo = processQRData(qrData);
      setScannedUser(userInfo);
      setShowScanner(false);
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  return (
    <View style={styles.container}>
      {/* User's own QR code */}
      {userProfile?.qrCode && (
        <View style={styles.qrSection}>
          <Text style={styles.sectionTitle}>Your QR Code</Text>
          <Image
            source={{ uri: userProfile.qrCode.image }}
            style={styles.qrImage}
          />
          <Text style={styles.userName}>
            {userProfile.firstName} {userProfile.lastName}
          </Text>
          <Text style={styles.userRole}>{userProfile.role}</Text>
        </View>
      )}

      {/* Scan QR Code Button */}
      <TouchableOpacity
        style={styles.scanButton}
        onPress={() => setShowScanner(true)}
      >
        <Text style={styles.scanButtonText}>Scan User QR Code</Text>
      </TouchableOpacity>

      {/* QR Scanner Modal */}
      {showScanner && (
        <QRScanner
          onScan={handleQRScan}
          onClose={() => setShowScanner(false)}
        />
      )}

      {/* Scanned User Profile Modal */}
      {scannedUser && (
        <ScannedUserProfile
          userInfo={scannedUser}
          onClose={() => setScannedUser(null)}
        />
      )}
    </View>
  );
};

export default UserProfileScreen;
```

---

**QR Code integration is ready for implementation!** 🎉

_Last Updated: January 2024_  
_Status: Production Ready_
