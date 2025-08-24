# App Distribution Guide for LibraryNext Mobile App

## Overview

This guide explains how to distribute your React Native Expo app to students using Expo Development Builds, which is the recommended approach for cost-effective distribution without app store publishing.

## Primary Distribution Method: Expo Development Builds

### **Why Choose Development Builds?**

- ✅ **Free** - No app store fees
- ✅ **Quick setup** - 1-2 days vs 2-4 weeks for app stores
- ✅ **Full control** - Direct distribution to your students
- ✅ **Easy updates** - Simple rebuild and redistribute process
- ✅ **Works on both platforms** - Android and iOS support

### **Step-by-Step Setup**

#### 1. **Install EAS CLI**

```bash
npm install -g @expo/eas-cli
```

#### 2. **Login to Expo**

```bash
eas login
```

#### 3. **Configure EAS Build**

```bash
eas build:configure
```

#### 4. **Build for Android**

```bash
eas build --platform android --profile development
```

**Result**: Creates a `.apk` file that can be:

- ✅ Shared via email
- ✅ Uploaded to Google Drive/Dropbox
- ✅ Hosted on your website
- ✅ Distributed via QR codes
- ✅ Direct installation on Android devices

#### 5. **Build for iOS**

```bash
eas build --platform ios --profile development
```

**Result**: Creates a `.ipa` file that can be:

- ✅ Distributed via TestFlight (free, up to 100 users)
- ✅ Used with enterprise certificates
- ✅ Shared with specific devices
- ✅ Direct installation on iOS devices

## Alternative Distribution Methods

### **Option B: Expo Go with Custom URL Scheme**

If you want to keep using Expo Go temporarily, create a custom URL scheme:

```javascript
// In your app.json
{
  "expo": {
    "scheme": "librarynext",
    "name": "LibraryNext",
    "slug": "librarynext"
  }
}
```

Then users can open your app with: `exp://your-expo-url` or `librarynext://`

**Note**: This is a temporary solution. We recommend moving to development builds for better performance and features.

### **Option C: Progressive Web App (PWA)**

Convert your app to a PWA for web distribution:

```bash
# Install PWA dependencies
npm install @expo/webpack-config

# Build for web
expo build:web
```

Users can "install" it from their browser and it works like a native app.

**Note**: PWA has limited access to device features compared to native apps.

## Implementation Steps

### **Step 1: Build Your App**

First, build your development versions:

```bash
# Build Android APK
eas build --platform android --profile development

# Build iOS IPA
eas build --platform ios --profile development
```

### **Step 2: Download and Host Files**

1. Download the built files from Expo
2. Upload to your preferred hosting service (Google Drive, Dropbox, your server)
3. Get direct download links for each file

### **Step 3: Update Landing Page Buttons**

Update the download buttons in the landing page (`src/app/page.tsx`):

```typescript
// Replace the placeholder buttons with actual links
<Button
  size="lg"
  className="bg-green-600 hover:bg-green-700 text-white"
  onClick={() => window.open('YOUR_ANDROID_APK_URL', '_blank')}
>
  <Download className="h-5 w-5 mr-2" />
  Download for Android
</Button>

<Button
  size="lg"
  variant="outline"
  className="border-2"
  onClick={() => window.open('YOUR_IOS_IPA_URL', '_blank')}
>
  <Download className="h-5 w-5 mr-2" />
  Download for iOS
</Button>
```

### Step 2: Create Download API Endpoints

Create API endpoints to serve the app files:

```typescript
// src/app/api/download/android/route.ts
export async function GET() {
  const apkUrl = process.env.ANDROID_APK_URL;
  return Response.redirect(apkUrl);
}

// src/app/api/download/ios/route.ts
export async function GET() {
  const ipaUrl = process.env.IOS_IPA_URL;
  return Response.redirect(ipaUrl);
}
```

### Step 3: QR Code Generation

Add QR codes to the landing page for easy app access:

```typescript
// Install QR code library
npm install qrcode.react

// Add to landing page
import QRCode from 'qrcode.react';

<QRCode
  value="YOUR_APP_DOWNLOAD_URL"
  size={200}
  level="H"
/>
```

## Environment Variables

Add these to your `.env` file:

```env
# App Download URLs
ANDROID_APK_URL=https://your-domain.com/downloads/librarynext.apk
IOS_IPA_URL=https://your-domain.com/downloads/librarynext.ipa
EXPO_GO_URL=exp://your-expo-url
```

## File Hosting Options

### Option A: Your Own Server

- Upload `.apk` and `.ipa` files to your server
- Create download endpoints
- Most control, but requires server setup

### Option B: Cloud Storage

- **Google Drive**: Make files public and get direct download links
- **Dropbox**: Use Dropbox Paper or public links
- **AWS S3**: Professional hosting with CDN
- **Firebase Storage**: Easy integration with Google services

### Option C: GitHub Releases

- Create GitHub releases with app files
- Free hosting with version control
- Good for beta testing

## Installation Instructions for Users

### Android Users:

1. Download the `.apk` file
2. Enable "Install from Unknown Sources" in Settings
3. Open the `.apk` file to install
4. Launch the app

### iOS Users:

1. Download the `.ipa` file
2. Use TestFlight or enterprise distribution
3. Trust the developer certificate
4. Launch the app

## Testing Strategy

### Phase 1: Internal Testing

- Test with your team
- Use development builds
- Fix bugs and issues

### Phase 2: Beta Testing

- Share with a small group of students
- Collect feedback
- Make improvements

### Phase 3: Full Release

- Distribute to all students
- Monitor usage and feedback
- Regular updates

## Cost Comparison

| Method             | Android Cost | iOS Cost | Setup Time |
| ------------------ | ------------ | -------- | ---------- |
| App Store          | $25 one-time | $99/year | 2-4 weeks  |
| Development Builds | Free         | Free     | 1-2 days   |
| Expo Go            | Free         | Free     | 1 day      |
| PWA                | Free         | Free     | 1-2 days   |

## Recommended Implementation Plan

### **Phase 1: Development Builds (Primary Method)**

1. ✅ **Build Android APK** using EAS CLI
2. ✅ **Build iOS IPA** using EAS CLI
3. ✅ **Host files** on Google Drive or your server
4. ✅ **Update landing page** with download links
5. ✅ **Test installation** on both platforms

### **Phase 2: Distribution**

1. ✅ **Share APK** directly with Android users
2. ✅ **Use TestFlight** for iOS users (free, 100 users)
3. ✅ **Create QR codes** for easy access
4. ✅ **Monitor downloads** and user feedback

### **Phase 3: Maintenance**

1. ✅ **Regular updates** - rebuild and redistribute
2. ✅ **User support** - installation help
3. ✅ **Feedback collection** - improve app based on usage

## Next Steps for Frontend Developer

### **Immediate Actions (This Week)**

1. ✅ **Set up EAS CLI** and login to Expo
2. ✅ **Build Android APK** using development profile
3. ✅ **Build iOS IPA** using development profile
4. ✅ **Upload files** to Google Drive or your server
5. ✅ **Get direct download links** for both files

### **Landing Page Updates**

1. ✅ **Update environment variables** with your download URLs
2. ✅ **Test download buttons** on the landing page
3. ✅ **Create QR codes** for easy mobile access
4. ✅ **Add installation instructions** for users

### **Testing & Deployment**

1. ✅ **Test APK installation** on Android devices
2. ✅ **Test IPA installation** via TestFlight on iOS
3. ✅ **Verify all features** work in the built app
4. ✅ **Deploy landing page** with working download links

## Support and Maintenance

### **Ongoing Tasks**

- ✅ **Monitor download statistics** - Track how many students install the app
- ✅ **Provide installation support** - Help students with setup issues
- ✅ **Regular app updates** - Rebuild and redistribute when you make changes
- ✅ **User feedback collection** - Gather input to improve the app
- ✅ **Bug reporting system** - Track and fix issues quickly

### **Benefits of This Approach**

- ✅ **Full control** over app distribution
- ✅ **No app store fees** or approval processes
- ✅ **Quick updates** - rebuild and redistribute in hours
- ✅ **Direct communication** with your students
- ✅ **Cost-effective** solution for educational institutions

This approach gives you complete control over app distribution without the costs and restrictions of app store publishing, making it perfect for educational environments.
