"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Eye,
  EyeOff,
  Edit,
  Save,
  X,
  User,
  Mail,
  Shield,
  Calendar,
  Clock,
  Camera,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-context";

interface LibrarianProfile {
  id: string;
  firstName: string;
  middleInitial?: string;
  lastName: string;
  email: string;
  role: "LIBRARIAN";
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  librarianRole?: string;
  dateCreated: string;
  lastLogin?: string;
  studentPhoto?: string;
  idPhoto?: string;
}

export function LibrarianProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<LibrarianProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    firstName: "",
    middleInitial: "",
    lastName: "",
    email: "",
    librarianRole: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Fetch librarian profile
  const fetchProfile = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const response = await fetch(`/api/users/${user.id}`);
      if (response.ok) {
        const data = await response.json();
        setProfile(data);
        setFormData({
          firstName: data.firstName,
          middleInitial: data.middleInitial || "",
          lastName: data.lastName,
          email: data.email,
          librarianRole: data.librarianRole || "",
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        toast.error("Failed to fetch profile");
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error("Failed to fetch profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const handleInputChange = (field: string, value: string) => {
    const sanitizeName = (input: string) =>
      input.replace(/[^A-Za-z\s'\-]/g, "");
    if (field === "firstName" || field === "lastName") {
      value = sanitizeName(value);
      value = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    }
    if (field === "middleInitial") {
      value = sanitizeName(value).toUpperCase().slice(0, 1);
    }

    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePasswordChange = (field: string, value: string) => {
    setPasswordForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = async () => {
    if (!profile) return;

    try {
      const response = await fetch(`/api/users/${profile.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: formData.firstName,
          middleInitial: formData.middleInitial,
          lastName: formData.lastName,
          email: formData.email,
          librarianRole: formData.librarianRole,
        }),
      });

      if (response.ok) {
        const updatedProfile = await response.json();
        setProfile(updatedProfile);
        setIsEditMode(false);
        toast.success("Profile updated successfully");
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Failed to update profile");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    }
  };

  const handleChangePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }

    try {
      const response = await fetch(`/api/users/${profile?.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      if (response.ok) {
        setIsPasswordDialogOpen(false);
        setPasswordForm({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        toast.success("Password changed successfully");
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Failed to change password");
      }
    } catch (error) {
      console.error("Error changing password:", error);
      toast.error("Failed to change password");
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading profile...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-red-800 font-medium">Profile Not Found</h3>
          <p className="text-red-600 mt-1">
            Unable to load your profile information.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Librarian Profile
          </h1>
          <p className="text-gray-600">
            View and manage your profile information
          </p>
        </div>
        <div className="flex space-x-2">
          {!isEditMode ? (
            <Button onClick={() => setIsEditMode(true)}>
              <Edit className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          ) : (
            <>
              <Button onClick={handleSaveProfile}>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </Button>
              <Button variant="outline" onClick={() => setIsEditMode(false)}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </>
          )}
        </div>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList>
          <TabsTrigger value="profile">Profile Information</TabsTrigger>
          <TabsTrigger value="security">Security & Login</TabsTrigger>
          <TabsTrigger value="activity">Activity History</TabsTrigger>
        </TabsList>

        {/* Profile Information Tab */}
        <TabsContent value="profile">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profile Photo Section */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="w-5 h-5 mr-2" />
                    Profile Photo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    {profile.studentPhoto ? (
                      <img
                        src={profile.studentPhoto}
                        alt="Profile Photo"
                        className="w-32 h-32 object-cover rounded-full mx-auto border-4 border-gray-200"
                      />
                    ) : (
                      <div className="w-32 h-32 bg-gray-100 rounded-full mx-auto border-4 border-gray-200 flex items-center justify-center">
                        <Camera className="w-16 h-16 text-gray-400" />
                      </div>
                    )}
                    <p className="text-sm text-gray-500 mt-2">
                      {profile.studentPhoto
                        ? "Profile photo uploaded"
                        : "No profile photo"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Profile Details Section */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Personal Information</CardTitle>
                  <CardDescription>
                    Your basic profile information and contact details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Name Fields */}
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="firstName">First Name</Label>
                      {isEditMode ? (
                        <Input
                          id="firstName"
                          value={formData.firstName}
                          onChange={(e) =>
                            handleInputChange("firstName", e.target.value)
                          }
                          className="mt-1"
                        />
                      ) : (
                        <div className="mt-1 p-3 bg-gray-50 rounded border">
                          {profile.firstName}
                        </div>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="middleInitial">Middle Initial</Label>
                      {isEditMode ? (
                        <Input
                          id="middleInitial"
                          value={formData.middleInitial}
                          onChange={(e) =>
                            handleInputChange("middleInitial", e.target.value)
                          }
                          maxLength={1}
                          className="mt-1"
                        />
                      ) : (
                        <div className="mt-1 p-3 bg-gray-50 rounded border">
                          {profile.middleInitial || "N/A"}
                        </div>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="lastName">Last Name</Label>
                      {isEditMode ? (
                        <Input
                          id="lastName"
                          value={formData.lastName}
                          onChange={(e) =>
                            handleInputChange("lastName", e.target.value)
                          }
                          className="mt-1"
                        />
                      ) : (
                        <div className="mt-1 p-3 bg-gray-50 rounded border">
                          {profile.lastName}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Email Field */}
                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    {isEditMode ? (
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) =>
                          handleInputChange("email", e.target.value)
                        }
                        className="mt-1"
                      />
                    ) : (
                      <div className="mt-1 p-3 bg-gray-50 rounded border flex items-center">
                        <Mail className="w-4 h-4 text-gray-400 mr-2" />
                        {profile.email}
                      </div>
                    )}
                  </div>

                  {/* Librarian Role */}
                  <div>
                    <Label htmlFor="librarianRole">Librarian Role</Label>
                    {isEditMode ? (
                      <Select
                        value={formData.librarianRole}
                        onValueChange={(value) =>
                          handleInputChange("librarianRole", value)
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Main Librarian">
                            Main Librarian
                          </SelectItem>
                          <SelectItem value="Assistant Librarian">
                            Assistant Librarian
                          </SelectItem>
                          <SelectItem value="Library Aide">
                            Library Aide
                          </SelectItem>
                          <SelectItem value="Technical Services">
                            Technical Services
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="mt-1 p-3 bg-gray-50 rounded border">
                        {profile.librarianRole || "Not specified"}
                      </div>
                    )}
                  </div>

                  {/* Status */}
                  <div>
                    <Label>Account Status</Label>
                    <div className="mt-1">
                      <Badge
                        variant={
                          profile.status === "ACTIVE"
                            ? "default"
                            : profile.status === "PENDING"
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {profile.status}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Security & Login Tab */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="w-5 h-5 mr-2" />
                Security & Login Credentials
              </CardTitle>
              <CardDescription>
                Manage your login credentials and account security
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Change Password Section */}
              <div className="border rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-medium">Change Password</h3>
                    <p className="text-sm text-gray-600">
                      Update your login password to keep your account secure
                    </p>
                  </div>
                  <Dialog
                    open={isPasswordDialogOpen}
                    onOpenChange={setIsPasswordDialogOpen}
                  >
                    <DialogTrigger asChild>
                      <Button variant="outline">Change Password</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Change Password</DialogTitle>
                        <DialogDescription>
                          Enter your current password and choose a new one
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="currentPassword">
                            Current Password
                          </Label>
                          <div className="relative mt-1">
                            <Input
                              id="currentPassword"
                              type={showPassword ? "text" : "password"}
                              value={passwordForm.currentPassword}
                              onChange={(e) =>
                                handlePasswordChange(
                                  "currentPassword",
                                  e.target.value
                                )
                              }
                              placeholder="Enter current password"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowPassword(!showPassword)}
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="newPassword">New Password</Label>
                          <div className="relative mt-1">
                            <Input
                              id="newPassword"
                              type={showPassword ? "text" : "password"}
                              value={passwordForm.newPassword}
                              onChange={(e) =>
                                handlePasswordChange(
                                  "newPassword",
                                  e.target.value
                                )
                              }
                              placeholder="Enter new password"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowPassword(!showPassword)}
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="confirmPassword">
                            Confirm New Password
                          </Label>
                          <div className="relative mt-1">
                            <Input
                              id="confirmPassword"
                              type={showPassword ? "text" : "password"}
                              value={passwordForm.confirmPassword}
                              onChange={(e) =>
                                handlePasswordChange(
                                  "confirmPassword",
                                  e.target.value
                                )
                              }
                              placeholder="Confirm new password"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowPassword(!showPassword)}
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => setIsPasswordDialogOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button onClick={handleChangePassword}>
                          Change Password
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="text-sm font-medium text-blue-800 mb-2">
                    Password Requirements
                  </h4>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• Minimum 6 characters long</li>
                    <li>• Should include letters and numbers</li>
                    <li>• Avoid using easily guessable information</li>
                  </ul>
                </div>
              </div>

              {/* Account Information */}
              <div className="border rounded-lg p-6">
                <h3 className="text-lg font-medium mb-4">
                  Account Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">
                      User ID
                    </Label>
                    <div className="mt-1 p-3 bg-gray-50 rounded border font-mono text-sm">
                      {profile.id}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">
                      Role
                    </Label>
                    <div className="mt-1">
                      <Badge variant="default">{profile.role}</Badge>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity History Tab */}
        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                Activity History
              </CardTitle>
              <CardDescription>
                Your account activity and login history
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">
                      Account Created
                    </Label>
                    <div className="mt-1 p-3 bg-gray-50 rounded border flex items-center">
                      <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                      {new Date(profile.dateCreated).toLocaleDateString()}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">
                      Last Login
                    </Label>
                    <div className="mt-1 p-3 bg-gray-50 rounded border flex items-center">
                      <Clock className="w-4 h-4 text-gray-400 mr-2" />
                      {profile.lastLogin
                        ? new Date(profile.lastLogin).toLocaleDateString()
                        : "Never logged in"}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
