import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    // Read from environment to allow updating without code changes
    const envUrl = process.env.ANDROID_APK_URL;
    const fallbackUrl = "https://expo.dev/artifacts/eas/aK4wRpVyfVgdYaZhJ2CH7s.apk";
    const apkUrl = (envUrl && envUrl.trim().length > 0) ? envUrl : fallbackUrl;

    return NextResponse.redirect(apkUrl);
  } catch (error) {
    console.error('Android download error:', error);
    return NextResponse.json(
      { error: "Failed to process download request" },
      { status: 500 }
    );
  }
}
