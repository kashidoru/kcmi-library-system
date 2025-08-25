import { NextRequest, NextResponse } from "next/server";
import { sendUserApprovalEmail } from "@/lib/email-service";

export async function POST(request: NextRequest) {
  try {
    const { email, firstName, lastName } = await request.json();

    if (!email || !firstName || !lastName) {
      return NextResponse.json(
        { error: "Missing required fields: email, firstName, lastName" },
        { status: 400 }
      );
    }

    console.log("Testing email service for:", email);

    // Test photo approval email
    const photoEmailSent = await sendUserApprovalEmail(
      email,
      firstName,
      lastName,
      'studentPhoto',
      'approved'
    );

    // Test account approval email
    const accountEmailSent = await sendUserApprovalEmail(
      email,
      firstName,
      lastName,
      'account',
      'approved'
    );

    return NextResponse.json({
      success: true,
      message: "Email test completed",
      results: {
        photoEmailSent,
        accountEmailSent
      }
    });

  } catch (error) {
    console.error("Email test error:", error);
    return NextResponse.json(
      { error: "Failed to test email service" },
      { status: 500 }
    );
  }
}
