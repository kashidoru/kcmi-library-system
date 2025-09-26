import { NextRequest, NextResponse } from "next/server";
import { sendUserApprovalEmail } from "@/lib/email-service";
import { corsHeaders } from "../_utils/cors";

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

export async function GET(request: NextRequest) {
  try {
    // Test email configuration
    const testEmail = process.env.TEST_EMAIL || 'test@example.com';
    
    console.log('🧪 Testing email configuration...');
    console.log('Email User:', process.env.EMAIL_USER ? 'SET' : 'NOT SET');
    console.log('Email Pass:', process.env.EMAIL_PASS ? 'SET' : 'NOT SET');
    console.log('Email From:', process.env.EMAIL_FROM || 'NOT SET');
    console.log('Gmail User:', process.env.GMAIL_USER ? 'SET' : 'NOT SET');
    console.log('Gmail Pass:', process.env.GMAIL_APP_PASSWORD ? 'SET' : 'NOT SET');
    
    // Log all environment variables that contain 'EMAIL' or 'GMAIL'
    const emailEnvVars = Object.keys(process.env).filter(key => 
      key.includes('EMAIL') || key.includes('GMAIL')
    );
    console.log('All email-related environment variables:', emailEnvVars);
    
    // Test sending a sample email
    const emailSent = await sendUserApprovalEmail(
      testEmail,
      'Test',
      'User',
      'account',
      'approved'
    );
    
    return NextResponse.json({
      success: true,
      message: 'Email test completed',
      data: {
        emailSent,
        configuration: {
          emailUser: !!process.env.EMAIL_USER,
          emailPass: !!process.env.EMAIL_PASS,
          emailFrom: !!process.env.EMAIL_FROM,
          gmailUser: !!process.env.GMAIL_USER,
          gmailPass: !!process.env.GMAIL_APP_PASSWORD,
          testEmail,
          allEmailEnvVars: emailEnvVars
        }
      }
    });
    
  } catch (error) {
    console.error('Email test error:', error);
    return NextResponse.json({
      success: false,
      message: 'Email test failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, firstName, lastName, type, action } = body;
    
    if (!email || !firstName || !lastName || !type || !action) {
      return NextResponse.json({
        success: false,
        message: 'Missing required fields: email, firstName, lastName, type, action'
      }, { status: 400 });
    }
    
    const emailSent = await sendUserApprovalEmail(
      email,
      firstName,
      lastName,
      type,
      action
    );
    
    return NextResponse.json({
      success: true,
      message: 'Test email sent',
      data: { emailSent }
    });
    
  } catch (error) {
    console.error('Email test error:', error);
    return NextResponse.json({
      success: false,
      message: 'Email test failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}