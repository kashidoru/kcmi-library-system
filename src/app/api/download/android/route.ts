import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const apkUrl = process.env.ANDROID_APK_URL;
    
    if (!apkUrl) {
      return NextResponse.json(
        { error: "Android APK URL not configured" },
        { status: 500 }
      );
    }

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
