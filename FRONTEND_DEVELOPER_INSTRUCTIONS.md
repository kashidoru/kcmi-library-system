# Simple APK Build Instructions for LibraryNext Mobile App

## Overview

This guide will help you create APK files for the LibraryNext mobile app that can be downloaded directly from the landing page. No app store deployment or costs required.

## What You Need

- Your existing React Native Expo project
- Expo account (free)
- Computer with internet connection

## Step 1: Install EAS CLI

Open your terminal and run:

```bash
npm install -g @expo/eas-cli
```

## Step 2: Login to Expo

```bash
eas login
```

Enter your Expo account credentials (create one at expo.dev if you don't have it).

## Step 3: Configure Your Project

In your project root folder, create a file called `eas.json`:

```json
{
  "cli": {
    "version": ">= 5.9.1"
  },
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

## Step 4: Update app.json

Make sure your `app.json` has these settings:

```json
{
  "expo": {
    "name": "LibraryNext",
    "slug": "librarynext-mobile",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "light",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#ffffff"
    },
    "assetBundlePatterns": ["**/*"],
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#FFFFFF"
      },
      "package": "com.yourcompany.librarynext"
    }
  }
}
```

## Step 5: Build the APK

Run this command in your project folder:

```bash
eas build --platform android --profile preview
```

**What happens:**

- Expo will build your app in the cloud (free)
- This takes 10-15 minutes
- You'll get a link to download the APK when it's done

## Step 6: Get the Download Link

1. Go to [expo.dev](https://expo.dev)
2. Click on your project
3. Go to "Builds" section
4. Find your completed build
5. Click "Download" to get the APK file
6. Copy the download URL (right-click on download button → Copy link address)

## Step 7: Update the Landing Page

Create a file called `.env.local` in your project root:

```env
ANDROID_APK_URL=YOUR_APK_DOWNLOAD_URL_HERE
```

Replace `YOUR_APK_DOWNLOAD_URL_HERE` with the URL you copied in Step 6.

## Step 8: Test the Download

1. Start your development server: `npm run dev`
2. Go to your landing page
3. Click "Download for Android"
4. The APK should start downloading

## How Users Install the APK

1. Users download the APK from your landing page
2. On Android, they need to enable "Install from Unknown Sources"
3. They tap the APK file to install it
4. The app installs and works like any other app

## When You Update the App

1. Make your code changes
2. Update version number in `app.json`
3. Run: `eas build --platform android --profile preview`
4. Get the new download URL from Expo dashboard
5. Update the URL in `.env.local`
6. Restart your development server

## Troubleshooting

**Build fails?**

- Check that you're logged in: `eas whoami`
- Make sure your `eas.json` and `app.json` are correct
- Try running: `eas build:configure`

**Download link doesn't work?**

- Check that the URL in `.env.local` is correct
- Make sure you restarted your development server
- Test the URL directly in your browser

**App doesn't install?**

- Users need to enable "Install from Unknown Sources" in Android settings
- The APK file should be downloaded completely before installing

## Important Notes

- This method is completely free
- No app store approval needed
- Works for Android devices only
- APK files can be shared directly with users
- Updates require building a new APK

## Need Help?

- Expo Documentation: https://docs.expo.dev
- EAS Build Guide: https://docs.expo.dev/build/introduction/

---

**That's it!** Your users can now download and install the app directly from your landing page.
