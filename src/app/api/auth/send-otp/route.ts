import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import nodemailer from "nodemailer";

// Gmail configuration using passkey authentication
const createGmailTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'renzmariscal031417@gmail.com',
      pass: 'tptv psmb jaky valk', // Passkey for Gmail
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Alternative Gmail setup using different port
const createGmailTransporterAlt = () => {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: 'renzmariscal031417@gmail.com',
      pass: 'tptv psmb jaky valk', // Passkey for Gmail
    }
  });
};

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    console.log("Attempting to send OTP for email:", email);

    // Find user with LIBRARIAN or ADMIN role using raw query
    const users = await prisma.$queryRaw`
      SELECT * FROM user 
      WHERE email = ${email} 
      AND role IN ('LIBRARIAN', 'ADMIN') 
      AND status = 'ACTIVE'
      LIMIT 1
    `;

    const user = Array.isArray(users) ? users[0] : null;

    if (!user) {
      console.log("No user found for email:", email);
      return NextResponse.json(
        { error: "No active librarian or admin account found with this email" },
        { status: 404 }
      );
    }

    console.log("User found:", user.firstName, user.lastName, user.role);

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    console.log("Generated OTP:", otp);

    // Save OTP to database using raw query
    await prisma.$executeRaw`
      UPDATE user 
      SET resetToken = ${otp}, resetTokenExpiry = ${otpExpiry}
      WHERE id = ${user.id}
    `;

    console.log("OTP saved to database for user:", user.id);

    // Try multiple Gmail configurations
    let emailSent = false;

    // Try Gmail method 1 (standard)
    try {
      const gmailTransporter = createGmailTransporter();
      const mailOptions = {
        from: '"KCMI Library System" <renzmariscal031417@gmail.com>',
        to: email,
        subject: "Password Reset OTP - KCMI Library System",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
                              <h1 style="color: #2563eb; margin: 0;">KCMI Library System</h1>
                <p style="color: #6b7280; margin: 3px 0; font-size: 12px;">Kings College of Marbel Inc.</p>
                <p style="color: #6b7280; margin: 5px 0;">Knowledge • Christ-Centered • Morally Transformed • Illuminated by Faith</p>
            </div>
            
            <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 30px;">
              <h2 style="color: #1f2937; margin-top: 0;">Password Reset Request</h2>
              <p>Hello <strong>${user.firstName} ${user.lastName}</strong>,</p>
              <p>You have requested to reset your password for the KCMI Library Management System.</p>
              <p>Your verification code is:</p>
              
              <div style="background-color: #f3f4f6; padding: 25px; text-align: center; border-radius: 8px; margin: 25px 0; border: 2px dashed #d1d5db;">
                <h1 style="color: #2563eb; font-size: 36px; margin: 0; letter-spacing: 6px; font-weight: bold;">${otp}</h1>
              </div>
              
              <p style="color: #6b7280; font-size: 14px;">This code will expire in 10 minutes.</p>
              <p style="color: #6b7280; font-size: 14px;">If you did not request this password reset, please ignore this email.</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                <p style="margin: 0; color: #6b7280; font-size: 14px;">
                  Best regards,<br>
                  <strong>KCMI Library Management System</strong>
                </p>
              </div>
            </div>
          </div>
        `
      };

      await gmailTransporter.sendMail(mailOptions);
      console.log("Gmail email sent successfully to:", email);
      emailSent = true;
      
    } catch (gmailError1) {
      console.log("Gmail method 1 failed, trying method 2:", gmailError1 instanceof Error ? gmailError1.message : String(gmailError1));
      
      // Try Gmail method 2 (alternative port)
      try {
        const gmailTransporter2 = createGmailTransporterAlt();
        const mailOptions = {
          from: '"KCMI Library System" <renzmariscal031417@gmail.com>',
          to: email,
          subject: "Password Reset OTP - KCMI Library System",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #2563eb; margin: 0;">KCMI Library System</h1>
                <p style="color: #6b7280; margin: 3px 0; font-size: 12px;">Kings College of Marbel Inc.</p>
                <p style="color: #6b7280; margin: 5px 0;">Knowledge • Christ-Centered • Morally Transformed • Illuminated by Faith</p>
              </div>
              
              <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 30px;">
                <h2 style="color: #1f2937; margin-top: 0;">Password Reset Request</h2>
                <p>Hello <strong>${user.firstName} ${user.lastName}</strong>,</p>
                <p>You have requested to reset your password for the KCMI Library Management System.</p>
                <p>Your verification code is:</p>
                
                <div style="background-color: #f3f4f6; padding: 25px; text-align: center; border-radius: 8px; margin: 25px 0; border: 2px dashed #d1d5db;">
                  <h1 style="color: #2563eb; font-size: 36px; margin: 0; letter-spacing: 6px; font-weight: bold;">${otp}</h1>
                </div>
                
                <p style="color: #6b7280; font-size: 14px;">This code will expire in 10 minutes.</p>
                <p style="color: #6b7280; font-size: 14px;">If you did not request this password reset, please ignore this email.</p>
                
                <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                  <p style="margin: 0; color: #6b7280; font-size: 14px;">
                    Best regards,<br>
                    <strong>KCMI Library Management System</strong>
                  </p>
                </div>
              </div>
            </div>
          `
        };

        await gmailTransporter2.sendMail(mailOptions);
        console.log("Gmail method 2 email sent successfully to:", email);
        emailSent = true;
        
      } catch (gmailError2) {
        console.log("Both Gmail methods failed:", gmailError2 instanceof Error ? gmailError2.message : String(gmailError2));
      }
    }

    if (emailSent) {
      return NextResponse.json({
        success: true,
        message: `OTP sent successfully to ${email}`
      });
    } else {
      // For testing purposes, still return success but log the OTP
      console.log("=== OTP FOR TESTING (Gmail failed) ===");
      console.log("Email:", email);
      console.log("OTP Code:", otp);
      console.log("Expires:", otpExpiry);
      console.log("=======================");
      
      return NextResponse.json({
        success: true,
        message: `OTP generated successfully. Check console for testing code. Gmail delivery failed.`
      });
    }

  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json(
      { error: "Failed to send OTP" },
      { status: 500 }
    );
  }
}
