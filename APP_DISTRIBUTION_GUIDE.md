# App Distribution Guide for LibraryNext Mobile App

## Overview
This guide explains how to distribute your React Native Expo app to students without publishing to app stores, which can be expensive and time-consuming.

## Distribution Options

### 1. **Expo Development Builds (RECOMMENDED)**

#### For Android:
```bash
# Install EAS CLI
npm install -g @expo/eas-cli

# Login to Expo
eas login

# Configure EAS
eas build:configure

# Build for Android
eas build --platform android --profile development
```

This creates a `.apk` file that can be:
- Shared via email
- Uploaded to Google Drive/Dropbox
- Hosted on your website
- Distributed via QR codes

#### For iOS:
```bash
# Build for iOS
eas build --platform ios --profile development
```

This creates a `.ipa` file that can be:
- Distributed via TestFlight (free)
- Used with enterprise certificates
- Shared with specific devices

### 2. **Expo Go with Custom URL Scheme**

If you want to keep using Expo Go, create a custom URL scheme:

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

### 3. **Progressive Web App (PWA)**

Convert your app to a PWA for web distribution:

```bash
# Install PWA dependencies
npm install @expo/webpack-config

# Build for web
expo build:web
```

Users can "install" it from their browser and it works like a native app.

## Implementation Steps

### Step 1: Update Landing Page Buttons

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

| Method | Android Cost | iOS Cost | Setup Time |
|--------|-------------|----------|------------|
| App Store | $25 one-time | $99/year | 2-4 weeks |
| Development Builds | Free | Free | 1-2 days |
| Expo Go | Free | Free | 1 day |
| PWA | Free | Free | 1-2 days |

## Recommended Approach

1. **Start with Expo Development Builds** for quick distribution
2. **Use TestFlight for iOS** (free, 100 users)
3. **Host files on your server** or cloud storage
4. **Create QR codes** for easy access
5. **Consider PWA** as a backup option

## Next Steps for Frontend Developer

1. Set up EAS CLI and build the development versions
2. Upload the built files to your preferred hosting
3. Update the landing page with actual download links
4. Test the installation process on both platforms
5. Create user instructions and help documentation

## Support and Maintenance

- Monitor download statistics
- Provide installation support
- Regular app updates
- User feedback collection
- Bug reporting system

This approach gives you full control over app distribution without the costs and restrictions of app store publishing.
