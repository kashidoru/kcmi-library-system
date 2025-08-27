import { NextRequest, NextResponse } from "next/server";
import crypto from 'crypto';
import { corsHeaders } from "../_utils/cors";

// Ensure Node.js runtime for Buffer and crypto
export const runtime = 'nodejs';

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

export async function GET(request: NextRequest) {
  return new Response(JSON.stringify({
    success: true,
    data: {
      message: "Upload API is working",
      environment: {
        CLOUDINARY_URL: process.env.CLOUDINARY_URL ? "SET" : "NOT SET",
        NODE_ENV: process.env.NODE_ENV,
        hasCloudinaryUrl: !!process.env.CLOUDINARY_URL
      }
    }
  }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } });
}

export async function POST(request: NextRequest) {
  try {
    // Debug: Log all environment variables related to Cloudinary
    console.log('🔍 Environment Variables Check:', {
      CLOUDINARY_URL: process.env.CLOUDINARY_URL,
      NODE_ENV: process.env.NODE_ENV,
      hasCloudinaryUrl: !!process.env.CLOUDINARY_URL
    });

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const type = formData.get("type") as string; // "studentPhoto" or "idPhoto"
    const userId = (formData.get("userId") as string) || '';

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    if (!type) {
      return new Response(JSON.stringify({ success: false, message: "Missing file type" }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      });
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      return new Response(JSON.stringify({ success: false, message: "Only image files are allowed" }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      });
    }

    // Get Cloudinary URL from environment variables
    const cloudinaryUrl = process.env.CLOUDINARY_URL;

    if (!cloudinaryUrl) {
      return new Response(JSON.stringify({ success: false, message: "Cloudinary configuration missing" }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      });
    }

    // Parse the CLOUDINARY_URL to extract components
    const urlMatch = cloudinaryUrl.match(/cloudinary:\/\/([^:]+):([^@]+)@([^\/]+)/);
    if (!urlMatch) {
      return NextResponse.json(
        { error: "Invalid Cloudinary URL format" },
        { status: 500 }
      );
    }

    const [, apiKey, apiSecret, cloudName] = urlMatch;

    // Convert file to base64 for Cloudinary
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Image = buffer.toString('base64');
    const dataURI = `data:${file.type};base64,${base64Image}`;

    // Create the upload URL
    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

    // Prepare consistent publicId and timestamp for signing
    const userSegment = userId || 'anonymous';
    const publicId = `${userSegment}_${type}_${Date.now()}`;
    const timestamp = Math.round((new Date()).getTime() / 1000).toString();

    // Create form data for Cloudinary
    const cloudinaryFormData = new FormData();
    cloudinaryFormData.append('file', dataURI);
    cloudinaryFormData.append('public_id', publicId);
    cloudinaryFormData.append('folder', 'library_system');
    cloudinaryFormData.append('api_key', apiKey);
    cloudinaryFormData.append('timestamp', timestamp);

    // Generate signature for signed upload (must match params exactly)
    const signatureString = `folder=library_system&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(signatureString).digest('hex');
    cloudinaryFormData.append('signature', signature);

    console.log('🔄 Uploading to Cloudinary:', {
      cloudName,
      apiKey: apiKey.substring(0, 8) + '...',
      userId,
      type,
      fileSize: file.size,
      uploadUrl,
      hasAuthHeader: true
    });

    // Log the form data being sent
    console.log('📤 Form data being sent:', {
      file: file.name,
      type: file.type,
      size: file.size,
      publicId,
      folder: 'library_system',
      timestamp,
    });

    // Upload to Cloudinary with signed upload
    const cloudinaryResponse = await fetch(uploadUrl, {
      method: 'POST',
      body: cloudinaryFormData,
    });

    if (!cloudinaryResponse.ok) {
      const errorText = await cloudinaryResponse.text();
      console.error('Cloudinary response error:', {
        status: cloudinaryResponse.status,
        statusText: cloudinaryResponse.statusText,
        headers: Object.fromEntries(cloudinaryResponse.headers.entries()),
        body: errorText
      });
      throw new Error(`Cloudinary upload failed: ${cloudinaryResponse.status} ${cloudinaryResponse.statusText} - ${errorText}`);
    }

    const cloudinaryData = await cloudinaryResponse.json();
    const imageUrl = cloudinaryData.secure_url;

    console.log('✅ Cloudinary upload successful:', {
      publicId: cloudinaryData.public_id,
      url: imageUrl,
      userId,
      type
    });

    return new Response(JSON.stringify({
      success: true,
      data: {
        url: imageUrl,
        publicId: cloudinaryData.public_id
      }
    }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } });

  } catch (error) {
    console.error("Cloudinary upload error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(JSON.stringify({ success: false, message: `Failed to upload file: ${errorMessage}` }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
    });
  }
}
