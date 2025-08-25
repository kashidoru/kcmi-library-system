import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    // Direct redirect to Expo APK
    const apkUrl = "https://expo.dev/artifacts/eas/4t3EQp9eCxY2jbFV5vTcKE.apk";
    
    // Redirect to the APK file
    return NextResponse.redirect(apkUrl);
  } catch (error) {
    console.error('Android download error:', error);
    return NextResponse.json(
      { error: "Failed to process download request" },
      { status: 500 }
    );
  }
}
