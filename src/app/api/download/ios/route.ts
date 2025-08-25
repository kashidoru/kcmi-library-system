import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    // For now, redirect to Android APK since iOS version not available yet
    // TODO: Update with actual iOS IPA URL when available
    const ipaUrl = "https://expo.dev/artifacts/eas/4t3EQp9eCxY2jbFV5vTcKE.apk";
    
    // Redirect to the APK file (temporary until iOS version is ready)
    return NextResponse.redirect(ipaUrl);
  } catch (error) {
    console.error('iOS download error:', error);
    return NextResponse.json(
      { error: "Failed to process download request" },
      { status: 500 }
    );
  }
}
