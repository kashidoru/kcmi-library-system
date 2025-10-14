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
    <div className="w-full max-w-md">
      {/* Login Form Container */}
      <div className="p-0">
        {/* School Logo */}
        <div className="text-center mb-6">
          <div className="mx-auto w-16 h-16 flex items-center justify-center mb-3 rounded-full bg-emerald-50 ring-1 ring-emerald-100">
            <img
              src="/images/logo.png"
              alt="KCMI School Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            KCMI Library System
          </h1>
          <p className="text-xs text-slate-600">Kings College of Marbel Inc.</p>
        </div>

        {/* Social auth row removed per design */}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="text-red-400 text-sm text-center bg-red-900/20 p-2 rounded">
              {error}
            </div>
          )}

          {/* Username Field */}
          <div className="space-y-1">
            <Label
              htmlFor="username"
              className="text-xs font-medium text-slate-700"
            >
              Username
            </Label>
            <Input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={credentials.username}
              onChange={(e) => handleInputChange("username", e.target.value)}
              className="h-9 border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:ring-emerald-500"
              required
            />
          </div>

          {/* Password Field */}
          <div className="space-y-1">
            <Label
              htmlFor="password"
              className="text-xs font-medium text-slate-700"
            >
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={credentials.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
                className="h-9 border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:ring-emerald-500 pr-10"
                required
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 text-slate-500 hover:text-slate-700" />
                ) : (
                  <Eye className="h-4 w-4 text-slate-500 hover:text-slate-700" />
                )}
              </button>
            </div>
          </div>

          {/* Remember me */}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" className="accent-emerald-500" /> Remember
              me
            </label>
          </div>

          {/* Login Button */}
          <Button
            type="submit"
            className="w-full h-9 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-md"
            disabled={isLoading}
          >
            {isLoading ? "Logging in..." : "Login"}
          </Button>

          {/* Forgot Password Link */}
          <div className="text-left">
            <button
              type="button"
              className="text-xs text-slate-600 hover:text-slate-900 underline"
              onClick={() => setShowForgotPassword(true)}
            >
              Forgot password?
            </button>
          </div>

          {/* Clear Lockout removed per request */}
        </form>
      </div>
    </div>
  );
}
