import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
  try {
    const { email, otp, newPassword, confirmPassword } = await request.json();

    console.log("=== OTP VERIFICATION DEBUG ===");
    console.log("Email:", email);
    console.log("OTP:", otp);
    console.log("OTP Type:", typeof otp);
    console.log("New Password:", newPassword);
    console.log("Confirm Password:", confirmPassword);

    if (!email || !otp) {
      console.log("Missing email or OTP");
      return NextResponse.json(
        { error: "Email and OTP are required" },
        { status: 400 }
      );
    }

    // Clean the OTP input (remove whitespace)
    const cleanOTP = otp.toString().trim();
    console.log("Clean OTP:", cleanOTP);

    // Find user with the provided email and OTP using raw query
    // Use JavaScript time comparison instead of MySQL NOW() to avoid timezone issues
    const users = await prisma.$queryRaw`
      SELECT * FROM user 
      WHERE email = ${email} 
      AND role IN ('STUDENT', 'TEACHER', 'LIBRARIAN', 'ADMIN') 
      AND status = 'ACTIVE'
      AND resetToken = ${cleanOTP}
      LIMIT 1
    `;

    const user = Array.isArray(users) ? users[0] : null;

    console.log("User found:", user ? "Yes" : "No");
    
    if (user) {
      console.log("User ID:", user.id);
      console.log("Stored OTP:", user.resetToken);
      console.log("Stored OTP Type:", typeof user.resetToken);
      console.log("OTP Expiry:", user.resetTokenExpiry);
      console.log("Current Time:", new Date());
      
      // Check OTP expiry using JavaScript
      const now = new Date();
      const otpExpiry = new Date(user.resetTokenExpiry);
      const isExpired = otpExpiry < now;
      
      console.log("OTP Valid:", !isExpired);
      console.log("OTP Match:", user.resetToken === cleanOTP);
      console.log("OTP Match (String):", String(user.resetToken) === String(cleanOTP));
      
      // If OTP is expired, return error
      if (isExpired) {
        console.log("OTP is expired");
        return NextResponse.json(
          { error: "OTP has expired" },
          { status: 400 }
        );
      }
    }

    if (!user) {
      console.log("OTP verification failed - user not found or OTP invalid");
      return NextResponse.json(
        { error: "Invalid OTP or OTP has expired" },
        { status: 400 }
      );
    }

    console.log("OTP verification successful!");

    // If no password provided, just verify OTP
    if (!newPassword || !confirmPassword) {
      return NextResponse.json({
        success: true,
        message: "OTP verified successfully"
      });
    }

    // If passwords provided, validate and reset password
    if (newPassword !== confirmPassword) {
      console.log("Password mismatch:", newPassword, "!=", confirmPassword);
      return NextResponse.json(
        { error: "Passwords do not match" },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      console.log("Password too short:", newPassword.length);
      return NextResponse.json(
        { error: "Password must be at least 8 characters long" },
        { status: 400 }
      );
    }

    // Check if password contains at least one letter and one number
    const hasLetter = /[a-zA-Z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);
    
    if (!hasLetter || !hasNumber) {
      console.log("Password validation failed - missing letter or number");
      return NextResponse.json(
        { error: "Password must contain at least one letter and one number" },
        { status: 400 }
      );
    }

    console.log("Password validation passed, hashing password...");

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    console.log("Password hashed successfully");

    console.log("Updating user password in database...");
    
    // Update user password and clear reset token using raw query
    const updateResult = await prisma.$executeRaw`
      UPDATE user 
      SET passwordHash = ${hashedPassword}, 
          resetToken = NULL, 
          resetTokenExpiry = NULL
      WHERE id = ${user.id}
    `;
    
    console.log("Database update result:", updateResult);
    console.log("Password reset completed successfully for user:", user.id);

    return NextResponse.json({
      success: true,
      message: "Password reset successfully"
    });

  } catch (error) {
    console.error("Verify OTP reset error:", error);
    return NextResponse.json(
      { error: "Failed to reset password" },
      { status: 500 }
    );
  }
}
