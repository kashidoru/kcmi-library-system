"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft } from "lucide-react";

interface OTPForgotPasswordFormProps {
  onBackToLogin: () => void;
}

export function OTPForgotPasswordForm({
  onBackToLogin,
}: OTPForgotPasswordFormProps) {
  const [step, setStep] = useState<"email" | "otp" | "success">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState("");

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
  };

  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
  };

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
        setStep("otp");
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
          description:
            "Check your email (kashidoru13@gmail.com) for the verification code.",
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

    // Instead of going to password step, directly reset password with a default one
    setIsLoading(true);
    setError("");

    try {
      // Generate a random password
      const newPassword =
        Math.random().toString(36).slice(-8) + Math.floor(Math.random() * 10);

      const response = await fetch("/api/auth/verify-otp-reset", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          otp,
          newPassword,
          confirmPassword: newPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setStep("success");
        toast({
          title: "Success",
          description: `Password reset successfully! Your new password is: ${newPassword}. Please save this password and use it to login.`,
        });
      } else {
        setError(data.error || "Failed to reset password");
      }
    } catch (error) {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = () => {
    if (countdown > 0) return;
    handleSendOTP();
  };

  const renderEmailStep = () => (
    <div className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="email" className="text-sm font-medium text-gray-700">
          Email Address
        </Label>
        <input
          id="email"
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={handleEmailChange}
          disabled={isLoading}
          className="flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>
      <Button
        type="button"
        onClick={handleSendOTP}
        disabled={isLoading}
        className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded shadow-sm"
      >
        {isLoading ? "Sending..." : "Send OTP"}
      </Button>
    </div>
  );

  const renderOTPStep = () => (
    <div className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="otp" className="text-sm font-medium text-gray-700">
          Verification Code
        </Label>
        <input
          id="otp"
          type="text"
          placeholder="Enter 6-digit code"
          value={otp}
          onChange={handleOtpChange}
          maxLength={6}
          disabled={isLoading}
          className="flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <p className="text-sm text-gray-600">
          Code sent to: kashidoru13@gmail.com
        </p>
      </div>
      <Button
        type="button"
        onClick={handleVerifyOTP}
        disabled={isLoading || otp.length !== 6}
        className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded shadow-sm"
      >
        {isLoading ? "Verifying..." : "Verify Code"}
      </Button>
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
  );

  const renderSuccessStep = () => (
    <div className="space-y-4 text-center">
      <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
        <svg
          className="w-8 h-8 text-green-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 13l4 4L19 7"
          />
        </svg>
      </div>
      <div>
        <h3 className="text-lg font-semibold">Password Reset Successful!</h3>
        <p className="text-gray-600 mt-2">
          Your password has been reset successfully. You can now log in with
          your new password.
        </p>
      </div>
      <Button
        type="button"
        onClick={onBackToLogin}
        className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded shadow-sm"
      >
        Back to Login
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center space-x-2 mb-4">
            <button
              onClick={onBackToLogin}
              className="p-1 hover:bg-gray-100 rounded"
            >
              <ArrowLeft className="h-4 w-4 text-gray-600" />
            </button>
            <h2 className="text-lg font-bold text-gray-900">Forgot Password</h2>
          </div>

          <div className="text-sm text-gray-600 mb-4">
            {step === "email" &&
              "Enter your email to receive a verification code"}
            {step === "otp" && "Enter the 6-digit code sent to your email"}
            {step === "success" && "Your password has been reset successfully"}
          </div>

          {error && (
            <div className="text-red-600 text-sm text-center bg-red-50 p-2 rounded mb-4">
              {error}
            </div>
          )}

          {step === "email" && renderEmailStep()}
          {step === "otp" && renderOTPStep()}
          {step === "success" && renderSuccessStep()}
        </div>
      </div>
    </div>
  );
}
