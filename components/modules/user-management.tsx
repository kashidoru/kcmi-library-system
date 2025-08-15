"use client";

import { useUsers } from "@/hooks/use-users";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Plus,
  Search,
  Edit,
  Eye,
  UserCheck,
  UserX,
  CheckCircle,
  XCircle,
  Upload,
  ImageIcon,
  Trash2,
  Users,
  Clock,
  QrCode,
  Camera,
  IdCard,
} from "lucide-react";
import { toast } from "sonner";
import { StudentQRCode } from "@/components/ui/student-qr-code";

interface User {
  id: string;
  firstName: string;
  middleInitial?: string;
  lastName: string;
  email: string;
  role: "STUDENT" | "TEACHER" | "LIBRARIAN";
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  dateCreated: string;
  lastLogin?: string;
  // Student specific
  academicLevelType?: "elementary" | "highschool" | "college";
  gradeLevel?: string;
  course?: string;
  // Teacher specific
  department?: string;
  // Librarian specific
  librarianRole?: string;
  // Registration verification
  studentPhoto?: string;
  idPhoto?: string;
  qrCode?: string;
  // Deactivation
  deactivationReason?: string;
  deactivationDate?: string;
  // Borrowing information
  currentBorrows?: number;
  maxBorrows?: number;
  hasOverdue?: boolean;
  hasFines?: boolean;
  fineAmount?: number;
}

interface UserManagementProps {
  type: string;
}

const toSentenceCase = (str: string) => {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export function UserManagement({ type }: UserManagementProps) {
  const {
    users: initialUsers,
    pendingUsers: initialPendingUsers,
    loading,
    error,
    refreshUsers,
  } = useUsers(type);
  const [users, setUsers] = useState<User[]>([]);
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState("active");
  const [archivedUsers, setArchivedUsers] = useState<User[]>([]);

  const [archiveDateFilter, setArchiveDateFilter] = useState("");

  // Form states
  const [formData, setFormData] = useState({
    firstName: "",
    middleInitial: "",
    lastName: "",
    email: "",
    password: "",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE" | "PENDING",
    academicLevelType: "" as "elementary" | "highschool" | "college" | "",
    gradeLevel: "",
    course: "",
    department: "",
    librarianRole: "",
    studentPhoto: null as File | null,
    idPhoto: null as File | null,
    qrCode: "",
  });

  const fetchArchivedUsers = useCallback(async () => {
    try {
      const response = await fetch(`/api/users?type=${type}&status=INACTIVE`);
      if (response.ok) {
        const data = await response.json();
        setArchivedUsers(data);
      }
    } catch (error) {
      console.error("Error fetching archived users:", error);
    }
  }, [type]);

  useEffect(() => {
    setUsers(initialUsers);
    setPendingUsers(initialPendingUsers);
    fetchArchivedUsers();
  }, [initialUsers, initialPendingUsers, fetchArchivedUsers]);

  const getTitle = () => {
    switch (type) {
      case "student":
        return "Student Accounts";
      case "teacher":
        return "Teacher Accounts";
      case "librarian":
        return "Librarian Accounts";
      default:
        return "User Management";
    }
  };

  const handleInputChange = (field: string, value: string) => {
    if (field === "firstName" || field === "lastName") {
      value = toSentenceCase(value);
    }
    if (field === "middleInitial") {
      value = value.toUpperCase().slice(0, 1);
    }

    // Clear grade level and course when academic level type changes
    if (field === "academicLevelType") {
      setFormData((prev) => ({
        ...prev,
        [field]: value as "elementary" | "highschool" | "college" | "",
        gradeLevel: "",
        course: "",
      }));
      return;
    }

    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (
    field: "studentPhoto" | "idPhoto",
    file: File | null
  ) => {
    setFormData((prev) => ({ ...prev, [field]: file }));
  };

  const resetForm = () => {
    setFormData({
      firstName: "",
      middleInitial: "",
      lastName: "",
      email: "",
      password: "",
      status: "ACTIVE",
      academicLevelType: "",
      gradeLevel: "",
      course: "",
      department: "",
      librarianRole: "",
      studentPhoto: null,
      idPhoto: null,
      qrCode: "",
    });
  };

  // REQ005: Create new student and teacher accounts
  const handleAdd = async () => {
    // Validate student-specific fields
    if (type === "student") {
      if (!formData.academicLevelType) {
        toast.error("Please select an academic level type");
        return;
      }

      if (formData.academicLevelType === "college" && !formData.course) {
        toast.error("Please select a course for college students");
        return;
      }

      if (
        (formData.academicLevelType === "elementary" ||
          formData.academicLevelType === "highschool") &&
        !formData.gradeLevel
      ) {
        toast.error("Please select a grade level");
        return;
      }
    }

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: formData.firstName,
          middleInitial: formData.middleInitial,
          lastName: formData.lastName,
          email: formData.email,
          password: formData.password,
          status: formData.status,
          academicLevelType: formData.academicLevelType,
          gradeLevel: formData.gradeLevel,
          course: formData.course,
          department: formData.department,
          librarianRole: formData.librarianRole,
          role: type.toUpperCase(),
          // File uploads will be handled separately later
          studentPhoto: null,
          idPhoto: null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create user");
      }

      const newUser = await response.json();

      // Update local state immediately based on status
      if (newUser.status === "ACTIVE") {
        setUsers((prevUsers) => [newUser, ...prevUsers]);
      } else if (newUser.status === "PENDING") {
        setPendingUsers((prevPending) => [newUser, ...prevPending]);
      } else if (newUser.status === "INACTIVE") {
        setArchivedUsers((prevArchived) => [newUser, ...prevArchived]);
      }

      setIsAddDialogOpen(false);
      resetForm();
      toast.success(
        `${
          type.charAt(0).toUpperCase() + type.slice(1)
        } account created successfully.`
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create account"
      );
    }
  };

  // REQ009: Update existing user information
  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setFormData({
      firstName: user.firstName,
      middleInitial: user.middleInitial || "",
      lastName: user.lastName,
      email: user.email,
      password: "",
      status: user.status,
      academicLevelType: user.academicLevelType || "",
      gradeLevel: user.gradeLevel || "",
      course: user.course || "",
      department: user.department || "",
      librarianRole: user.librarianRole || "",
      studentPhoto: null,
      idPhoto: null,
      qrCode: user.qrCode || "",
    });
    setIsEditDialogOpen(true);
  };

  // Handle the actual update submission
  const handleUpdate = async () => {
    if (!selectedUser) return;

    // Validate student-specific fields
    if (type === "student") {
      if (!formData.academicLevelType) {
        toast.error("Please select an academic level type");
        return;
      }

      if (formData.academicLevelType === "college" && !formData.course) {
        toast.error("Please select a course for college students");
        return;
      }

      if (
        (formData.academicLevelType === "elementary" ||
          formData.academicLevelType === "highschool") &&
        !formData.gradeLevel
      ) {
        toast.error("Please select a grade level");
        return;
      }
    }

    try {
      const response = await fetch(`/api/users/${selectedUser.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update user");
      }

      const updatedUser = await response.json();

      // Update local state immediately based on new status
      if (updatedUser.status === "ACTIVE") {
        // Remove from other lists and add to active users
        setUsers((prevUsers) => {
          const filtered = prevUsers.filter((u) => u.id !== selectedUser.id);
          return [updatedUser, ...filtered];
        });
        setPendingUsers((prevPending) =>
          prevPending.filter((u) => u.id !== selectedUser.id)
        );
        setArchivedUsers((prevArchived) =>
          prevArchived.filter((u) => u.id !== selectedUser.id)
        );
      } else if (updatedUser.status === "PENDING") {
        // Remove from other lists and add to pending users
        setPendingUsers((prevPending) => {
          const filtered = prevPending.filter((u) => u.id !== selectedUser.id);
          return [updatedUser, ...filtered];
        });
        setUsers((prevUsers) =>
          prevUsers.filter((u) => u.id !== selectedUser.id)
        );
        setArchivedUsers((prevArchived) =>
          prevArchived.filter((u) => u.id !== selectedUser.id)
        );
      } else if (updatedUser.status === "INACTIVE") {
        // Remove from other lists and add to archived users
        setArchivedUsers((prevArchived) => {
          const filtered = prevArchived.filter((u) => u.id !== selectedUser.id);
          return [updatedUser, ...filtered];
        });
        setUsers((prevUsers) =>
          prevUsers.filter((u) => u.id !== selectedUser.id)
        );
        setPendingUsers((prevPending) =>
          prevPending.filter((u) => u.id !== selectedUser.id)
        );
      }

      setIsEditDialogOpen(false);
      setSelectedUser(null);
      resetForm();
      toast.success("User account updated successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update account"
      );
    }
  };

  // REQ006: Approve or reject pending user registrations
  const handleApproveUser = async (user: User) => {
    try {
      const response = await fetch(`/api/users/${user.id}/approve`, {
        method: "POST",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to approve user");
      }

      // Update local state immediately
      const approvedUser = {
        ...user,
        status: "ACTIVE" as const,
      };

      setUsers((prevUsers) => [approvedUser, ...prevUsers]);
      setPendingUsers((prevPending) =>
        prevPending.filter((u) => u.id !== user.id)
      );

      toast.success("User Approved", {
        description: `${user.firstName} ${user.lastName} has been approved and activated.`,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to approve user"
      );
    }
  };

  const openViewDialog = (user: User) => {
    setSelectedUser(user);
    setIsViewDialogOpen(true);
  };

  const openEditDialog = (user: User) => {
    setSelectedUser(user);
    setFormData({
      firstName: user.firstName,
      middleInitial: user.middleInitial || "",
      lastName: user.lastName,
      email: user.email,
      password: "",
      status: user.status as "ACTIVE" | "INACTIVE" | "PENDING",
      academicLevelType: user.academicLevelType || "",
      gradeLevel: user.gradeLevel || "",
      course: user.course || "",
      department: user.department || "",
      librarianRole: user.librarianRole || "",
      studentPhoto: null,
      idPhoto: null,
      qrCode: user.qrCode || "",
    });
    setIsEditDialogOpen(true);
  };

  const handleActivate = async (user: User) => {
    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...user,
          status: "ACTIVE",
          deactivationReason: null,
          deactivationDate: null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to activate user");
      }

      // Update local state immediately
      const reactivatedUser = {
        ...user,
        status: "ACTIVE" as const,
        deactivationReason: undefined,
        deactivationDate: undefined,
      };

      setUsers((prevUsers) => [reactivatedUser, ...prevUsers]);
      setArchivedUsers((prevArchived) =>
        prevArchived.filter((u) => u.id !== user.id)
      );

      toast.success("Account Reactivated", {
        description: `${user.firstName} ${user.lastName}'s account has been successfully reactivated.`,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to activate user"
      );
    }
  };

  const handleRejectUser = async (user: User) => {
    try {
      const response = await fetch(`/api/users/${user.id}/reject`, {
        method: "POST",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to reject user");
      }

      // Update local state immediately
      setPendingUsers((prevPending) =>
        prevPending.filter((u) => u.id !== user.id)
      );

      toast.success("User Rejected", {
        description: `${user.firstName} ${user.lastName}'s registration has been rejected.`,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to reject user"
      );
    }
  };

  // Handle permanent deletion of archived users
  const handlePermanentDelete = async (user: User) => {
    try {
      const response = await fetch(`/api/users/${user.id}/permanent-delete`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to permanently delete user");
      }

      // Remove from archived users list immediately
      setArchivedUsers((prevArchived) =>
        prevArchived.filter((u) => u.id !== user.id)
      );

      toast.success("Account Permanently Deleted", {
        description: `${user.firstName} ${user.lastName}'s account has been permanently removed.`,
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to permanently delete user"
      );
    }
  };

  // Show loading state
  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading users...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-red-800 font-medium">Error Loading Users</h3>
          <p className="text-red-600 mt-1">{error}</p>
          <div className="mt-4 space-y-2">
            <p className="text-sm text-red-700">
              <strong>Possible issues:</strong>
            </p>
            <ul className="text-sm text-red-600 list-disc list-inside space-y-1">
              <li>Database server is not running</li>
              <li>Database connection string is incorrect</li>
              <li>Database schema is not migrated</li>
              <li>Network connectivity issues</li>
            </ul>
          </div>
          <button
            onClick={refreshUsers}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      searchTerm === "" ||
      `${user.firstName} ${user.lastName}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || user.status.toLowerCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const filteredPendingUsers = pendingUsers.filter((user) => {
    const matchesSearch =
      searchTerm === "" ||
      `${user.firstName} ${user.lastName}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  const filteredArchivedUsers = archivedUsers.filter((user) => {
    const matchesSearch =
      searchTerm === "" ||
      `${user.firstName} ${user.lastName}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  const renderTypeSpecificFields = () => {
    if (type === "student") {
      return (
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label>Academic Level Type</Label>
            <RadioGroup
              value={formData.academicLevelType}
              onValueChange={(value: "elementary" | "highschool" | "college") =>
                handleInputChange("academicLevelType", value)
              }
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="elementary" id="elementary" />
                <Label htmlFor="elementary">Elementary</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="highschool" id="highschool" />
                <Label htmlFor="highschool">High School</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="college" id="college" />
                <Label htmlFor="college">College</Label>
              </div>
            </RadioGroup>
          </div>

          {/* Show Grade Level for Elementary and High School */}
          {(formData.academicLevelType === "elementary" ||
            formData.academicLevelType === "highschool") && (
            <div className="grid gap-2">
              <Label htmlFor="gradeLevel">Grade Level</Label>
              <Select
                value={formData.gradeLevel}
                onValueChange={(value: string) =>
                  handleInputChange("gradeLevel", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select grade level" />
                </SelectTrigger>
                <SelectContent>
                  {formData.academicLevelType === "elementary" ? (
                    <>
                      <SelectItem value="Kindergarten">Kindergarten</SelectItem>
                      <SelectItem value="Grade 1">Grade 1</SelectItem>
                      <SelectItem value="Grade 2">Grade 2</SelectItem>
                      <SelectItem value="Grade 3">Grade 3</SelectItem>
                      <SelectItem value="Grade 4">Grade 4</SelectItem>
                      <SelectItem value="Grade 5">Grade 5</SelectItem>
                      <SelectItem value="Grade 6">Grade 6</SelectItem>
                    </>
                  ) : (
                    <>
                      <SelectItem value="Grade 7">Grade 7</SelectItem>
                      <SelectItem value="Grade 8">Grade 8</SelectItem>
                      <SelectItem value="Grade 9">Grade 9</SelectItem>
                      <SelectItem value="Grade 10">Grade 10</SelectItem>
                      <SelectItem value="Grade 11">Grade 11</SelectItem>
                      <SelectItem value="Grade 12">Grade 12</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Show Course for College */}
          {formData.academicLevelType === "college" && (
            <div className="grid gap-2">
              <Label htmlFor="course">Course</Label>
              <Select
                value={formData.course}
                onValueChange={(value: string) =>
                  handleInputChange("course", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Computer Science">
                    Computer Science
                  </SelectItem>
                  <SelectItem value="Information Technology">
                    Information Technology
                  </SelectItem>
                  <SelectItem value="Business Administration">
                    Business Administration
                  </SelectItem>
                  <SelectItem value="Education">Education</SelectItem>
                  <SelectItem value="Engineering">Engineering</SelectItem>
                  <SelectItem value="Nursing">Nursing</SelectItem>
                  <SelectItem value="Psychology">Psychology</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      );
    } else if (type === "teacher") {
      return (
        <div className="grid gap-2">
          <Label htmlFor="department">Department</Label>
          <Select
            value={formData.department}
            onValueChange={(value: string) =>
              handleInputChange("department", value)
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Computer Science">Computer Science</SelectItem>
              <SelectItem value="Mathematics">Mathematics</SelectItem>
              <SelectItem value="English">English</SelectItem>
              <SelectItem value="Science">Science</SelectItem>
              <SelectItem value="History">History</SelectItem>
              <SelectItem value="Physical Education">
                Physical Education
              </SelectItem>
              <SelectItem value="Arts">Arts</SelectItem>
              <SelectItem value="Music">Music</SelectItem>
            </SelectContent>
          </Select>
        </div>
      );
    } else if (type === "librarian") {
      return (
        <div className="grid gap-2">
          <Label htmlFor="librarianRole">Librarian Role</Label>
          <Select
            value={formData.librarianRole}
            onValueChange={(value: string) =>
              handleInputChange("librarianRole", value)
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Main Librarian">Main Librarian</SelectItem>
              <SelectItem value="Assistant Librarian">
                Assistant Librarian
              </SelectItem>
              <SelectItem value="Library Aide">Library Aide</SelectItem>
              <SelectItem value="Technical Services">
                Technical Services
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      );
    }
    return null;
  };

  const renderImageUploadFields = () => {
    if (type === "student" || type === "teacher") {
      return (
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="studentPhoto">
              {type === "student" ? "Student" : "Teacher"} Photo
            </Label>
            <div className="flex items-center space-x-2">
              <Input
                id="studentPhoto"
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleFileChange("studentPhoto", e.target.files?.[0] || null)
                }
                className="flex-1"
              />
              <Upload className="w-4 h-4 text-gray-400" />
            </div>
            <p className="text-xs text-gray-500">
              Upload a clear photo of the {type}
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="idPhoto">School ID Photo</Label>
            <div className="flex items-center space-x-2">
              <Input
                id="idPhoto"
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleFileChange("idPhoto", e.target.files?.[0] || null)
                }
                className="flex-1"
              />
              <ImageIcon className="w-4 h-4 text-gray-400" />
            </div>
            <p className="text-xs text-gray-500">
              Upload a photo of the school ID for verification
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  // Fixed Deactivation Component with proper state management
  const DeactivateButton = ({ user }: { user: User }) => {
    const [deactivationReason, setDeactivationReason] = useState("");
    const [isOpen, setIsOpen] = useState(false);

    const handleDeactivateClick = async () => {
      if (!deactivationReason.trim()) {
        toast.error("Please select a reason for deactivation.");
        return;
      }

      try {
        const response = await fetch(`/api/users/${user.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: "INACTIVE",
            deactivationReason: deactivationReason,
            deactivationDate: new Date().toISOString(),
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to deactivate user");
        }

        // Update local state immediately
        setUsers((prevUsers) => prevUsers.filter((u) => u.id !== user.id));
        setArchivedUsers((prevArchived) => [
          {
            ...user,
            status: "INACTIVE",
            deactivationReason: deactivationReason,
            deactivationDate: new Date().toISOString(),
          },
          ...prevArchived,
        ]);

        setIsOpen(false);
        setDeactivationReason("");

        toast.success(
          `Account Deactivated: ${user.firstName} ${user.lastName}'s account has been successfully deactivated.`
        );
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to deactivate user"
        );
      }
    };

    return (
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="sm">
            <UserX className="w-4 h-4" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Account</AlertDialogTitle>
            <AlertDialogDescription>
              Please provide a reason for deactivating {user.firstName}{" "}
              {user.lastName}'s account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="reason">Reason for Deactivation</Label>
            <Select
              value={deactivationReason}
              onValueChange={setDeactivationReason}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select reason" />
              </SelectTrigger>
              <SelectContent>
                {type === "student" && (
                  <>
                    <SelectItem value="Graduated">Graduated</SelectItem>
                    <SelectItem value="Transferred">Transferred</SelectItem>
                    <SelectItem value="Unenrolled">Unenrolled</SelectItem>
                    <SelectItem value="Academic Probation">
                      Academic Probation
                    </SelectItem>
                    <SelectItem value="Disciplinary Action">
                      Disciplinary Action
                    </SelectItem>
                    <SelectItem value="Suspended">Suspended</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </>
                )}
                {type === "teacher" && (
                  <>
                    <SelectItem value="Retired">Retired</SelectItem>
                    <SelectItem value="Contract Ended">
                      Contract Ended
                    </SelectItem>
                    <SelectItem value="Department Transfer">
                      Department Transfer
                    </SelectItem>
                    <SelectItem value="Resigned">Resigned</SelectItem>
                    <SelectItem value="Disciplinary Action">
                      Disciplinary Action
                    </SelectItem>
                    <SelectItem value="Suspended">Suspended</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </>
                )}
                {type === "librarian" && (
                  <>
                    <SelectItem value="Retired">Retired</SelectItem>
                    <SelectItem value="Position Eliminated">
                      Position Eliminated
                    </SelectItem>
                    <SelectItem value="Department Restructuring">
                      Department Restructuring
                    </SelectItem>
                    <SelectItem value="Resigned">Resigned</SelectItem>
                    <SelectItem value="Disciplinary Action">
                      Disciplinary Action
                    </SelectItem>
                    <SelectItem value="Suspended">Suspended</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setDeactivationReason("");
                setIsOpen(false);
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeactivateClick}>
              Deactivate Account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{getTitle()}</h1>
          <p className="text-gray-600">
            Manage {type} accounts and registrations
          </p>
        </div>

        {/* REQ005: Create new accounts */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="w-4 h-4 mr-2" />
              Add {type.charAt(0).toUpperCase() + type.slice(1)}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Add New {type.charAt(0).toUpperCase() + type.slice(1)}
              </DialogTitle>
              <DialogDescription>
                Create a new {type} account with required information and
                verification.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-3 gap-2">
                <div className="grid gap-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    placeholder="First name"
                    value={formData.firstName}
                    onChange={(e) =>
                      handleInputChange("firstName", e.target.value)
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="middleInitial">M.I.</Label>
                  <Input
                    id="middleInitial"
                    placeholder="M.I."
                    value={formData.middleInitial}
                    onChange={(e) =>
                      handleInputChange("middleInitial", e.target.value)
                    }
                    maxLength={1}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    placeholder="Last name"
                    value={formData.lastName}
                    onChange={(e) =>
                      handleInputChange("lastName", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter password"
                  value={formData.password}
                  onChange={(e) =>
                    handleInputChange("password", e.target.value)
                  }
                />
              </div>

              {renderTypeSpecificFields()}

              {/* Photo Requirements Note for Students */}
              {type === "student" && (
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                  <div className="flex items-start space-x-2">
                    <Camera className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="text-sm font-medium text-blue-800 mb-1">
                        Photo Requirements for Student Accounts
                      </h4>
                      <ul className="text-xs text-blue-700 space-y-1">
                        <li>
                          • <strong>Student Photo:</strong> Clear, professional
                          photo of the student
                        </li>
                        <li>
                          • <strong>School ID Photo:</strong> Photo of the
                          student's school ID card
                        </li>
                        <li>
                          • Both photos are required for account approval by
                          librarians
                        </li>
                        <li>
                          • Photos will be used for identification during
                          library transactions
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {renderImageUploadFields()}

              <div className="grid gap-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: string) =>
                    handleInputChange("status", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="PENDING">
                      Pending Verification
                    </SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleAdd}>Create Account</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder={`Search ${type}s across all tabs...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            {activeTab === "active" && (
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </div>

      {/* Tabs for Active Users and Pending Registrations */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="active">
            Active Users ({filteredUsers.length})
          </TabsTrigger>
          <TabsTrigger value="pending">
            Pending Registrations ({filteredPendingUsers.length})
          </TabsTrigger>
          <TabsTrigger value="archive">
            Archive ({filteredArchivedUsers.length})
          </TabsTrigger>
        </TabsList>

        {/* Active Users Tab */}
        <TabsContent value="active">
          <div className="bg-white rounded-lg shadow">
            {filteredUsers.length === 0 ? (
              <div className="p-8 text-center">
                <div className="text-gray-400 mb-4">
                  <Users className="w-16 h-16 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No Active Users Found
                </h3>
                <p className="text-gray-500">
                  {searchTerm || statusFilter !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : `No active ${type} accounts found.`}
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>
                      {type === "student"
                        ? "Academic Info"
                        : type === "teacher"
                        ? "Department"
                        : "Role"}
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Borrowing</TableHead>
                    {type === "student" && <TableHead>QR Code</TableHead>}
                    <TableHead>Date Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.id}</TableCell>
                      <TableCell>
                        {user.firstName}{" "}
                        {user.middleInitial && `${user.middleInitial}.`}{" "}
                        {user.lastName}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        {type === "student" && (
                          <div>
                            {user.academicLevelType && (
                              <div className="text-xs text-gray-500 capitalize">
                                {user.academicLevelType}
                              </div>
                            )}
                            {user.course || user.gradeLevel || "Not specified"}
                          </div>
                        )}
                        {type === "teacher" && user.department}
                        {type === "librarian" && user.librarianRole}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            user.status === "ACTIVE"
                              ? "default"
                              : user.status === "PENDING"
                              ? "secondary"
                              : "destructive"
                          }
                        >
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="text-sm">
                            <span className="font-medium">
                              {user.currentBorrows || 0}
                            </span>
                            <span className="text-gray-500">
                              /{user.maxBorrows || 0}
                            </span>
                          </div>
                          {(user.hasOverdue || user.hasFines) && (
                            <div className="flex flex-wrap gap-1">
                              {user.hasOverdue && (
                                <Badge
                                  variant="destructive"
                                  className="text-xs"
                                >
                                  Overdue
                                </Badge>
                              )}
                              {user.hasFines && (
                                <Badge
                                  variant="destructive"
                                  className="text-xs"
                                >
                                  Fines: ₱{(user.fineAmount || 0).toFixed(2)}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      {type === "student" && (
                        <TableCell>
                          <StudentQRCode
                            studentId={user.id}
                            firstName={user.firstName}
                            lastName={user.lastName}
                            email={user.email}
                            academicLevelType={user.academicLevelType}
                            gradeLevel={user.gradeLevel}
                            course={user.course}
                            size={50}
                            showActions={false}
                          />
                        </TableCell>
                      )}
                      <TableCell>{user.dateCreated}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {/* REQ008: View user account information */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openViewDialog(user)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          {/* REQ009: Update existing user information */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(user)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>

                          {/* REQ010 & REQ011: Deactivate/Reactivate user accounts */}
                          {user.status === "ACTIVE" ? (
                            <DeactivateButton user={user} />
                          ) : user.status === "INACTIVE" ? (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <UserCheck className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Reactivate Account
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to reactivate{" "}
                                    {user.firstName} {user.lastName}'s account?
                                    This will restore full access to the system.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => {
                                      handleActivate(user);
                                    }}
                                  >
                                    Reactivate Account
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>

        {/* Pending Registrations Tab - REQ006 */}
        <TabsContent value="pending">
          <div className="bg-white rounded-lg shadow">
            {filteredPendingUsers.length === 0 ? (
              <div className="p-8 text-center">
                <div className="text-gray-400 mb-4">
                  <Clock className="w-16 h-16 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No Pending Registrations
                </h3>
                <p className="text-gray-500">
                  {searchTerm
                    ? "Try adjusting your search criteria."
                    : `No pending ${type} registrations found.`}
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>
                      {type === "student"
                        ? "Academic Info"
                        : type === "teacher"
                        ? "Department"
                        : "Role"}
                    </TableHead>
                    <TableHead>Registration Date</TableHead>
                    {type === "student" && <TableHead>QR Code</TableHead>}
                    <TableHead>Verification</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPendingUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.id}</TableCell>
                      <TableCell>
                        {user.firstName}{" "}
                        {user.middleInitial && `${user.middleInitial}.`}{" "}
                        {user.lastName}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        {type === "student" && (
                          <div>
                            {user.academicLevelType && (
                              <div className="text-xs text-gray-500 capitalize">
                                {user.academicLevelType}
                              </div>
                            )}
                            {user.course || user.gradeLevel || "Not specified"}
                          </div>
                        )}
                        {type === "teacher" && user.department}
                        {type === "librarian" && user.librarianRole}
                      </TableCell>
                      <TableCell>{user.dateCreated}</TableCell>
                      {type === "student" && (
                        <TableCell>
                          <StudentQRCode
                            studentId={user.id}
                            firstName={user.firstName}
                            lastName={user.lastName}
                            email={user.email}
                            academicLevelType={user.academicLevelType}
                            gradeLevel={user.gradeLevel}
                            course={user.course}
                            size={50}
                            showActions={false}
                          />
                        </TableCell>
                      )}
                      <TableCell>
                        <div className="flex space-x-1">
                          {user.studentPhoto && (
                            <Badge variant="outline">Photo</Badge>
                          )}
                          {user.idPhoto && <Badge variant="outline">ID</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openViewDialog(user)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <CheckCircle className="w-4 h-4 text-green-600" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Approve Registration
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to approve this
                                  registration? The user will be activated and
                                  can access the system.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleApproveUser(user)}
                                >
                                  Approve Registration
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <XCircle className="w-4 h-4 text-red-600" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Reject Registration
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to reject this
                                  registration? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleRejectUser(user)}
                                >
                                  Reject Registration
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>

        {/* Archive Tab - Deactivated/Removed Accounts */}
        <TabsContent value="archive">
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">
                  Archived Accounts ({filteredArchivedUsers.length})
                </h3>
                <div className="flex items-center space-x-2">
                  <Input
                    type="date"
                    value={archiveDateFilter}
                    onChange={(e) => setArchiveDateFilter(e.target.value)}
                    placeholder="Filter by date"
                    className="w-40"
                  />
                  <Button
                    variant="outline"
                    onClick={() => setArchiveDateFilter("")}
                  >
                    Clear Filter
                  </Button>
                </div>
              </div>
            </div>
            {filteredArchivedUsers.length === 0 ? (
              <div className="p-8 text-center">
                <div className="text-gray-400 mb-4">
                  <Trash2 className="w-16 h-16 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No Archived Accounts
                </h3>
                <p className="text-gray-500">
                  {searchTerm || archiveDateFilter
                    ? "Try adjusting your search or date filter criteria."
                    : `No archived ${type} accounts found.`}
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>
                      {type === "student"
                        ? "Academic Info"
                        : type === "teacher"
                        ? "Department"
                        : "Role"}
                    </TableHead>
                    <TableHead>Deactivation Reason</TableHead>
                    <TableHead>Deactivation Date</TableHead>
                    {type === "student" && <TableHead>QR Code</TableHead>}
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredArchivedUsers
                    .filter((user) => {
                      if (!archiveDateFilter) return true;
                      if (!user.deactivationDate) return false;
                      const userDate = new Date(user.deactivationDate)
                        .toISOString()
                        .split("T")[0];
                      return userDate === archiveDateFilter;
                    })
                    .map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.id}</TableCell>
                        <TableCell>
                          {user.firstName}{" "}
                          {user.middleInitial && `${user.middleInitial}.`}{" "}
                          {user.lastName}
                        </TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          {type === "student" && (
                            <div>
                              {user.academicLevelType && (
                                <div className="text-xs text-gray-500 capitalize">
                                  {user.academicLevelType}
                                </div>
                              )}
                              {user.course ||
                                user.gradeLevel ||
                                "Not specified"}
                            </div>
                          )}
                          {type === "teacher" && user.department}
                          {type === "librarian" && user.librarianRole}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {user.deactivationReason || "N/A"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {user.deactivationDate
                            ? new Date(
                                user.deactivationDate
                              ).toLocaleDateString()
                            : "N/A"}
                        </TableCell>
                        {type === "student" && (
                          <TableCell>
                            <StudentQRCode
                              studentId={user.id}
                              firstName={user.firstName}
                              lastName={user.lastName}
                              email={user.email}
                              academicLevelType={user.academicLevelType}
                              gradeLevel={user.gradeLevel}
                              course={user.course}
                              size={50}
                              showActions={false}
                            />
                          </TableCell>
                        )}
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openViewDialog(user)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <UserCheck className="w-4 h-4 text-green-600" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Restore Account
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to restore{" "}
                                    {user.firstName} {user.lastName}'s account?
                                    This will reactivate their access to the
                                    system.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleActivate(user)}
                                  >
                                    Restore Account
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <Trash2 className="w-4 h-4 text-red-600" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Permanently Delete
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to permanently delete{" "}
                                    {user.firstName} {user.lastName}'s account?
                                    This action cannot be undone and will remove
                                    all associated data.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handlePermanentDelete(user)}
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    Permanently Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog - REQ009 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Edit {type.charAt(0).toUpperCase() + type.slice(1)} Account
            </DialogTitle>
            <DialogDescription>Update account information.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="grid gap-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  placeholder="First name"
                  value={formData.firstName}
                  onChange={(e) =>
                    handleInputChange("firstName", e.target.value)
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="middleInitial">M.I.</Label>
                <Input
                  id="middleInitial"
                  placeholder="M.I."
                  value={formData.middleInitial}
                  onChange={(e) =>
                    handleInputChange("middleInitial", e.target.value)
                  }
                  maxLength={1}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  placeholder="Last name"
                  value={formData.lastName}
                  onChange={(e) =>
                    handleInputChange("lastName", e.target.value)
                  }
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter email address"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
              />
            </div>

            {renderTypeSpecificFields()}

            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: string) =>
                  handleInputChange("status", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="PENDING">Pending Verification</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleUpdate}>Update Account</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog - REQ008 */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto p-0">
          <DialogHeader className="p-6 pb-4 border-b border-gray-200">
            <DialogTitle className="flex items-center justify-between">
              <span className="text-xl font-semibold text-gray-900">
                Student Profile
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsViewDialogOpen(false)}
                className="ml-2"
              >
                Close
              </Button>
            </DialogTitle>
            <DialogDescription className="text-gray-600 mt-2">
              Complete student profile information and account status
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="p-6">
              {/* Profile Header Section */}
              <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
                <div className="flex items-start space-x-8">
                  {/* Profile Photo - Large and Prominent */}
                  <div className="flex-shrink-0">
                    <div className="relative">
                      {selectedUser.studentPhoto ? (
                        <img
                          src={selectedUser.studentPhoto}
                          alt="Student Photo"
                          className="w-36 h-44 object-cover rounded-lg border border-gray-300"
                        />
                      ) : (
                        <div className="w-36 h-44 bg-gray-100 rounded-lg border border-gray-300 flex items-center justify-center">
                          <Camera className="w-16 h-16 text-gray-400" />
                        </div>
                      )}
                      {/* Status Badge Overlay */}
                      <div className="absolute -bottom-2 -right-2">
                        <Badge
                          variant={
                            selectedUser.status === "ACTIVE"
                              ? "default"
                              : selectedUser.status === "PENDING"
                              ? "secondary"
                              : "destructive"
                          }
                          className="text-xs px-2 py-1"
                        >
                          {selectedUser.status}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Profile Header Info */}
                  <div className="flex-1 min-w-0">
                    <div className="mb-6">
                      <h1 className="text-3xl font-semibold text-gray-900 mb-4">
                        {selectedUser.firstName}{" "}
                        {selectedUser.middleInitial &&
                          `${selectedUser.middleInitial}.`}{" "}
                        {selectedUser.lastName}
                      </h1>
                      <div className="space-y-3">
                        <div className="flex items-center">
                          <span className="text-sm font-medium text-gray-700 w-20">Student ID:</span>
                          <span className="ml-3 font-mono bg-gray-50 px-3 py-2 rounded border text-sm">{selectedUser.id}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="text-sm font-medium text-gray-700 w-20">Email:</span>
                          <span className="ml-3 font-mono bg-gray-50 px-3 py-2 rounded border text-sm">{selectedUser.email}</span>
                        </div>
                      </div>
                    </div>

                    {/* Academic Info */}
                    <div className="flex flex-wrap gap-3">
                      {selectedUser.academicLevelType && (
                        <span className="inline-flex items-center px-3 py-2 rounded-md text-sm font-medium bg-gray-100 text-gray-800 border border-gray-200">
                          {selectedUser.academicLevelType.charAt(0).toUpperCase() + selectedUser.academicLevelType.slice(1)}
                        </span>
                      )}
                      {selectedUser.gradeLevel && (
                        <span className="inline-flex items-center px-3 py-2 rounded-md text-sm font-medium bg-gray-100 text-gray-800 border border-gray-200">
                          {selectedUser.gradeLevel}
                        </span>
                      )}
                      {selectedUser.course && (
                        <span className="inline-flex items-center px-3 py-2 rounded-md text-sm font-medium bg-gray-100 text-gray-800 border border-gray-200">
                          {selectedUser.course}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Profile Content Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column - Main Information */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Academic Information */}
                  <div className="bg-white p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold mb-4 text-gray-900 border-b border-gray-200 pb-3">
                      Academic Information
                    </h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <Label className="text-sm font-medium text-gray-700 mb-2 block">Academic Level</Label>
                        <div className="text-sm bg-gray-50 p-3 rounded border">
                          {selectedUser.academicLevelType
                            ? selectedUser.academicLevelType
                                .charAt(0)
                                .toUpperCase() +
                              selectedUser.academicLevelType.slice(1)
                            : "Not specified"}
                        </div>
                      </div>
                      {selectedUser.academicLevelType === "college" ? (
                        <div>
                          <Label className="text-sm font-medium text-gray-700 mb-2 block">
                            Course
                          </Label>
                          <div className="text-sm bg-gray-50 p-3 rounded border">
                            {selectedUser.course || "Not specified"}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <Label className="text-sm font-medium text-gray-700 mb-2 block">
                            Grade Level
                          </Label>
                          <div className="text-sm bg-gray-50 p-3 rounded border">
                            {selectedUser.gradeLevel || "Not specified"}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Borrowing Information */}
                  <div className="bg-white p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold mb-4 text-gray-900 border-b border-gray-200 pb-3">
                      Library Status
                    </h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <Label className="text-sm font-medium text-gray-700 mb-2 block">
                          Current Borrows
                        </Label>
                        <div className="text-3xl font-semibold text-gray-900">
                          {selectedUser.currentBorrows || 0}
                          <span className="text-sm font-normal text-gray-500 ml-2">
                            / {selectedUser.maxBorrows || 0}
                          </span>
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-700 mb-2 block">Status</Label>
                        <div className="space-y-2">
                          {selectedUser.hasOverdue && (
                            <Badge variant="destructive" className="text-xs">
                              Has Overdue Books
                            </Badge>
                          )}
                          {selectedUser.hasFines && (
                            <Badge variant="destructive" className="text-xs">
                              Unpaid Fines: ₱
                              {(selectedUser.fineAmount || 0).toFixed(2)}
                            </Badge>
                          )}
                          {!selectedUser.hasOverdue &&
                            !selectedUser.hasFines && (
                              <Badge variant="default" className="text-xs">
                                Good Standing
                              </Badge>
                            )}
                        </div>
                      </div>
                    </div>
                    <div className="mt-6 p-4 bg-gray-50 rounded border">
                      <p className="text-sm text-gray-700">
                        <strong>Borrowing Limits:</strong>{" "}
                        {selectedUser.role === "STUDENT" &&
                          "Students can borrow up to 3 books for 3 days"}
                      </p>
                    </div>
                  </div>

                  {/* Account Timeline */}
                  <div className="bg-white p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold mb-4 text-gray-900 border-b border-gray-200 pb-3">
                      Account Timeline
                    </h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <Label className="text-sm font-medium text-gray-700 mb-2 block">
                          Date Created
                        </Label>
                        <div className="text-sm bg-gray-50 p-3 rounded border">
                          {new Date(
                            selectedUser.dateCreated
                          ).toLocaleDateString()}
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-700 mb-2 block">
                          Last Login
                        </Label>
                        <div className="text-sm bg-gray-50 p-3 rounded border">
                          {selectedUser.lastLogin
                            ? new Date(
                                selectedUser.lastLogin
                              ).toLocaleDateString()
                            : "Never logged in"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column - Photos and QR Code */}
                <div className="space-y-6">
                  {/* Student Photos */}
                  <div className="bg-white p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold mb-4 text-gray-900 border-b border-gray-200 pb-3">
                      Identification Photos
                    </h3>
                    
                    {/* Photo Requirements Note */}
                    <div className="bg-gray-50 p-4 rounded border mb-6">
                      <div className="flex items-start space-x-3">
                        <Camera className="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
                        <div className="text-xs text-gray-700">
                          <p className="font-medium mb-1">Librarian Approval Required:</p>
                          <p>Both photos must be uploaded and verified</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {/* Student Photo */}
                      <div>
                        <Label className="text-sm font-medium text-gray-700 mb-3 block">
                          Student Photo
                        </Label>
                        {selectedUser.studentPhoto ? (
                          <div className="text-center">
                            <img
                              src={selectedUser.studentPhoto}
                              alt="Student Photo"
                              className="w-full h-36 object-cover rounded border"
                            />
                            <Badge variant="outline" className="mt-3 text-xs">
                              ✓ Photo uploaded
                            </Badge>
                          </div>
                        ) : (
                          <div className="text-center py-10 bg-gray-50 rounded border-2 border-dashed border-gray-300">
                            <Camera className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                            <p className="text-sm text-gray-500 mb-1">
                              No photo uploaded
                            </p>
                            <p className="text-xs text-gray-400">
                              Required for approval
                            </p>
                          </div>
                        )}
                      </div>

                      {/* School ID Photo */}
                      <div>
                        <Label className="text-sm font-medium text-gray-700 mb-3 block">
                          School ID Photo
                        </Label>
                        {selectedUser.idPhoto ? (
                          <div className="text-center">
                            <img
                              src={selectedUser.idPhoto}
                              alt="School ID Photo"
                              className="w-full h-36 object-cover rounded border"
                            />
                            <Badge variant="outline" className="mt-3 text-xs">
                              ✓ ID uploaded
                            </Badge>
                          </div>
                        ) : (
                          <div className="text-center py-10 bg-gray-50 rounded border-2 border-dashed border-gray-300">
                            <IdCard className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                            <p className="text-sm text-gray-500 mb-1">
                              No ID uploaded
                            </p>
                            <p className="text-xs text-gray-400">
                              Required for approval
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Student QR Code */}
                  <div className="bg-white p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold mb-4 text-gray-900 border-b border-gray-200 pb-3">
                      Student QR Code
                    </h3>
                    
                    <div className="text-center">
                      <StudentQRCode
                        studentId={selectedUser.id}
                        firstName={selectedUser.firstName}
                        lastName={selectedUser.lastName}
                        email={selectedUser.email}
                        academicLevelType={selectedUser.academicLevelType}
                        gradeLevel={selectedUser.gradeLevel}
                        course={selectedUser.course}
                        size={140}
                        showActions={true}
                      />
                      
                      {/* QR Code Benefits Note */}
                      <div className="mt-6 p-4 bg-gray-50 rounded border">
                        <div className="flex items-start space-x-3">
                          <QrCode className="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
                          <div className="text-xs text-gray-700">
                            <p className="font-medium mb-2">Quick Benefits:</p>
                            <ul className="space-y-1 text-left">
                              <li>• Fast student identification</li>
                              <li>• Quick library transactions</li>
                              <li>• Professional student ID</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
