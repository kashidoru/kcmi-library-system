"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "./auth-context";
import { ForgotPasswordForm } from "./forgot-password-form";
import { Eye, EyeOff } from "lucide-react";

interface LoginCredentials {
  username: string;
  password: string;
}

export function LoginForm() {
  const router = useRouter();
  const { login, clearLoginLockout } = useAuth();
  const [credentials, setCredentials] = useState<LoginCredentials>({
    username: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (credentials.username && credentials.password) {
      setIsLoading(true);
      setError("");

      try {
        const success = await login(credentials.username, credentials.password);

        if (success) {
          toast({
            title: "Login Successful",
            description: `Welcome back!`,
          });
          router.push("/dashboard");
        } else {
          setError("Invalid username or password");
        }
      } catch (error) {
        setError("An error occurred during login. Please try again.");
      } finally {
        setIsLoading(false);
      }
    } else {
      setError("Please fill in all fields");
    }
  };

  const handleClearLockout = () => {
    clearLoginLockout();
    setError("");
    toast({
      title: "Lockout Cleared",
      description: "You can now try logging in again.",
    });
  };

  const handleInputChange = (field: keyof LoginCredentials, value: string) => {
    setCredentials((prev) => ({ ...prev, [field]: value }));
    if (error) setError("");
  };

  if (showForgotPassword) {
    return <ForgotPasswordForm onBack={() => setShowForgotPassword(false)} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-sm">
        {/* Login Form Container */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          {/* School Logo */}
          <div className="text-center mb-6">
            <div className="mx-auto w-20 h-20 flex items-center justify-center mb-3">
              {/* KCMI School Logo */}
              <img
                src="/placeholder-logo.png"
                alt="KCMI School Logo"
                className="w-full h-full object-contain"
              />
            </div>
            {/* School Name */}
            <h1 className="text-lg font-bold text-gray-900 mb-1">
              KCMI Library System
            </h1>
            <p className="text-xs text-gray-600">
              Kings College of Marbel Inc.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="text-red-600 text-sm text-center bg-red-50 p-2 rounded">
                {error}
              </div>
            )}

            {/* Username Field */}
            <div className="space-y-1">
              <Label
                htmlFor="username"
                className="text-sm font-medium text-gray-700"
              >
                Username
              </Label>
              <Input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={credentials.username}
                onChange={(e) => handleInputChange("username", e.target.value)}
                className="h-9 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                required
              />
            </div>

            {/* Password Field */}
            <div className="space-y-1">
              <Label
                htmlFor="password"
                className="text-sm font-medium text-gray-700"
              >
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={credentials.password}
                  onChange={(e) =>
                    handleInputChange("password", e.target.value)
                  }
                  className="h-9 border-gray-300 focus:border-blue-500 focus:ring-blue-500 pr-10"
                  required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <Button
              type="submit"
              className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded shadow-sm"
              disabled={isLoading}
            >
              {isLoading ? "Logging in..." : "Login"}
            </Button>

            {/* Forgot Password Link */}
            <div className="text-left">
              <button
                type="button"
                className="text-sm text-gray-600 hover:text-gray-800 underline"
                onClick={() => setShowForgotPassword(true)}
              >
                Forgot password?
              </button>
            </div>

            {/* Clear Lockout Button */}
            <div className="text-center">
              <button
                type="button"
                className="text-sm text-orange-600 hover:text-orange-800 underline"
                onClick={handleClearLockout}
              >
                Clear Login Lockout
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
