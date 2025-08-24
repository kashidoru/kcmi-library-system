import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const ipaUrl = process.env.IOS_IPA_URL;
    
    if (!ipaUrl) {
      return NextResponse.json(
        { error: "iOS IPA URL not configured" },
        { status: 500 }
      );
    }

    // Redirect to the IPA file
    return NextResponse.redirect(ipaUrl);
  } catch (error) {
    console.error('iOS download error:', error);
    return NextResponse.json(
      { error: "Failed to process download request" },
      { status: 500 }
    );
  }
}
