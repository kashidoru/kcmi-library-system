import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Parse CLOUDINARY_URL to get cloud name
    const cloudinaryUrl = process.env.CLOUDINARY_URL;
    let cloudName = 'demo'; // fallback

    if (cloudinaryUrl) {
      try {
        const url = new URL(cloudinaryUrl);
        cloudName = url.hostname;
      } catch (error) {
        console.warn('Failed to parse CLOUDINARY_URL');
      }
    }

    // Also check for individual variables
    if (process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME) {
      cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    } else if (process.env.CLOUDINARY_CLOUD_NAME) {
      cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    }

    return NextResponse.json({
      success: true,
      data: {
        cloudName,
        hasConfig: cloudName !== 'demo'
      }
    });
  } catch (error) {
    console.error('Error getting Cloudinary config:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to get Cloudinary configuration'
    }, { status: 500 });
  }
}
