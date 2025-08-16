"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft, Mail } from "lucide-react";

interface ForgotPasswordFormProps {
  onBack: () => void;
}

export function ForgotPasswordForm({ onBack }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSendOTP = async () => {
    if (!email) {
      setError("Please enter your email address");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setOtpSent(true);
        setCountdown(60);
        const timer = setInterval(() => {
          setCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(timer);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);

        toast({
          title: "OTP Sent",
          description: data.message,
        });
      } else {
        setError(data.error || "Failed to send OTP");
      }
    } catch (error) {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!otp) {
      setError("Please enter the verification code");
      return;
    }

    if (otp.length !== 6) {
      setError("Please enter a 6-digit verification code");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      console.log("Verifying OTP for:", email);
      console.log("OTP entered:", otp);

      const response = await fetch("/api/auth/verify-otp-reset", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          otp,
          newPassword: "",
          confirmPassword: "",
        }),
      });

      const data = await response.json();
      console.log("OTP verification response:", data);

      if (response.ok) {
        console.log("OTP verified successfully, showing password form");
        setOtpVerified(true);
        setCountdown(0);
        setShowPasswordForm(true);
        toast({
          title: "OTP Verified",
          description: "Please enter your new password.",
        });
      } else {
        setError(data.error || "Invalid verification code");
      }
    } catch (error) {
      console.error("OTP verification error:", error);
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || !confirmPassword) {
      setError("Please fill in all fields");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }

    // Check if password contains at least one letter and one number
    const hasLetter = /[a-zA-Z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);

    if (!hasLetter || !hasNumber) {
      setError("Password must contain at least one letter and one number");
      return;
    }

    // Ensure we still have the OTP and email
    if (!otp || !email) {
      setError("Session expired. Please start over.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      console.log("Resetting password for:", email);
      console.log("Using OTP:", otp);
      console.log("New password length:", newPassword.length);

      const response = await fetch("/api/auth/verify-otp-reset", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          otp,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await response.json();
      console.log("Password reset response:", data);

      if (response.ok) {
        setSuccess(
          "Password reset successfully! You can now log in with your new password."
        );
        setError("");

        // Clear the form
        setNewPassword("");
        setConfirmPassword("");
        setOtp("");
        setOtpSent(false);
        setOtpVerified(false);
        setShowPasswordForm(false);
        setCountdown(0);

        toast({
          title: "Success",
          description:
            "Password reset successfully! You can now log in with your new password.",
        });

        // Wait a moment then go back to login
        setTimeout(() => {
          onBack();
        }, 2000);
      } else {
        setError(data.error || "Failed to reset password");
        setSuccess("");
      }
    } catch (error) {
      console.error("Password reset error:", error);
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = () => {
    if (countdown > 0) return;
    handleSendOTP();
  };

  // Render the password form inline when OTP is verified
  if (showPasswordForm && otpVerified && otp && email) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="w-full max-w-sm">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="text-center mb-6">
              <div className="mx-auto w-20 h-20 flex items-center justify-center mb-3">
                <img
                  src="/placeholder-logo.png"
                  alt="KCMI School Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <h1 className="text-lg font-bold text-gray-900 mb-1">
                KCMI Library System
              </h1>
              <p className="text-xs text-gray-600">
                Knowledge • Christ-Centered • Morally Transformed • Illuminated
                by Faith
              </p>
            </div>

            <div className="text-center mb-6">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-3">
                <Mail className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">
                Create New Password
              </h2>
              <p className="text-gray-600 text-sm">
                Enter your new password below
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Resetting password for: {email}
              </p>
            </div>

            {error && (
              <div className="text-red-600 text-sm text-center bg-red-50 p-2 rounded mb-4">
                {error}
              </div>
            )}

            {success && (
              <div className="text-green-600 text-sm text-center bg-green-50 p-2 rounded mb-4">
                {success}
              </div>
            )}

            <div className="space-y-4">
              {/* New Password Field */}
              <div className="space-y-1">
                <Label
                  htmlFor="newPassword"
                  className="text-sm font-medium text-gray-700"
                >
                  New Password
                </Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={isLoading}
                    className="h-9 border-gray-300 focus:border-blue-500 focus:ring-blue-500 pr-10"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById(
                        "newPassword"
                      ) as HTMLInputElement;
                      if (input) {
                        input.type =
                          input.type === "password" ? "text" : "password";
                      }
                    }}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                    tabIndex={-1}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  </button>
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  Password must be at least 8 characters with letters and
                  numbers
                </div>
              </div>

              {/* Confirm Password Field */}
              <div className="space-y-1">
                <Label
                  htmlFor="confirmPassword"
                  className="text-sm font-medium text-gray-700"
                >
                  Confirm New Password
                </Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isLoading}
                    className="h-9 border-gray-300 focus:border-blue-500 focus:ring-blue-500 pr-10"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById(
                        "confirmPassword"
                      ) as HTMLInputElement;
                      if (input) {
                        input.type =
                          input.type === "password" ? "text" : "password";
                      }
                    }}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                    tabIndex={-1}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              <Button
                onClick={handleResetPassword}
                disabled={isLoading || !newPassword || !confirmPassword}
                className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded shadow-sm"
              >
                {isLoading ? "Resetting..." : "Reset Password"}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="w-full h-9 border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Login
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show session expired message if needed
  if (showPasswordForm && (!otpVerified || !otp || !email)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="w-full max-w-sm">
          <div className="bg-white rounded-lg shadow-lg p-6 text-center">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-3">
              <Mail className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Session Expired
            </h2>
            <p className="text-gray-600 text-sm mb-4">
              Your session has expired. Please start the password reset process
              again.
            </p>
            <Button
              onClick={onBack}
              className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded shadow-sm"
            >
              Back to Login
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Render the main forgot password form
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="text-center mb-6">
            <div className="mx-auto w-20 h-20 flex items-center justify-center mb-3">
              <img
                src="/placeholder-logo.png"
                alt="KCMI School Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-lg font-bold text-gray-900 mb-1">
              KCMI Library System
            </h1>
            <p className="text-xs text-gray-600 mb-1">
              Kings College of Marbel Inc.
            </p>
            <p className="text-xs text-gray-600">
              Knowledge • Christ-Centered • Morally Transformed • Illuminated by
              Faith
            </p>
          </div>

          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-900 text-center mb-2">
              Forgot Password
            </h2>
            <p className="text-gray-600 text-sm text-center">
              Enter your email to receive a verification code
            </p>
          </div>

          {error && (
            <div className="text-red-600 text-sm text-center bg-red-50 p-2 rounded mb-4">
              {error}
            </div>
          )}

          {success && (
            <div className="text-green-600 text-sm text-center bg-green-50 p-2 rounded mb-4">
              {success}
            </div>
          )}

          <div className="space-y-4">
            {/* Email Input */}
            <div className="space-y-1">
              <Label
                htmlFor="email"
                className="text-sm font-medium text-gray-700"
              >
                Email
              </Label>
              <div className="flex space-x-2">
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  disabled={otpSent}
                  className="flex-1 h-9 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
                <Button
                  onClick={handleSendOTP}
                  disabled={isLoading || countdown > 0 || !email}
                  className="h-9 px-4 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded shadow-sm"
                >
                  {countdown > 0 ? `OTP (${countdown}s)` : "OTP"}
                </Button>
              </div>
            </div>

            {/* OTP Input - Show after OTP is sent */}
            {otpSent && (
              <div className="space-y-1">
                <Label
                  htmlFor="otp"
                  className="text-sm font-medium text-gray-700"
                >
                  Enter Verification Code
                </Label>
                <Input
                  id="otp"
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={otp}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
                    setOtp(value);
                  }}
                  maxLength={6}
                  disabled={isLoading || otpVerified}
                  className="h-9 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
                <p className="text-sm text-gray-600">Code sent to: {email}</p>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleResendOTP}
                    disabled={countdown > 0}
                    className="text-sm text-gray-600 hover:text-gray-800 underline disabled:opacity-50"
                  >
                    {countdown > 0 ? `Resend in ${countdown}s` : "Resend Code"}
                  </button>
                </div>
              </div>
            )}

            {/* Action Button */}
            <Button
              onClick={handleVerifyOTP}
              disabled={
                isLoading || (otpSent && !otpVerified && otp.length !== 6)
              }
              className="w-full h-9 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded shadow-sm"
            >
              {isLoading ? "Verifying..." : "Verify Code"}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="w-full h-9 border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Login
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
