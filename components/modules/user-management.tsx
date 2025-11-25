"use client";

import { useUsers } from "@/hooks/use-users";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "@/components/auth/auth-context";
import { usePagination } from "@/hooks/usePagination";
import { PaginationControls } from "@/components/ui/pagination-controls";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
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
  Pencil,
  UserMinus,
  UserPlus,
  Check,
  X,
  BookOpen,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { StudentQRCode } from "@/components/ui/student-qr-code";
import { safeFetch } from "@/lib/safe-fetch";
import { CurrentBorrowedBooks } from "@/components/ui/current-borrowed-books";
import {
  buildProfilePhotoUrl,
  buildThumbnailUrl,
  buildImageUrl,
} from "@/lib/cloudinary";

// Email masking function
const maskEmail = (email: string): string => {
  if (!email) return "";
  const [localPart, domain] = email.split("@");
  if (!domain) return email;

  if (localPart.length <= 2) {
    return `${localPart}*****@${domain}`;
  }

  const firstChar = localPart[0];
  const lastChar = localPart[localPart.length - 1];

  return `${firstChar}*****${lastChar}@${domain}`;
};

// User ID masking function
const maskUserId = (userId: string): string => {
  if (!userId) return "";
  if (userId.length <= 8) return userId;

  const firstChars = userId.substring(0, 4);
  const lastChars = userId.substring(userId.length - 4);

  return `${firstChars}*****${lastChars}`;
};

// Email validation function
const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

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
  academicLevelType?: "elementary" | "highschool" | "seniorhigh" | "college";
  gradeLevel?: string;
  course?: string;
  department?: string;
  librarianRole?: string;
  studentPhoto?: string;
  idPhoto?: string;
  // Roster matching
  idNumber?: string;
  rosterMatched?: boolean;
  rosterEnrollmentStatus?: string;
  rosterLastMatchedAt?: string;
  // Photo approval fields
  studentPhotoApproved?: boolean;
  idPhotoApproved?: boolean;
  studentPhotoRejected?: boolean;
  idPhotoRejected?: boolean;
  studentPhotoRejectionReason?: string;
  idPhotoRejectionReason?: string;
  studentPhotoApprovedBy?: string;
  idPhotoApprovedBy?: string;
  studentPhotoApprovedAt?: string;
  idPhotoApprovedAt?: string;
  qrCode?: string;
  deactivationReason?: string;
  deactivationNotes?: string;
  deactivationDate?: string;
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
  const { user: currentUser } = useAuth();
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
  const [academicLevelFilter, setAcademicLevelFilter] = useState("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState("active");
  const [archivedUsers, setArchivedUsers] = useState<User[]>([]);
  const [isPhotoZoomOpen, setIsPhotoZoomOpen] = useState(false);
  const [isQRDialogOpen, setIsQRDialogOpen] = useState(false);
  const [zoomedPhoto, setZoomedPhoto] = useState<{
    url: string;
    type: string;
  } | null>(null);
  const [archiveDateFilter, setArchiveDateFilter] = useState("");
  // Toggle reveal of masked fields
  const [showIdMap, setShowIdMap] = useState<Record<string, boolean>>({});
  const [showEmailMap, setShowEmailMap] = useState<Record<string, boolean>>({});
  // Reactivate confirmation
  const [reactivateDialogUser, setReactivateDialogUser] = useState<User | null>(
    null
  );
  // Action confirmation
  const [confirmAction, setConfirmAction] = useState<
    "approve" | "reject" | "update" | null
  >(null);
  const [confirmUser, setConfirmUser] = useState<User | null>(null);
  const [rejectionNote, setRejectionNote] = useState("");
  const [deactivationReason, setDeactivationReason] = useState("");
  const [deactivationNotes, setDeactivationNotes] = useState("");
  // Permanent delete confirmation
  const [permanentDeleteUser, setPermanentDeleteUser] = useState<User | null>(
    null
  );

  // Add state for user borrowing status
  // Action loading guards to prevent double submissions across CRUD operations
  const [loadingAction, setLoadingAction] = useState<Record<string, boolean>>(
    {}
  );

  // Bulk operations state for pending users
  const [selectedPendingUsers, setSelectedPendingUsers] = useState<Set<string>>(
    new Set()
  );
  const [isBulkApprovingPending, setIsBulkApprovingPending] = useState(false);
  const [isBulkRejectingPending, setIsBulkRejectingPending] = useState(false);
  const [bulkRejectionReason, setBulkRejectionReason] = useState("");
  const [isBulkRejectDialogOpen, setIsBulkRejectDialogOpen] = useState(false);
  const [rosterUploading, setRosterUploading] = useState(false);
  const [enrollmentDialog, setEnrollmentDialog] = useState<{
    isOpen: boolean;
    idNumber: string;
    enrollmentStatus: string | null;
    userData: any;
  }>({
    isOpen: false,
    idNumber: "",
    enrollmentStatus: null,
    userData: null,
  });
  const [emailErrorDialog, setEmailErrorDialog] = useState<{
    isOpen: boolean;
    message: string;
  }>({ isOpen: false, message: "" });
  const [emailValidationTimeout, setEmailValidationTimeout] =
    useState<NodeJS.Timeout | null>(null);
  const isActionLoading = useCallback(
    (key: string) => !!loadingAction[key],
    [loadingAction]
  );
  const startAction = useCallback((key: string) => {
    setLoadingAction((prev) => ({ ...prev, [key]: true }));
  }, []);
  const endAction = useCallback((key: string) => {
    setLoadingAction((prev) => ({ ...prev, [key]: false }));
  }, []);
  const anyLoading = useMemo(
    () => Object.values(loadingAction).some(Boolean),
    [loadingAction]
  );
  // Feature flag to disable individual photo approval controls
  const enableIndividualPhotoApproval = false;
  const [userBorrowingStatus, setUserBorrowingStatus] = useState<{
    currentBorrows: number;
    hasOverdue: boolean;
    hasFines: boolean;
    fineAmount: number;
  } | null>(null);

  // Photo approval states
  const [photoApprovalDialog, setPhotoApprovalDialog] = useState<{
    isOpen: boolean;
    user: User | null;
    photoType: "studentPhoto" | "idPhoto" | null;
    action: "approve" | "reject" | null;
  }>({
    isOpen: false,
    user: null,
    photoType: null,
    action: null,
  });
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessingApproval, setIsProcessingApproval] = useState(false);

  // OTP verification states
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpError, setOtpError] = useState("");

  // Form states
  const [formData, setFormData] = useState({
    firstName: "",
    middleInitial: "",
    lastName: "",
    email: "",
    password: "",
    idNumber: "",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE" | "PENDING",
    academicLevelType: "" as
      | "elementary"
      | "highschool"
      | "seniorhigh"
      | "college"
      | "",
    gradeLevel: "",
    course: "",
    department: "",
    librarianRole: "",
    studentPhoto: null as File | string | null,
    idPhoto: null as File | string | null,
    qrCode: "",
  });

  // Image loading states for better error handling
  const [studentPhotoLoaded, setStudentPhotoLoaded] = useState(false);
  const [idPhotoLoaded, setIdPhotoLoaded] = useState(false);

  // Form validation states
  const [formErrors, setFormErrors] = useState<Record<string, string>>({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });

  // Pagination state
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const handleRosterUpload = async (file: File) => {
    try {
      setRosterUploading(true);
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/roster", { method: "POST", body: fd });
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText);
      }
      const data = await res.json();
      const matchedCount = data.matched || 0;
      const unmatchedCount = data.unmatched || 0;
      
      toast.success(
        `Roster uploaded successfully! ${matchedCount} users matched, ${unmatchedCount} not found. Refreshing...`,
        { duration: 5000 }
      );
      
      // Force a refresh of users to show updated roster match status
      await refreshUsers();
      
      // Also update local state to ensure UI reflects changes immediately
      setTimeout(() => {
        refreshUsers();
      }, 500);
    } catch (e: any) {
      console.error("Roster upload error:", e);
      const errorMessage = e.message || "Failed to upload roster";
      toast.error(errorMessage);
    } finally {
      setRosterUploading(false);
    }
  };

  // Function to fetch user borrowing status
  const fetchUserBorrowingStatus = useCallback(async (userId: string) => {
    try {
      // Use the borrow transactions API to get accurate data
      const response = await fetch(
        `/api/borrow-transactions?userId=${userId}&status=ACTIVE`
      );
      if (!response.ok) {
        throw new Error("Failed to fetch borrowing status");
      }

      const payload = await response.json();
      const transactions = Array.isArray(payload)
        ? payload
        : Array.isArray(payload.transactions)
        ? payload.transactions
        : [];
      const activeBorrows = transactions.filter((t: any) => !t.returnDate);
      const overdueBorrows = activeBorrows.filter(
        (t: any) => new Date(t.dueDate) < new Date()
      );

      // Calculate fine amount using KCMI rules
      const fineAmount = overdueBorrows.reduce(
        (total: number, transaction: any) => {
          const dueDate = new Date(transaction.dueDate);
          const today = new Date();
          const daysOverdue = Math.max(
            0,
            Math.ceil(
              (today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)
            )
          );

          let fine = 0;
          if (daysOverdue > 0) {
            if (daysOverdue === 1) {
              fine = 2; // Day 1: ₱2
            } else if (daysOverdue <= 25) {
              fine = 2 + (daysOverdue - 1); // ₱2 for first day + ₱1 for each additional day
            } else {
              const baseAmount = 25;
              const doubledAmount = baseAmount * 2;
              const additionalDays = daysOverdue - 25;
              const additionalAmount = additionalDays * 25;
              fine = doubledAmount + additionalAmount;
            }
          }
          return total + fine;
        },
        0
      );

      setUserBorrowingStatus({
        currentBorrows: activeBorrows.length,
        hasOverdue: overdueBorrows.length > 0,
        hasFines: fineAmount > 0,
        fineAmount: fineAmount,
      });
    } catch (error) {
      console.error("Error fetching borrowing status:", error);
      setUserBorrowingStatus(null);
    }
  }, []);

  // Photo approval functions
  const openPhotoApprovalDialog = (
    user: User,
    photoType: "studentPhoto" | "idPhoto",
    action: "approve" | "reject"
  ) => {
    setPhotoApprovalDialog({
      isOpen: true,
      user,
      photoType,
      action,
    });
    setRejectionReason("");
  };

  const closePhotoApprovalDialog = () => {
    setPhotoApprovalDialog({
      isOpen: false,
      user: null,
      photoType: null,
      action: null,
    });
    setRejectionReason("");
  };

  const handlePhotoApproval = async (
    userId: string,
    photoType: "studentPhoto" | "idPhoto",
    action: "approve" | "reject"
  ) => {
    if (!userId || !photoType || !action) {
      console.error("❌ Missing required parameters for photo approval:", {
        userId,
        photoType,
        action,
      });
      return;
    }

    console.log("📸 Starting photo approval:", {
      userId,
      photoType,
      action,
      librarianId: currentUser?.id,
    });

    setIsProcessingApproval(true);
    try {
      const requestBody = {
        photoType: photoType,
        action: action,
        rejectionReason:
          action === "reject" ? "Photo does not meet requirements" : undefined,
        librarianId: currentUser?.id,
      };

      console.log("📤 Sending photo approval request:", requestBody);

      const response = await fetch(`/api/users/${userId}/photo-approval`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      console.log("📥 Photo approval response status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Photo approval failed:", errorText);
        throw new Error(`Failed to process photo approval: ${errorText}`);
      }

      const data = await response.json();
      console.log("📥 Photo approval response data:", data);

      if (data.success) {
        toast.success(data.message);

        // Refresh users list
        await refreshUsers();

        // If account was activated, show success message
        if (data.accountActivated) {
          toast.success(
            `Account activated successfully! Welcome email sent to user`
          );
        }

        // Show success message
        const photoTypeName =
          photoType === "studentPhoto" ? "Student Photo" : "School ID Photo";
        const actionText = action === "approve" ? "approved" : "rejected";

        toast.success(`${photoTypeName} ${actionText}`, {
          description: `Email notification sent to user`,
          duration: 3000,
        });

        // Refresh users to update the UI
        await refreshUsers();

        // Close the view dialog if both photos are approved and account is activated
        if (data.accountActivated) {
          setIsViewDialogOpen(false);
          toast.success("Account activated!", {
            description: "User can now login and use the library system",
            duration: 4000,
          });
        }
      } else {
        throw new Error(data.error || "Failed to process photo approval");
      }
    } catch (error) {
      console.error("Photo approval error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to process photo approval"
      );
    } finally {
      setIsProcessingApproval(false);
    }
  };

  const fetchArchivedUsers = useCallback(async () => {
    try {
      const data = await safeFetch(`/api/users?type=${type}&status=INACTIVE`);
      setArchivedUsers(data);
    } catch (error) {
      console.error("Error fetching archived users:", error);
    }
  }, [type]);

  useEffect(() => {
    setUsers(initialUsers);
    setPendingUsers(initialPendingUsers);
    fetchArchivedUsers();
  }, [initialUsers, initialPendingUsers, fetchArchivedUsers]);

  // Ensure current librarian is always visible in the list
  useEffect(() => {
    if (
      type === "librarian" &&
      currentUser &&
      currentUser.role === "LIBRARIAN"
    ) {
      // Check if current user is in the users list
      const currentUserInList = users.find(
        (u) => u.email === currentUser.email
      );
      if (!currentUserInList) {
        console.log("Current librarian not found in users list, adding...");
        // Add current user to the list if not present
        setUsers((prev) => {
          const currentUserData = {
            id: currentUser.id || "current_user",
            firstName: currentUser.firstName || "",
            middleInitial: (currentUser as any).middleInitial || "",
            lastName: currentUser.lastName || "",
            email: currentUser.email || "",
            role: "LIBRARIAN" as const,
            status: "ACTIVE" as const,
            dateCreated: new Date().toISOString(),
            lastLogin:
              (currentUser as any).lastLogin || new Date().toISOString(),
            department: (currentUser as any).department || "",
            librarianRole:
              (currentUser as any).librarianRole || "Library Staff",
            currentBorrows: 0,
            maxBorrows: 20,
            hasOverdue: false,
            hasFines: false,
            fineAmount: 0,
          };
          return [currentUserData, ...prev];
        });
      }
    }
  }, [type, currentUser, users]);

  // Initialize form errors when component mounts
  useEffect(() => {
    setFormErrors({
      firstName: "",
      lastName: "",
      email: "",
      password: "",
    });
  }, []);

  // Ensure fresh data when viewing a user (fetch latest, including photos)
  const openViewDialogWithFreshData = async (user: User) => {
    try {
      setSelectedUser(user);
      setIsViewDialogOpen(true);
      const fresh = await safeFetch(`/api/users/${user.id}`);
      setSelectedUser(fresh);
      // Fetch borrowing status
      fetchUserBorrowingStatus(user.id);
    } catch (e) {
      console.error("Failed to fetch fresh user data:", e);
    }
  };

  const openPhotoZoom = (url: string, type: string) => {
    if (!url) {
      toast.error("Photo URL is not available");
      return;
    }

    console.log("Opening photo zoom:", { url, type });

    // Use the original URL for zoom (full size)
    // If it's already a Cloudinary URL, use it as is
    // If it's a public ID, build a full-size URL
    const zoomUrl = url.includes("cloudinary.com")
      ? url
      : buildImageUrl(url, {
          width: 800,
          height: 800,
          crop: "fit",
          quality: 90,
          format: "auto",
        });

    setZoomedPhoto({ url: zoomUrl, type });
    setIsPhotoZoomOpen(true);
  };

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
    // Enforce name validation: letters, spaces, hyphens, apostrophes only
    const sanitizeName = (input: string) =>
      input.replace(/[^A-Za-z\s'\-]/g, "");

    if (field === "firstName" || field === "lastName") {
      value = sanitizeName(value);
      value = toSentenceCase(value);
    }
    if (field === "middleInitial") {
      value = sanitizeName(value).toUpperCase().slice(0, 1);
    }
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: "" }));
    }

    // Real-time email validation for Gmail addresses
    if (field === "email" && value.includes("@")) {
      const [, domain] = value.split("@");
      const lowerDomain = (domain || "").toLowerCase();
      const isGmail =
        lowerDomain === "gmail.com" || lowerDomain === "googlemail.com";

      if (isGmail) {
        // Debounce the email validation
        if (emailValidationTimeout) {
          clearTimeout(emailValidationTimeout);
        }
        const timeout = setTimeout(async () => {
          try {
            const probeRes = await fetch("/api/email/probe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: value.trim() }),
            });
            const probe = await probeRes.json();
            if (!probeRes.ok || probe.deliverable === false) {
              const errorMessage =
                probe.message ||
                probe.error ||
                "This Gmail address cannot receive emails. Please check the address.";
              setFormErrors((prev) => ({
                ...prev,
                email: errorMessage,
              }));
            } else {
              setFormErrors((prev) => ({ ...prev, email: "" }));
            }
          } catch (e) {
            // Silently fail for real-time validation
          }
        }, 1000);
        setEmailValidationTimeout(timeout);
      }
    }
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
      idNumber: "",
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
    setFormErrors({
      firstName: "",
      lastName: "",
      email: "",
      password: "",
    });
    // Reset OTP state
    setOtp("");
    setOtpSent(false);
    setOtpVerified(false);
    setOtpError("");
  };

  const handleAdd = async () => {
    if (isActionLoading("add")) return;
    // Basic validation
    const errors: Record<string, string> = {};
    const nameRegex = /^[A-Za-z][A-Za-z'\-\s]*$/;
    if (!formData.firstName.trim()) errors.firstName = "First name is required";
    else if (!nameRegex.test(formData.firstName.trim()))
      errors.firstName = "Letters only (A-Z), spaces, hyphens, apostrophes";
    if (!formData.lastName.trim()) errors.lastName = "Last name is required";
    else if (!nameRegex.test(formData.lastName.trim()))
      errors.lastName = "Letters only (A-Z), spaces, hyphens, apostrophes";
    if (!formData.email.trim()) errors.email = "Email is required";
    if (!validateEmail(formData.email)) errors.email = "Invalid email format";
    if (!formData.password.trim()) errors.password = "Password is required";
    if (formData.password.length < 6)
      errors.password = "Password must be at least 6 characters";

    if (
      (type === "student" || type === "teacher") &&
      !formData.idNumber.trim()
    ) {
      errors.idNumber = "Student/Teacher ID is required";
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    // Pre-probe email deliverability for Gmail FIRST
    try {
      const probeRes = await fetch("/api/email/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email.trim() }),
      });
      const probe = await probeRes.json();
      if (!probeRes.ok || probe.deliverable === false) {
        const errorMessage =
          probe.message ||
          probe.error ||
          "We could not verify this Gmail address can receive email. Please confirm the address.";
        setEmailErrorDialog({
          isOpen: true,
          message: errorMessage,
        });
        return;
      }
    } catch (e) {
      console.error("Email probe failed:", e);
      setEmailErrorDialog({
        isOpen: true,
        message: "Email validation failed. Please try again.",
      });
      return;
    }

    // Check roster for enrollment status before creating user
    if (
      (type === "student" || type === "teacher") &&
      formData.idNumber.trim()
    ) {
      try {
        const rosterResponse = await fetch(
          `/api/roster/check?idNumber=${encodeURIComponent(
            formData.idNumber.trim().toUpperCase()
          )}`
        );
        if (rosterResponse.ok) {
          const rosterData = await rosterResponse.json();
          // Show dialog for BOTH found and not found cases
          setEnrollmentDialog({
            isOpen: true,
            idNumber: formData.idNumber.trim(),
            enrollmentStatus: rosterData.found
              ? rosterData.enrollmentStatus || "Found in Roster"
              : "Not Found in Roster",
            userData: { ...formData, type },
          });
          return; // Don't create yet, wait for dialog decision
        }
      } catch (e) {
        console.error("Roster check failed:", e);
        // Show dialog even if roster check fails
        setEnrollmentDialog({
          isOpen: true,
          idNumber: formData.idNumber.trim(),
          enrollmentStatus: "Roster Check Failed",
          userData: { ...formData, type },
        });
        return;
      }
    }

    // Proceed with user creation (for non-student/teacher or if no ID provided)
    await createUser();
  };

  // Send OTP function
  const sendOtp = async () => {
    if (!formData.email.trim()) {
      toast.error("Please enter an email address first");
      return;
    }

    if (!validateEmail(formData.email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    setSendingOtp(true);
    setOtpError("");
    try {
      const response = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send OTP");
      }

      setOtpSent(true);
      toast.success(`OTP sent to ${formData.email}. Please check your email.`);
    } catch (error: any) {
      console.error("Send OTP error:", error);
      setOtpError(error.message || "Failed to send OTP. Please try again.");
      toast.error(error.message || "Failed to send OTP. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  };

  // Verify OTP function
  const verifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      toast.error("Please enter a valid 6-digit OTP code");
      return;
    }

    setVerifyingOtp(true);
    setOtpError("");
    try {
      const response = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          otp: otp.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "OTP verification failed");
      }

      setOtpVerified(true);
      toast.success("Email verified successfully. You can now create the user.");
    } catch (error: any) {
      console.error("Verify OTP error:", error);
      setOtpError(error.message || "OTP verification failed. Please try again.");
      toast.error(error.message || "OTP verification failed. Please try again.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const createUser = async (rosterStatus?: string) => {
    // Check if email is verified for new users
    const existingUser = users.find((u) => u.email === formData.email.trim());
    if (!existingUser && !otpVerified) {
      toast.error("Please verify the email with OTP before creating the user");
      return;
    }

    startAction("add");
    try {
      const formDataToSend = new FormData();
      formDataToSend.append("firstName", formData.firstName);
      formDataToSend.append("middleInitial", formData.middleInitial);
      formDataToSend.append("lastName", formData.lastName);
      formDataToSend.append("email", formData.email);
      formDataToSend.append("password", formData.password);
      formDataToSend.append("status", formData.status);
      formDataToSend.append("role", type.toUpperCase());
      if (type === "student" || type === "teacher") {
        formDataToSend.append("idNumber", formData.idNumber);
        // Pass roster status to backend
        if (rosterStatus) {
          formDataToSend.append("rosterStatus", rosterStatus);
        }
      }

      if (type === "student") {
        formDataToSend.append("academicLevelType", formData.academicLevelType);
        formDataToSend.append("gradeLevel", formData.gradeLevel);
        formDataToSend.append("course", formData.course);
        if (formData.studentPhoto instanceof File) {
          formDataToSend.append("studentPhoto", formData.studentPhoto);
        }
        if (formData.idPhoto instanceof File) {
          formDataToSend.append("idPhoto", formData.idPhoto);
        }
      } else if (type === "teacher") {
        formDataToSend.append("department", formData.department);
      } else if (type === "librarian") {
        formDataToSend.append("librarianRole", formData.librarianRole);
      }

      const createdUser: User = await safeFetch("/api/users", {
        method: "POST",
        body: formDataToSend,
      });

      // If photos were provided, upload to Cloudinary then PATCH user with URLs
      if (type === "student" && createdUser?.id) {
        const uploads: Array<Promise<void>> = [];

        if (formData.studentPhoto instanceof File) {
          const fd = new FormData();
          fd.append("file", formData.studentPhoto);
          fd.append("type", "studentPhoto");
          fd.append("userId", createdUser.id);
          uploads.push(
            safeFetch("/api/upload", { method: "POST", body: fd })
              .then(async (r) => {
                const url = (r && (r.url || r.data?.url)) || "";
                await safeFetch(`/api/users/${createdUser.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ studentPhoto: url }),
                });
              })
              .catch((e) => {
                console.error("Student photo upload failed:", e);
                toast.error("Student photo upload failed");
              })
          );
        }

        if (formData.idPhoto instanceof File) {
          const fd = new FormData();
          fd.append("file", formData.idPhoto);
          fd.append("type", "idPhoto");
          fd.append("userId", createdUser.id);
          uploads.push(
            safeFetch("/api/upload", { method: "POST", body: fd })
              .then(async (r) => {
                const url = (r && (r.url || r.data?.url)) || "";
                await safeFetch(`/api/users/${createdUser.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ idPhoto: url }),
                });
              })
              .catch((e) => {
                console.error("ID photo upload failed:", e);
                toast.error("ID photo upload failed");
              })
          );
        }

        if (uploads.length) {
          await Promise.all(uploads);
        }
      }

      // Add the created user to the local state immediately
      if (createdUser) {
        // Fetch the full user data to ensure we have all fields
        try {
          const fullUser = await safeFetch(`/api/users/${createdUser.id}`);
          // Add to users list if status is ACTIVE, otherwise add to pending
          if (fullUser.status === "ACTIVE") {
            setUsers((prev) => {
              // Check if user already exists to avoid duplicates
              const exists = prev.find((u) => u.id === fullUser.id);
              if (exists) return prev;
              return [fullUser, ...prev];
            });
          } else if (fullUser.status === "PENDING") {
            setPendingUsers((prev) => {
              // Check if user already exists to avoid duplicates
              const exists = prev.find((u) => u.id === fullUser.id);
              if (exists) return prev;
              return [fullUser, ...prev];
            });
          }
        } catch (err) {
          console.error("Error fetching full user data:", err);
        }
      }

      toast.success(
        `${
          type.charAt(0).toUpperCase() + type.slice(1)
        } account created successfully`
      );
      setIsAddDialogOpen(false);
      resetForm();
      // Refresh users to ensure consistency
      await refreshUsers();
    } catch (error: any) {
      console.error("Error creating user:", error);
      
      // Check if it's a 409 error (email already exists)
      const errorMessage = error?.message || "";
      let parsedError: any = {};
      let isEmailExistsError = false;
      
      // Check if error message contains status 409 or email exists message
      if (errorMessage.includes("409") || 
          errorMessage.includes("User with this email already exists") || 
          errorMessage.includes("email already exists")) {
        isEmailExistsError = true;
      }
      
      // Try to parse the error message as JSON
      try {
        parsedError = JSON.parse(errorMessage);
        if (parsedError?.error?.includes("email already exists") || 
            parsedError?.error?.includes("User with this email already exists")) {
          isEmailExistsError = true;
        }
      } catch {
        // If not JSON, check if the message contains the error text
        if (errorMessage.includes("User with this email already exists") || 
            errorMessage.includes("email already exists")) {
          isEmailExistsError = true;
        }
      }
      
      // Check if error is about email already existing
      if (isEmailExistsError) {
        // Show proper error dialog
        setEmailErrorDialog({
          isOpen: true,
          message: "This email address is already registered. Please use a different email address and verify it again.",
        });
        // Reset OTP verification so user can verify new email
        setOtpVerified(false);
        setOtpError("");
        setOtpSent(false);
        // Clear OTP input
        setOtp("");
        // Keep the form open so user can change email
        // Don't close the dialog
      } else {
        // For other errors, show generic toast
        const errorText = parsedError?.error || errorMessage || "Failed to create account";
        toast.error(errorText);
      }
    } finally {
      endAction("add");
    }
  };

  // Handle edit user
  const handleEdit = (user: User) => {
    setSelectedUser(user);

    // Determine the user type from the user's role
    const userType = user.role.toLowerCase();

    setFormData({
      firstName: user.firstName || "",
      middleInitial: user.middleInitial || "",
      lastName: user.lastName || "",
      email: user.email || "",
      password: "",
      idNumber: user.idNumber || "",
      status: user.status || "ACTIVE",
      academicLevelType: user.academicLevelType || "",
      gradeLevel: user.gradeLevel || "",
      course: user.course || "",
      department: user.department || "",
      librarianRole: user.librarianRole || "",
      studentPhoto: user.studentPhoto || null,
      idPhoto: user.idPhoto || null,
      qrCode: user.qrCode || "",
    });

    console.log("Editing user:", user);
    console.log("Form data set to:", {
      firstName: user.firstName,
      middleInitial: user.middleInitial,
      lastName: user.lastName,
      email: user.email,
      status: user.status,
      academicLevelType: user.academicLevelType,
      gradeLevel: user.gradeLevel,
      course: user.course,
      department: user.department,
      librarianRole: user.librarianRole,
      studentPhoto: user.studentPhoto,
      idPhoto: user.idPhoto,
    });

    setIsEditDialogOpen(true);
  };

  // Handle update user
  const handleUpdate = async () => {
    if (!selectedUser) return;

    const errors: Record<string, string> = {};
    if (!formData.firstName.trim()) errors.firstName = "First name is required";
    if (!formData.lastName.trim()) errors.lastName = "Last name is required";
    if (!formData.email.trim()) errors.email = "Email is required";
    if (!validateEmail(formData.email)) errors.email = "Invalid email format";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    // Ask for confirmation before update; actual update happens in confirm handler
    setConfirmAction("update");
    setConfirmUser(selectedUser);
  };

  // Handle update user after confirmation
  const handleUpdateConfirmed = async () => {
    if (!selectedUser) return;
    if (isActionLoading("update")) return;
    startAction("update");

    try {
      const updateData = {
        firstName: formData.firstName,
        middleInitial: formData.middleInitial,
        lastName: formData.lastName,
        email: formData.email,
        status: formData.status,
        academicLevelType: formData.academicLevelType || null,
        gradeLevel: formData.gradeLevel || null,
        course: formData.course || null,
        department: formData.department || null,
        librarianRole: formData.librarianRole || null,
      };

      await safeFetch(`/api/users/${selectedUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
      });

      setIsEditDialogOpen(false);
      toast.success(
        `${selectedUser.firstName} ${selectedUser.lastName} updated successfully`,
        {
          description: "Account information has been updated",
          duration: 3000,
        }
      );
      refreshUsers();
    } catch (error) {
      console.error("Error updating user:", error);
      toast.error("Failed to update user");
    } finally {
      endAction("update");
    }
  };

  // Handle approve user (for pending registrations)
  const handleApproveUser = async (user: User) => {
    if (isActionLoading(`approve_${user.id}`)) return;

    // Show confirmation dialog first
    setConfirmAction("approve");
    setConfirmUser(user);
  };

  // Handle approve user after confirmation
  const handleApproveConfirmed = async () => {
    if (!confirmUser) return;
    if (isActionLoading(`approve_${confirmUser.id}`)) return;
    startAction(`approve_${confirmUser.id}`);
    try {
      await safeFetch(`/api/users/${confirmUser.id}/approve`, {
        method: "POST",
      });
      setIsViewDialogOpen(false);
      setConfirmAction(null);
      setConfirmUser(null);
      toast.success(
        `${confirmUser.firstName} ${confirmUser.lastName} approved`,
        {
          description: `They can now login on mobile. Email sent to ${confirmUser.email}`,
          duration: 4000,
        }
      );
      refreshUsers();
    } catch (error) {
      console.error("Error approving user:", error);
      toast.error("Failed to approve user");
    } finally {
      endAction(`approve_${confirmUser.id}`);
    }
  };

  // Handle reject user (for pending registrations)
  const handleRejectUser = async (user: User, note?: string) => {
    if (isActionLoading(`reject_${user.id}`)) return;

    // Show confirmation dialog first
    setConfirmAction("reject");
    setConfirmUser(user);
    setRejectionNote(note || "");
  };

  // Handle reject user after confirmation
  const handleRejectConfirmed = async () => {
    if (!confirmUser) return;
    if (isActionLoading(`reject_${confirmUser.id}`)) return;
    startAction(`reject_${confirmUser.id}`);
    try {
      await safeFetch(`/api/users/${confirmUser.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rejectionReason: rejectionNote || "No reason provided",
        }),
      });
      setIsViewDialogOpen(false);
      setConfirmAction(null);
      setConfirmUser(null);
      toast.success(
        `${confirmUser.firstName} ${confirmUser.lastName} rejected`,
        {
          description: `User account deleted. Email notification sent.`,
          duration: 3000,
        }
      );
      refreshUsers();
      setRejectionNote(""); // Clear the rejection note
    } catch (error) {
      console.error("Error rejecting user:", error);
      toast.error("Failed to reject user");
    } finally {
      endAction(`reject_${confirmUser.id}`);
    }
  };

  // Bulk operations for pending users
  const handleSelectAllPending = (checked: boolean) => {
    if (checked) {
      setSelectedPendingUsers(
        new Set(pendingUsersPagination.paginatedData.map((user) => user.id))
      );
    } else {
      setSelectedPendingUsers(new Set());
    }
  };

  const handlePendingUserSelection = (userId: string, checked: boolean) => {
    setSelectedPendingUsers((prev) => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(userId);
      } else {
        newSet.delete(userId);
      }
      return newSet;
    });
  };

  const handleBulkApprovePending = async () => {
    if (selectedPendingUsers.size === 0) {
      toast.error("Please select users to approve");
      return;
    }

    try {
      setIsBulkApprovingPending(true);

      const approvalPromises = Array.from(selectedPendingUsers).map(
        async (userId) => {
          const response = await safeFetch(`/api/users/${userId}/approve`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
          });
          return response.ok;
        }
      );

      const results = await Promise.all(approvalPromises);
      const successCount = results.filter(Boolean).length;

      if (successCount === selectedPendingUsers.size) {
        toast.success(`Successfully approved ${successCount} users`);
      } else {
        toast.warning(
          `Approved ${successCount} out of ${selectedPendingUsers.size} users`
        );
      }

      refreshUsers();
      setSelectedPendingUsers(new Set());
    } catch (error) {
      console.error("Error in bulk approval:", error);
      toast.error("Failed to approve users");
    } finally {
      setIsBulkApprovingPending(false);
    }
  };

  const handleBulkRejectPending = async () => {
    if (selectedPendingUsers.size === 0) {
      toast.error("Please select users to reject");
      return;
    }

    if (!bulkRejectionReason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    try {
      setIsBulkRejectingPending(true);

      const rejectionPromises = Array.from(selectedPendingUsers).map(
        async (userId) => {
          const response = await safeFetch(`/api/users/${userId}/reject`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              rejectionReason: bulkRejectionReason,
            }),
          });
          return response.ok;
        }
      );

      const results = await Promise.all(rejectionPromises);
      const successCount = results.filter(Boolean).length;

      if (successCount === selectedPendingUsers.size) {
        toast.success(`Successfully rejected ${successCount} users`);
      } else {
        toast.warning(
          `Rejected ${successCount} out of ${selectedPendingUsers.size} users`
        );
      }

      refreshUsers();
      setSelectedPendingUsers(new Set());
      setBulkRejectionReason("");
      setIsBulkRejectDialogOpen(false);
    } catch (error) {
      console.error("Error in bulk rejection:", error);
      toast.error("Failed to reject users");
    } finally {
      setIsBulkRejectingPending(false);
    }
  };

  // Handle activate user (for archived users)
  const handleActivateUser = async (user: User) => {
    if (isActionLoading(`activate_${user.id}`)) return;
    startAction(`activate_${user.id}`);
    try {
      await safeFetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ACTIVE" }),
      });
      toast.success(`${user.firstName} ${user.lastName} has been reactivated`);
      refreshUsers();
      fetchArchivedUsers();
    } catch (error) {
      console.error("Error activating user:", error);
      toast.error("Failed to activate user");
    } finally {
      endAction(`activate_${user.id}`);
    }
  };

  // Handle permanent delete user
  const handlePermanentDelete = async (user: User) => {
    if (isActionLoading(`permadelete_${user.id}`)) return;
    startAction(`permadelete_${user.id}`);
    try {
      await safeFetch(`/api/users/${user.id}/permanent-delete`, {
        method: "DELETE",
      });
      toast.success(
        `${user.firstName} ${user.lastName} has been permanently deleted`
      );
      refreshUsers();
      fetchArchivedUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
      toast.error("Failed to delete user");
    } finally {
      endAction(`permadelete_${user.id}`);
    }
  };

  // Handle deactivate user
  const handleDeactivateUser = async (
    user: User,
    reason: string,
    notes: string
  ) => {
    if (isActionLoading(`deactivate_${user.id}`)) return;
    startAction(`deactivate_${user.id}`);
    try {
      await safeFetch(`/api/users/${user.id}/deactivate`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          deactivationReason: reason,
          deactivationNotes: notes,
        }),
      });
      setIsViewDialogOpen(false);
      toast.success("User deactivated and moved to archive", {
        duration: 3000,
      });
      refreshUsers();
    } catch (error) {
      console.error("Error deactivating user:", error);
      toast.error("Failed to deactivate user");
    } finally {
      endAction(`deactivate_${user.id}`);
    }
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && user.status === "ACTIVE") ||
      (statusFilter === "inactive" && user.status === "INACTIVE");

    let matchesFilter = true;

    if (type === "student") {
      // For students, filter by academic level
      matchesFilter =
        academicLevelFilter === "all" ||
        (academicLevelFilter === "elementary" &&
          user.academicLevelType === "elementary") ||
        (academicLevelFilter === "highschool" &&
          user.academicLevelType === "highschool") ||
        (academicLevelFilter === "seniorhigh" &&
          user.academicLevelType === "seniorhigh") ||
        (academicLevelFilter === "college" &&
          user.academicLevelType === "college");
    } else if (type === "teacher") {
      // For teachers, filter by department
      matchesFilter =
        academicLevelFilter === "all" ||
        user.department === academicLevelFilter;
    } else if (type === "librarian") {
      // For librarians, filter by role
      matchesFilter =
        academicLevelFilter === "all" ||
        user.librarianRole === academicLevelFilter;
    }

    return matchesSearch && matchesStatus && matchesFilter;
  });

  const filteredPendingUsers = pendingUsers.filter(
    (user) =>
      user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredArchivedUsers = archivedUsers.filter((user) => {
    const matchesSearch =
      user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDateFilter =
      !archiveDateFilter || user.deactivationDate?.includes(archiveDateFilter);

    return matchesSearch && matchesDateFilter;
  });

  // Pagination hooks for each tab
  const activeUsersPagination = usePagination({
    data: filteredUsers,
    itemsPerPage,
  });

  const pendingUsersPagination = usePagination({
    data: filteredPendingUsers,
    itemsPerPage,
  });

  const archivedUsersPagination = usePagination({
    data: filteredArchivedUsers,
    itemsPerPage,
  });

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
        <div className="flex gap-3">
          {/* My Profile Button for Librarians */}
          {type === "librarian" &&
            currentUser &&
            currentUser.role === "LIBRARIAN" && (
              <Button
                variant="outline"
                onClick={() => {
                  // Find current user in the users list and open edit dialog
                  const currentUserData = users.find(
                    (u) => u.email === currentUser.email
                  );
                  if (currentUserData) {
                    handleEdit(currentUserData);
                  } else {
                    toast.error("Could not find your profile data");
                  }
                }}
                className="border-blue-600 text-blue-600 hover:bg-blue-50"
              >
                <UserCheck className="w-4 h-4 mr-2" />
                My Profile
              </Button>
            )}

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
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input
                      id="firstName"
                      placeholder="First name"
                      value={formData.firstName}
                      onChange={(e) =>
                        handleInputChange("firstName", e.target.value)
                      }
                      className={
                        formErrors.firstName
                          ? "border-red-500 focus:border-red-500"
                          : ""
                      }
                    />
                    {formErrors.firstName && (
                      <p className="text-sm text-red-600 mt-1">
                        {formErrors.firstName}
                      </p>
                    )}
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
                    <Label htmlFor="lastName">Last Name *</Label>
                    <Input
                      id="lastName"
                      placeholder="Last name"
                      value={formData.lastName}
                      onChange={(e) =>
                        handleInputChange("lastName", e.target.value)
                      }
                      className={
                        formErrors.lastName
                          ? "border-red-500 focus:border-red-500"
                          : ""
                      }
                    />
                    {formErrors.lastName && (
                      <p className="text-sm text-red-600 mt-1">
                        {formErrors.lastName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter email address (e.g., user@example.com)"
                    value={formData.email}
                    onChange={(e) => {
                      handleInputChange("email", e.target.value);
                      // Reset OTP state when email changes
                      if (otpSent || otpVerified) {
                        setOtpSent(false);
                        setOtpVerified(false);
                        setOtp("");
                        setOtpError("");
                      }
                    }}
                    disabled={otpVerified}
                    className={
                      formErrors.email
                        ? "border-red-500 focus:border-red-500"
                        : ""
                    }
                  />
                  {formErrors.email && (
                    <p className="text-sm text-red-600 mt-1">
                      {formErrors.email}
                    </p>
                  )}
                </div>

                {/* OTP Verification Section */}
                {!otpVerified && (
                  <div className="grid gap-2 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <Label htmlFor="otp">Email Verification (OTP)</Label>
                    <div className="flex gap-2">
                      <Input
                        id="otp"
                        type="text"
                        placeholder="Enter 6-digit code"
                        value={otp}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, "").slice(0, 6);
                          setOtp(value);
                          setOtpError("");
                        }}
                        maxLength={6}
                        className="flex-1"
                        disabled={!otpSent}
                      />
                      {!otpSent ? (
                        <Button
                          type="button"
                          onClick={sendOtp}
                          disabled={sendingOtp || !formData.email.trim() || !validateEmail(formData.email)}
                          variant="outline"
                        >
                          {sendingOtp ? "Sending..." : "Send OTP"}
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          onClick={verifyOtp}
                          disabled={verifyingOtp || !otp || otp.length !== 6}
                          variant="default"
                        >
                          {verifyingOtp ? "Verifying..." : "Verify"}
                        </Button>
                      )}
                    </div>
                    {otpSent && !otpVerified && (
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-xs text-gray-600">
                          OTP sent to {formData.email}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={sendOtp}
                          disabled={sendingOtp}
                          className="text-xs h-auto p-1"
                        >
                          {sendingOtp ? "Resending..." : "Resend OTP"}
                        </Button>
                      </div>
                    )}
                    {otpError && (
                      <p className="text-sm text-red-600 mt-1">{otpError}</p>
                    )}
                    {otpVerified && (
                      <p className="text-sm text-green-600 mt-1">
                        ✓ Email verified successfully
                      </p>
                    )}
                  </div>
                )}

                {otpVerified && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-700">
                      ✓ Email verified: {formData.email}
                    </p>
                  </div>
                )}

                <div className="grid gap-2">
                  <Label htmlFor="password">Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter password (min. 6 characters)"
                    value={formData.password}
                    onChange={(e) =>
                      handleInputChange("password", e.target.value)
                    }
                    className={
                      formErrors.password
                        ? "border-red-500 focus:border-red-500"
                        : ""
                    }
                  />
                  {formErrors.password && (
                    <p className="text-sm text-red-600 mt-1">
                      {formErrors.password}
                    </p>
                  )}
                </div>

                {/* Status is auto-set: Web creation = ACTIVE, Mobile = PENDING */}

                {type === "student" && (
                  <>
                    <div className="grid gap-2">
                      <Label htmlFor="academicLevelType">Academic Level</Label>
                      <Select
                        value={formData.academicLevelType}
                        onValueChange={(value) =>
                          handleInputChange("academicLevelType", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select academic level" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="elementary">Elementary</SelectItem>
                          <SelectItem value="highschool">
                            Junior High School
                          </SelectItem>
                          <SelectItem value="seniorhigh">
                            Senior High School
                          </SelectItem>
                          <SelectItem value="college">College</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {formData.academicLevelType === "elementary" && (
                      <div className="grid gap-2">
                        <Label htmlFor="gradeLevel">Grade Level</Label>
                        <Select
                          value={formData.gradeLevel}
                          onValueChange={(value) =>
                            handleInputChange("gradeLevel", value)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select grade level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Grade 1">Grade 1</SelectItem>
                            <SelectItem value="Grade 2">Grade 2</SelectItem>
                            <SelectItem value="Grade 3">Grade 3</SelectItem>
                            <SelectItem value="Grade 4">Grade 4</SelectItem>
                            <SelectItem value="Grade 5">Grade 5</SelectItem>
                            <SelectItem value="Grade 6">Grade 6</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {formData.academicLevelType === "highschool" && (
                      <div className="grid gap-2">
                        <Label htmlFor="gradeLevel">Grade Level</Label>
                        <Select
                          value={formData.gradeLevel}
                          onValueChange={(value) =>
                            handleInputChange("gradeLevel", value)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select grade level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Grade 7">Grade 7</SelectItem>
                            <SelectItem value="Grade 8">Grade 8</SelectItem>
                            <SelectItem value="Grade 9">Grade 9</SelectItem>
                            <SelectItem value="Grade 10">Grade 10</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {formData.academicLevelType === "seniorhigh" && (
                      <>
                        <div className="grid gap-2">
                          <Label htmlFor="gradeLevel">Grade Level</Label>
                          <Select
                            value={formData.gradeLevel}
                            onValueChange={(value) =>
                              handleInputChange("gradeLevel", value)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select grade level" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Grade 11">Grade 11</SelectItem>
                              <SelectItem value="Grade 12">Grade 12</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </>
                    )}

                    {formData.academicLevelType === "college" && (
                      <div className="grid gap-2">
                        <Label htmlFor="course">Course</Label>
                        <Input
                          id="course"
                          placeholder="Enter course (e.g., Bachelor of Science in Computer Science)"
                          value={formData.course}
                          onChange={(e) =>
                            handleInputChange("course", e.target.value)
                          }
                        />
                      </div>
                    )}
                  </>
                )}

                {type === "teacher" && (
                  <div className="grid gap-2">
                    <Label htmlFor="department">Department</Label>
                    <Select
                      value={formData.department}
                      onValueChange={(value) =>
                        handleInputChange("department", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Elementary Department">
                          Elementary Department
                        </SelectItem>
                        <SelectItem value="High School Department">
                          High School Department
                        </SelectItem>
                        <SelectItem value="College of Education - BEED">
                          College of Education - BEED
                        </SelectItem>
                        <SelectItem value="College of Education - BSED">
                          College of Education - BSED
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {type === "librarian" && (
                  <div className="grid gap-2">
                    <Label htmlFor="librarianRole">Role</Label>
                    <Select
                      value={formData.librarianRole}
                      onValueChange={(value) =>
                        handleInputChange("librarianRole", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select librarian role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Main Librarian">
                          Main Librarian
                        </SelectItem>
                        <SelectItem value="Assistant Librarian">
                          Assistant Librarian
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {type === "student" || type === "teacher" ? (
                  <div className="grid gap-2">
                    <Label htmlFor="idNumber">ID Number</Label>
                    <Input
                      id="idNumber"
                      placeholder={
                        type === "student"
                          ? "Enter Student ID"
                          : "Enter Teacher ID"
                      }
                      value={formData.idNumber}
                      onChange={(e) =>
                        handleInputChange("idNumber", e.target.value)
                      }
                    />
                  </div>
                ) : null}

                {/* Photo Upload Section */}
                {type === "student" && (
                  <>
                    <div className="grid gap-2">
                      <Label>2x2 Photo</Label>
                      <div className="flex items-center space-x-4">
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            handleFileChange("studentPhoto", file);
                          }}
                          className="flex-1"
                        />
                        {formData.studentPhoto && (
                          <div className="w-16 h-16 border rounded-lg overflow-hidden">
                            <img
                              src={
                                formData.studentPhoto instanceof File
                                  ? URL.createObjectURL(formData.studentPhoto)
                                  : formData.studentPhoto
                              }
                              alt="2x2 Photo"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-2">
                      <Label>ID Photo</Label>
                      <div className="flex items-center space-x-4">
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            handleFileChange("idPhoto", file);
                          }}
                          className="flex-1"
                        />
                        {formData.idPhoto && (
                          <div className="w-16 h-16 border rounded-lg overflow-hidden">
                            <img
                              src={
                                formData.idPhoto instanceof File
                                  ? URL.createObjectURL(formData.idPhoto)
                                  : formData.idPhoto
                              }
                              alt="ID Photo"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
              <DialogFooter>
                <Button onClick={handleAdd} disabled={isActionLoading("add")}>
                  {isActionLoading("add") ? (
                    <span className="inline-flex items-center">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </span>
                  ) : (
                    "Create Account"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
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
              <>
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
                {type === "student" && (
                  <Select
                    value={academicLevelFilter}
                    onValueChange={setAcademicLevelFilter}
                  >
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Filter by academic level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Academic Levels</SelectItem>
                      <SelectItem value="elementary">Elementary</SelectItem>
                      <SelectItem value="highschool">
                        Junior High School
                      </SelectItem>
                      <SelectItem value="seniorhigh">
                        Senior High School
                      </SelectItem>
                      <SelectItem value="college">College</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                {type === "teacher" && (
                  <Select
                    value={academicLevelFilter}
                    onValueChange={setAcademicLevelFilter}
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Filter by department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Departments</SelectItem>
                      <SelectItem value="Elementary Department">
                        Elementary Department
                      </SelectItem>
                      <SelectItem value="High School Department">
                        High School Department
                      </SelectItem>
                      <SelectItem value="College of Education - BEED">
                        College of Education - BEED
                      </SelectItem>
                      <SelectItem value="College of Education - BSED">
                        College of Education - BSED
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
                {type === "librarian" && (
                  <Select
                    value={academicLevelFilter}
                    onValueChange={setAcademicLevelFilter}
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Filter by role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="Main Librarian">
                        Main Librarian
                      </SelectItem>
                      <SelectItem value="Assistant Librarian">
                        Assistant Librarian
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tabs for Active Users, Pending Registrations, and Archive */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="active">
            Borrowers ({activeUsersPagination.totalItems})
          </TabsTrigger>
          {type !== "librarian" && (
            <TabsTrigger value="pending">
              Pending Registrations ({pendingUsersPagination.totalItems})
            </TabsTrigger>
          )}
          <TabsTrigger value="archive">
            Archive ({archivedUsersPagination.totalItems})
          </TabsTrigger>
        </TabsList>

        {/* Active Users Tab */}
        <TabsContent value="active">
          <div className="bg-white rounded-lg shadow">
            {activeUsersPagination.totalItems === 0 ? (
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
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-32">ID</TableHead>
                      <TableHead className="w-40">Name</TableHead>
                      <TableHead className="w-48">Email</TableHead>
                      <TableHead className="w-32">
                        {type === "student"
                          ? "Academic"
                          : type === "teacher"
                          ? "Department"
                          : "Role"}
                      </TableHead>
                      <TableHead className="w-20">Status</TableHead>
                      <TableHead className="w-24">Borrows</TableHead>
                      {type === "student" && (
                        <TableHead className="w-20">QR</TableHead>
                      )}
                      <TableHead className="w-28">Created</TableHead>
                      <TableHead className="w-32">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeUsersPagination.paginatedData.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-mono text-sm">
                          <button
                            className="underline text-blue-600 hover:text-blue-800"
                            onClick={() =>
                              setShowIdMap((m) => ({
                                ...m,
                                [user.id]: !m[user.id],
                              }))
                            }
                            title={showIdMap[user.id] ? "Hide ID" : "Show ID"}
                          >
                            {showIdMap[user.id] ? user.id : maskUserId(user.id)}
                          </button>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {user.firstName} {user.middleInitial}{" "}
                              {user.lastName}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <button
                            className="underline text-blue-600 hover:text-blue-800"
                            onClick={() =>
                              setShowEmailMap((m) => ({
                                ...m,
                                [user.id]: !m[user.id],
                              }))
                            }
                            title={
                              showEmailMap[user.id]
                                ? "Hide email"
                                : "Show email"
                            }
                          >
                            {showEmailMap[user.id]
                              ? user.email
                              : maskEmail(user.email)}
                          </button>
                        </TableCell>
                        <TableCell>
                          {type === "student"
                            ? user.academicLevelType
                              ? `${toSentenceCase(user.academicLevelType)} - ${
                                  user.gradeLevel || user.course
                                }`
                              : "N/A"
                            : type === "teacher"
                            ? user.department || "N/A"
                            : user.librarianRole || "N/A"}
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
                            {user.status === "ACTIVE"
                              ? "Active"
                              : user.status === "PENDING"
                              ? "Pending"
                              : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-center">
                            <div className="font-medium">
                              {user.currentBorrows || 0}
                            </div>
                            <div className="text-xs text-gray-500">
                              / {user.maxBorrows || 0}
                            </div>
                          </div>
                        </TableCell>
                        {type === "student" && (
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedUser(user);
                                setIsQRDialogOpen(true);
                              }}
                            >
                              <QrCode className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        )}
                        <TableCell className="text-sm text-gray-500">
                          {new Date(user.dateCreated).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openViewDialogWithFreshData(user)}
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Pagination Controls for Active Users */}
            {activeUsersPagination.totalItems > 0 && (
              <div className="border-t border-gray-200 bg-gray-50 px-6">
                <PaginationControls
                  currentPage={activeUsersPagination.currentPage}
                  totalPages={activeUsersPagination.totalPages}
                  totalItems={activeUsersPagination.totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={activeUsersPagination.goToPage}
                  onItemsPerPageChange={setItemsPerPage}
                  showItemsPerPageSelector={true}
                  className="py-4"
                />
              </div>
            )}
          </div>
        </TabsContent>

        {/* Enhanced Pending Registrations Tab - Only for Students and Teachers */}
        {type !== "librarian" && (
          <TabsContent value="pending">
            <div className="bg-white rounded-lg shadow">
              {/* Quick Actions Bar */}
              {pendingUsersPagination.totalItems > 0 && (
                <div className="p-4 border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={
                            selectedPendingUsers.size ===
                              pendingUsersPagination.totalItems &&
                            pendingUsersPagination.totalItems > 0
                          }
                          onCheckedChange={handleSelectAllPending}
                        />
                        <span className="text-sm font-medium text-gray-700">
                          Select All ({selectedPendingUsers.size}/
                          {pendingUsersPagination.totalItems})
                        </span>
                      </div>

                      {selectedPendingUsers.size > 0 && (
                        <div className="flex items-center space-x-2">
                          <Button
                            onClick={handleBulkApprovePending}
                            disabled={isBulkApprovingPending}
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                          >
                            {isBulkApprovingPending ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <CheckCircle className="w-4 h-4 mr-2" />
                            )}
                            Approve Selected ({selectedPendingUsers.size})
                          </Button>

                          <AlertDialog
                            open={isBulkRejectDialogOpen}
                            onOpenChange={setIsBulkRejectDialogOpen}
                          >
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="destructive"
                                size="sm"
                                disabled={isBulkRejectingPending}
                              >
                                {isBulkRejectingPending ? (
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                  <XCircle className="w-4 h-4 mr-2" />
                                )}
                                Reject Selected ({selectedPendingUsers.size})
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Reject Selected Users
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Please provide a reason for rejecting{" "}
                                  {selectedPendingUsers.size} user(s).
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <div className="py-4">
                                <Label htmlFor="bulk-rejection-reason">
                                  Rejection Reason
                                </Label>
                                <Textarea
                                  id="bulk-rejection-reason"
                                  placeholder="Enter reason for rejection..."
                                  value={bulkRejectionReason}
                                  onChange={(e) =>
                                    setBulkRejectionReason(e.target.value)
                                  }
                                  className="mt-2"
                                />
                              </div>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={handleBulkRejectPending}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  Reject Users
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      )}
                    </div>

                    {/* Roster Upload inside User Management */}
                    <div className="mt-4 flex items-center space-x-3">
                      <label className="text-sm font-medium text-gray-700">
                        Upload school roster (Excel):
                      </label>
                      <input
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          if (file) {
                            handleRosterUpload(file);
                          }
                          // allow selecting the same file again later
                          e.currentTarget.value = "";
                        }}
                        disabled={rosterUploading}
                        className="text-sm"
                      />
                      {rosterUploading && (
                        <span className="text-sm text-gray-500">
                          Uploading...
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {pendingUsersPagination.totalItems === 0 ? (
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
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={
                              selectedPendingUsers.size ===
                                filteredPendingUsers.length &&
                              filteredPendingUsers.length > 0
                            }
                            onCheckedChange={handleSelectAllPending}
                          />
                        </TableHead>
                        <TableHead className="w-32">ID</TableHead>
                        <TableHead className="w-40">Name</TableHead>
                        <TableHead className="w-48">Email</TableHead>
                        <TableHead className="w-32">
                          {type === "student"
                            ? "Academic"
                            : type === "teacher"
                            ? "Department"
                            : "Role"}
                        </TableHead>
                        <TableHead className="w-28">Created</TableHead>
                        <TableHead className="w-40">Roster Match</TableHead>
                        <TableHead className="w-48">Photos Preview</TableHead>
                        <TableHead className="w-32">Quick Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingUsersPagination.paginatedData.map((user) => (
                        <TableRow key={user.id} className="hover:bg-gray-50">
                          <TableCell>
                            <Checkbox
                              checked={selectedPendingUsers.has(user.id)}
                              onCheckedChange={(checked) =>
                                handlePendingUserSelection(
                                  user.id,
                                  checked as boolean
                                )
                              }
                            />
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {maskUserId(user.id)}
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">
                                {user.firstName} {user.middleInitial}{" "}
                                {user.lastName}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{maskEmail(user.email)}</TableCell>
                          <TableCell>
                            {type === "student"
                              ? user.academicLevelType
                                ? `${toSentenceCase(
                                    user.academicLevelType
                                  )} - ${user.gradeLevel || user.course}`
                                : "N/A"
                              : type === "teacher"
                              ? user.department || "N/A"
                              : user.librarianRole || "N/A"}
                          </TableCell>
                          <TableCell className="text-sm text-gray-500">
                            {new Date(user.dateCreated).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            {/* Roster match indicator */}
                            <div className="flex items-center space-x-2">
                              {typeof user.rosterMatched === "boolean" ? (
                                user.rosterMatched ? (
                                  <Badge className="bg-green-100 text-green-800 border border-green-300">
                                    Found
                                    {user.rosterEnrollmentStatus
                                      ? ` • ${user.rosterEnrollmentStatus}`
                                      : ""}
                                  </Badge>
                                ) : (
                                  <Badge className="bg-red-100 text-red-800 border border-red-300">
                                    Not found
                                  </Badge>
                                )
                              ) : (
                                <Badge className="bg-gray-100 text-gray-700 border border-gray-200">
                                  Unknown
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-3">
                              {/* Student Photo Thumbnail */}
                              {user.studentPhoto ? (
                                <div
                                  className="relative group cursor-pointer p-1 rounded-lg hover:bg-blue-50 transition-colors"
                                  onClick={() =>
                                    openPhotoZoom(
                                      user.studentPhoto!,
                                      "Student Photo (2x2)"
                                    )
                                  }
                                  title="Click to view full-size student photo"
                                >
                                  <img
                                    src={buildThumbnailUrl(
                                      user.studentPhoto,
                                      60
                                    )}
                                    alt="Student Photo"
                                    className="w-14 h-14 object-cover rounded border hover:ring-2 hover:ring-blue-500 transition-all"
                                    onError={(e) => {
                                      const target =
                                        e.target as HTMLImageElement;
                                      // Use Cloudinary's built-in placeholder
                                      target.src = `https://via.placeholder.com/60x60/cccccc/666666?text=No+Photo`;
                                    }}
                                  />
                                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                                    <Camera className="w-2 h-2 text-white" />
                                  </div>
                                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all rounded border flex items-center justify-center">
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white bg-opacity-90 px-2 py-1 rounded text-xs font-medium text-gray-800">
                                      Click to zoom
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="w-14 h-14 bg-gray-200 rounded border flex items-center justify-center">
                                  <Camera className="w-4 h-4 text-gray-400" />
                                </div>
                              )}

                              {/* ID Photo Thumbnail */}
                              {user.idPhoto ? (
                                <div
                                  className="relative group cursor-pointer p-1 rounded-lg hover:bg-blue-50 transition-colors"
                                  onClick={() =>
                                    openPhotoZoom(user.idPhoto!, "ID Photo")
                                  }
                                  title="Click to view full-size ID photo"
                                >
                                  <img
                                    src={buildThumbnailUrl(user.idPhoto, 60)}
                                    alt="ID Photo"
                                    className="w-14 h-14 object-cover rounded border hover:ring-2 hover:ring-blue-500 transition-all"
                                    onError={(e) => {
                                      const target =
                                        e.target as HTMLImageElement;
                                      // Use Cloudinary's built-in placeholder
                                      target.src = `https://via.placeholder.com/60x60/cccccc/666666?text=No+ID`;
                                    }}
                                  />
                                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                                    <IdCard className="w-2 h-2 text-white" />
                                  </div>
                                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all rounded border flex items-center justify-center">
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white bg-opacity-90 px-2 py-1 rounded text-xs font-medium text-gray-800">
                                      Click to zoom
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="w-14 h-14 bg-gray-200 rounded border flex items-center justify-center">
                                  <IdCard className="w-4 h-4 text-gray-400" />
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  openViewDialogWithFreshData(user)
                                }
                                title="View Details"
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Pagination Controls for Pending Users */}
              {pendingUsersPagination.totalItems > 0 && (
                <div className="border-t border-gray-200 bg-gray-50 px-6">
                  <PaginationControls
                    currentPage={pendingUsersPagination.currentPage}
                    totalPages={pendingUsersPagination.totalPages}
                    totalItems={pendingUsersPagination.totalItems}
                    itemsPerPage={itemsPerPage}
                    onPageChange={pendingUsersPagination.goToPage}
                    onItemsPerPageChange={setItemsPerPage}
                    showItemsPerPageSelector={true}
                    className="py-4"
                  />
                </div>
              )}
            </div>
          </TabsContent>
        )}

        {/* Archive Tab */}
        <TabsContent value="archive">
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center space-x-4">
                <Input
                  type="date"
                  placeholder="Filter by deactivation date"
                  value={archiveDateFilter}
                  onChange={(e) => setArchiveDateFilter(e.target.value)}
                  className="w-48"
                />
              </div>
            </div>
            {archivedUsersPagination.totalItems === 0 ? (
              <div className="p-8 text-center">
                <div className="text-gray-400 mb-4">
                  <Trash2 className="w-16 h-16 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No Archived Users
                </h3>
                <p className="text-gray-500">
                  {searchTerm || archiveDateFilter
                    ? "Try adjusting your search or filter criteria."
                    : `No archived ${type} accounts found.`}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-32">ID</TableHead>
                      <TableHead className="w-40">Name</TableHead>
                      <TableHead className="w-48">Email</TableHead>
                      <TableHead className="w-32">
                        {type === "student"
                          ? "Academic"
                          : type === "teacher"
                          ? "Department"
                          : "Role"}
                      </TableHead>
                      <TableHead className="w-32">Deactivated</TableHead>
                      <TableHead className="w-40">Reason</TableHead>
                      <TableHead className="w-32">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {archivedUsersPagination.paginatedData.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-mono text-sm">
                          {maskUserId(user.id)}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {user.firstName} {user.middleInitial}{" "}
                              {user.lastName}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{maskEmail(user.email)}</TableCell>
                        <TableCell>
                          {type === "student"
                            ? user.academicLevelType
                              ? `${toSentenceCase(user.academicLevelType)} - ${
                                  user.gradeLevel || user.course
                                }`
                              : "N/A"
                            : type === "teacher"
                            ? user.department || "N/A"
                            : user.librarianRole || "N/A"}
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {user.deactivationDate
                            ? new Date(
                                user.deactivationDate
                              ).toLocaleDateString()
                            : "N/A"}
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {user.deactivationReason || "N/A"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openViewDialogWithFreshData(user)}
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              disabled={isActionLoading(`activate_${user.id}`)}
                              variant="outline"
                              size="sm"
                              onClick={() => setReactivateDialogUser(user)}
                              className="text-green-600 border-green-300 hover:bg-green-50"
                              title="Reactivate Account"
                            >
                              {isActionLoading(`activate_${user.id}`) ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <UserPlus className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              disabled={isActionLoading(
                                `permadelete_${user.id}`
                              )}
                              variant="outline"
                              size="sm"
                              onClick={() => setPermanentDeleteUser(user)}
                              className="text-red-600 border-red-300 hover:bg-red-50"
                              title="Permanently Delete"
                            >
                              {isActionLoading(`permadelete_${user.id}`) ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Pagination Controls for Archived Users */}
            {archivedUsersPagination.totalItems > 0 && (
              <div className="border-t border-gray-200 bg-gray-50 px-6">
                <PaginationControls
                  currentPage={archivedUsersPagination.currentPage}
                  totalPages={archivedUsersPagination.totalPages}
                  totalItems={archivedUsersPagination.totalItems}
                  itemsPerPage={itemsPerPage}
                  onPageChange={archivedUsersPagination.goToPage}
                  onItemsPerPageChange={setItemsPerPage}
                  showItemsPerPageSelector={true}
                  className="py-4"
                />
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Edit {type.charAt(0).toUpperCase() + type.slice(1)}
            </DialogTitle>
            <DialogDescription>
              Update {type} account information.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="grid gap-2">
                <Label htmlFor="editFirstName">First Name *</Label>
                <Input
                  id="editFirstName"
                  value={formData.firstName}
                  onChange={(e) =>
                    handleInputChange("firstName", e.target.value)
                  }
                  className={
                    formErrors.firstName
                      ? "border-red-500 focus:border-red-500"
                      : ""
                  }
                />
                {formErrors.firstName && (
                  <p className="text-sm text-red-600 mt-1">
                    {formErrors.firstName}
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editMiddleInitial">M.I.</Label>
                <Input
                  id="editMiddleInitial"
                  value={formData.middleInitial}
                  onChange={(e) =>
                    handleInputChange("middleInitial", e.target.value)
                  }
                  maxLength={1}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editLastName">Last Name *</Label>
                <Input
                  id="editLastName"
                  value={formData.lastName}
                  onChange={(e) =>
                    handleInputChange("lastName", e.target.value)
                  }
                  className={
                    formErrors.lastName
                      ? "border-red-500 focus:border-red-500"
                      : ""
                  }
                />
                {formErrors.lastName && (
                  <p className="text-sm text-red-600 mt-1">
                    {formErrors.lastName}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="editEmail">Email Address *</Label>
              <Input
                id="editEmail"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                className={
                  formErrors.email ? "border-red-500 focus:border-red-500" : ""
                }
              />
              {formErrors.email && (
                <p className="text-sm text-red-600 mt-1">{formErrors.email}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="editStatus">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleInputChange("status", value)}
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

            {type === "student" && (
              <>
                <div className="grid gap-2">
                  <Label>Academic Level</Label>
                  <Select
                    value={formData.academicLevelType}
                    onValueChange={(value) =>
                      handleInputChange("academicLevelType", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select academic level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="elementary">Elementary</SelectItem>
                      <SelectItem value="highschool">
                        Junior High School
                      </SelectItem>
                      <SelectItem value="seniorhigh">
                        Senior High School
                      </SelectItem>
                      <SelectItem value="college">College</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.academicLevelType === "college" && (
                  <div className="grid gap-2">
                    <Label>Course</Label>
                    <Input
                      value={formData.course}
                      onChange={(e) =>
                        handleInputChange("course", e.target.value)
                      }
                      placeholder="Enter course"
                    />
                  </div>
                )}

                {formData.academicLevelType === "elementary" && (
                  <div className="grid gap-2">
                    <Label>Grade Level</Label>
                    <Select
                      value={formData.gradeLevel}
                      onValueChange={(value) =>
                        handleInputChange("gradeLevel", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select grade level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Grade 1">Grade 1</SelectItem>
                        <SelectItem value="Grade 2">Grade 2</SelectItem>
                        <SelectItem value="Grade 3">Grade 3</SelectItem>
                        <SelectItem value="Grade 4">Grade 4</SelectItem>
                        <SelectItem value="Grade 5">Grade 5</SelectItem>
                        <SelectItem value="Grade 6">Grade 6</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {formData.academicLevelType === "highschool" && (
                  <div className="grid gap-2">
                    <Label>Grade Level</Label>
                    <Select
                      value={formData.gradeLevel}
                      onValueChange={(value) =>
                        handleInputChange("gradeLevel", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select grade level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Grade 7">Grade 7</SelectItem>
                        <SelectItem value="Grade 8">Grade 8</SelectItem>
                        <SelectItem value="Grade 9">Grade 9</SelectItem>
                        <SelectItem value="Grade 10">Grade 10</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {formData.academicLevelType === "seniorhigh" && (
                  <>
                    <div className="grid gap-2">
                      <Label>Grade Level</Label>
                      <Select
                        value={formData.gradeLevel}
                        onValueChange={(value) =>
                          handleInputChange("gradeLevel", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select grade level" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Grade 11">Grade 11</SelectItem>
                          <SelectItem value="Grade 12">Grade 12</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}
              </>
            )}

            {type === "teacher" && (
              <div className="grid gap-2">
                <Label htmlFor="department">Department</Label>
                <Select
                  value={formData.department}
                  onValueChange={(value) =>
                    handleInputChange("department", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Elementary Department">
                      Elementary Department
                    </SelectItem>
                    <SelectItem value="Junior High School Department">
                      Junior High School Department
                    </SelectItem>
                    <SelectItem value="Senior High School Department">
                      Senior High School Department
                    </SelectItem>
                    <SelectItem value="College of Education">
                      College of Education
                    </SelectItem>
                    <SelectItem value="College of Business and Accountancy">
                      College of Business and Accountancy
                    </SelectItem>
                    <SelectItem value="College of Engineering">
                      College of Engineering
                    </SelectItem>
                    <SelectItem value="College of Computer Studies">
                      College of Computer Studies
                    </SelectItem>
                    <SelectItem value="College of Arts and Sciences">
                      College of Arts and Sciences
                    </SelectItem>
                    <SelectItem value="College of Criminal Justice">
                      College of Criminal Justice
                    </SelectItem>
                    <SelectItem value="College of Hospitality Management">
                      College of Hospitality Management
                    </SelectItem>
                    <SelectItem value="College of Maritime Education">
                      College of Maritime Education
                    </SelectItem>
                    <SelectItem value="Graduate School">
                      Graduate School
                    </SelectItem>
                    <SelectItem value="Administrative Services">
                      Administrative Services
                    </SelectItem>
                    <SelectItem value="Student Affairs">
                      Student Affairs
                    </SelectItem>
                    <SelectItem value="Research and Extension">
                      Research and Extension
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {type === "librarian" && (
              <div className="grid gap-2">
                <Label htmlFor="librarianRole">Role</Label>
                <Select
                  value={formData.librarianRole}
                  onValueChange={(value) =>
                    handleInputChange("librarianRole", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select librarian role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Main Librarian">
                      Main Librarian
                    </SelectItem>
                    <SelectItem value="Assistant Librarian">
                      Assistant Librarian
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button onClick={handleUpdate} disabled={isActionLoading("update")}>
              {isActionLoading("update") ? (
                <span className="inline-flex items-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </span>
              ) : (
                "Update Account"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog
        open={isViewDialogOpen}
        onOpenChange={(open) => {
          setIsViewDialogOpen(open);
          if (!open) {
            setSelectedUser(null);
            setUserBorrowingStatus(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[1000px] max-h-[90vh] overflow-y-auto p-0">
          <DialogHeader className="p-6 pb-4 border-b">
            <DialogTitle className="flex items-center justify-between">
              <div>
                <span className="text-2xl font-bold text-gray-900">
                  {selectedUser?.firstName} {selectedUser?.lastName}
                </span>
                <p className="text-sm text-gray-500 mt-1">
                  Complete {selectedUser?.role?.toLowerCase()} profile
                  information and account status
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsViewDialogOpen(false)}
              >
                Close
              </Button>
            </DialogTitle>
          </DialogHeader>

          {selectedUser && (
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Main Profile Information */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Profile Header */}
                  <div className="bg-white rounded-lg border p-6">
                    <div className="flex items-start space-x-6">
                      {/* Profile Photo */}
                      <div className="relative">
                        <div className="w-32 h-32 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden relative">
                          {selectedUser.studentPhoto &&
                          selectedUser.studentPhoto.trim() !== "" ? (
                            <>
                              <img
                                src={
                                  selectedUser.studentPhoto.startsWith("http")
                                    ? selectedUser.studentPhoto
                                    : buildProfilePhotoUrl(
                                        selectedUser.studentPhoto!,
                                        128
                                      )
                                }
                                alt="Profile Photo"
                                className="w-full h-full object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                                onClick={() => {
                                  setZoomedPhoto({
                                    url: selectedUser.studentPhoto!.startsWith(
                                      "http"
                                    )
                                      ? selectedUser.studentPhoto!
                                      : buildProfilePhotoUrl(
                                          selectedUser.studentPhoto!,
                                          400
                                        ),
                                    type: "Profile Photo",
                                  });
                                  setIsPhotoZoomOpen(true);
                                }}
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = "none";
                                  const fallback =
                                    target.parentElement?.querySelector(
                                      ".profile-fallback"
                                    );
                                  if (fallback) {
                                    fallback.classList.remove("hidden");
                                  }
                                }}
                              />
                              <div className="profile-fallback hidden absolute inset-0 flex items-center justify-center bg-gray-50">
                                <div className="text-center">
                                  <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                  <p className="text-sm text-gray-600 font-medium">
                                    Photo failed to load
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    Click to upload
                                  </p>
                                </div>
                              </div>
                            </>
                          ) : (
                            <div className="text-center">
                              <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                              <p className="text-sm text-gray-600 font-medium">
                                No photo
                              </p>
                              <p className="text-xs text-gray-500">
                                Click to upload
                              </p>
                            </div>
                          )}
                        </div>
                        <Badge
                          variant={
                            selectedUser.status === "ACTIVE"
                              ? "default"
                              : selectedUser.status === "PENDING"
                              ? "secondary"
                              : "destructive"
                          }
                          className="absolute -bottom-2 -right-2 shadow-sm px-2 py-1 text-xs"
                        >
                          {selectedUser.status}
                        </Badge>
                      </div>

                      {/* User Details */}
                      <div className="flex-1">
                        <h2 className="text-3xl font-bold text-gray-900 mb-4">
                          {selectedUser.firstName} {selectedUser.lastName}
                        </h2>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm font-medium text-gray-600 mb-1">
                              Student ID:
                            </p>
                            <p className="text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded border font-mono">
                              {selectedUser.id}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600 mb-1">
                              Email:
                            </p>
                            <p className="text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded border font-mono">
                              {selectedUser.email}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4">
                          <Badge
                            variant="outline"
                            className="text-sm px-3 py-1 bg-gray-50 text-gray-700 border-gray-200"
                          >
                            {selectedUser.academicLevelType
                              ? toSentenceCase(selectedUser.academicLevelType)
                              : "N/A"}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Academic Information */}
                  {type === "student" && (
                    <div className="bg-white rounded-lg border p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Users className="w-5 h-5 text-gray-600" />
                        Academic Information
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-gray-600 mb-2">
                            Academic Level
                          </p>
                          <p className="text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded border">
                            {selectedUser.academicLevelType
                              ? toSentenceCase(selectedUser.academicLevelType)
                              : "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600 mb-2">
                            {selectedUser.academicLevelType === "college"
                              ? "Course"
                              : "Grade Level"}
                          </p>
                          <p className="text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded border">
                            {selectedUser.course ||
                              selectedUser.gradeLevel ||
                              "N/A"}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Library Status */}
                  <div className="bg-white rounded-lg border p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-gray-600" />
                      Library Status
                    </h3>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="text-center p-4 bg-gray-50 rounded border">
                        <p className="text-sm font-medium text-gray-600 mb-2">
                          Current Borrows
                        </p>
                        <p className="text-3xl font-bold text-gray-900">
                          {userBorrowingStatus
                            ? userBorrowingStatus.currentBorrows
                            : selectedUser.currentBorrows || 0}
                          <span className="text-lg text-gray-500">
                            {type === "student"
                              ? ` / ${selectedUser.maxBorrows || 3}`
                              : " / Unlimited"}
                          </span>
                        </p>
                      </div>
                      <div className="text-center p-4 bg-gray-50 rounded border">
                        <p className="text-sm font-medium text-gray-600 mb-2">
                          Account Status
                        </p>
                        <Badge
                          variant={
                            (userBorrowingStatus
                              ? userBorrowingStatus.hasOverdue ||
                                userBorrowingStatus.hasFines
                              : false) ||
                            selectedUser.hasOverdue ||
                            selectedUser.hasFines
                              ? "destructive"
                              : "default"
                          }
                          className="text-sm px-3 py-1"
                        >
                          {(userBorrowingStatus
                            ? userBorrowingStatus.hasOverdue ||
                              userBorrowingStatus.hasFines
                            : false) ||
                          selectedUser.hasOverdue ||
                          selectedUser.hasFines
                            ? "Issues Present"
                            : "Good Standing"}
                        </Badge>
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded border">
                      <p className="text-sm text-gray-700">
                        <strong>Borrowing Limits:</strong>{" "}
                        {type === "student"
                          ? "Students can borrow up to 3 books for 3 days"
                          : "Teachers can borrow unlimited books until end of semester"}
                      </p>
                    </div>
                  </div>

                  {/* Current Borrow Books */}
                  <div className="bg-white rounded-lg border p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-gray-600" />
                      Current Borrowed Books
                    </h3>
                    <CurrentBorrowedBooks userId={selectedUser.id} />
                  </div>

                  {/* Account Timeline */}
                  <div className="bg-white rounded-lg border p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-gray-600" />
                      Account Timeline
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-4 bg-gray-50 rounded border">
                        <p className="text-sm font-medium text-gray-600 mb-2">
                          Date Created
                        </p>
                        <p className="text-sm text-gray-900 bg-white px-3 py-2 rounded border">
                          {new Date(
                            selectedUser.dateCreated
                          ).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-center p-4 bg-gray-50 rounded border">
                        <p className="text-sm font-medium text-gray-600 mb-2">
                          Last Login
                        </p>
                        <p className="text-sm text-gray-900 bg-white px-3 py-2 rounded border">
                          {selectedUser.lastLogin
                            ? new Date(
                                selectedUser.lastLogin
                              ).toLocaleDateString()
                            : "Never logged in"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Professional Information for Teachers/Librarians */}
                  {type === "teacher" && (
                    <div className="bg-white rounded-lg border p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Users className="w-5 h-5 text-gray-600" />
                        Professional Information
                      </h3>
                      <div className="p-4 bg-gray-50 rounded border">
                        <p className="text-sm font-medium text-gray-600 mb-2">
                          Department
                        </p>
                        <p className="text-sm text-gray-900 bg-white px-3 py-2 rounded border">
                          {selectedUser.department || "N/A"}
                        </p>
                      </div>
                    </div>
                  )}

                  {type === "librarian" && (
                    <div className="bg-white rounded-lg border p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Users className="w-5 h-5 text-gray-600" />
                        Professional Information
                      </h3>
                      <div className="p-4 bg-gray-50 rounded border">
                        <p className="text-sm font-medium text-gray-600 mb-2">
                          Librarian Role
                        </p>
                        <p className="text-sm text-gray-900 bg-white px-3 py-2 rounded border">
                          {selectedUser.librarianRole || "N/A"}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column - Photos and QR Code */}
                <div className="space-y-6">
                  {/* QR Code - Above Photos */}
                  {(type === "student" || type === "teacher") && (
                    <div className="bg-white rounded-lg border p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <QrCode className="w-5 h-5 text-gray-600" />
                        {type === "student"
                          ? "Student QR Code"
                          : "Teacher QR Code"}
                      </h3>
                      <div className="flex justify-center">
                        <StudentQRCode
                          studentId={selectedUser.id}
                          firstName={selectedUser.firstName}
                          lastName={selectedUser.lastName}
                          email={selectedUser.email}
                          academicLevelType={selectedUser.academicLevelType}
                          gradeLevel={selectedUser.gradeLevel}
                          course={selectedUser.course}
                          size={120}
                          showActions={false}
                        />
                      </div>
                    </div>
                  )}

                  {/* Identification Photos */}
                  {(type === "student" || type === "teacher") && (
                    <div className="bg-white rounded-lg border p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Camera className="w-5 h-5 text-gray-600" />
                        Identification Photos
                      </h3>

                      <div className="mb-4 p-3 bg-blue-50 rounded border border-blue-200">
                        <p className="text-xs text-blue-800">
                          <strong>Librarian Approval Required:</strong> Both
                          photos must be uploaded and verified before account
                          activation
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                            <Camera className="w-4 h-4" />
                            {type === "student"
                              ? "Student Photo"
                              : "Teacher Photo"}
                          </p>
                          <div className="w-full h-32 bg-gray-50 rounded border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden relative">
                            {selectedUser.studentPhoto &&
                            selectedUser.studentPhoto.trim() !== "" ? (
                              <>
                                <img
                                  src={
                                    selectedUser.studentPhoto.startsWith("http")
                                      ? selectedUser.studentPhoto
                                      : buildThumbnailUrl(
                                          selectedUser.studentPhoto!,
                                          128
                                        )
                                  }
                                  alt={
                                    type === "student"
                                      ? "Student Photo"
                                      : "Teacher Photo"
                                  }
                                  className="w-full h-full object-cover rounded cursor-pointer hover:opacity-90 transition-opacity"
                                  onLoad={() => {
                                    console.log(
                                      `✅ ${
                                        type === "student"
                                          ? "Student"
                                          : "Teacher"
                                      } photo loaded successfully:`,
                                      selectedUser.studentPhoto!,
                                      "Image URL used:",
                                      selectedUser.studentPhoto!.startsWith(
                                        "http"
                                      )
                                        ? selectedUser.studentPhoto!
                                        : buildThumbnailUrl(
                                            selectedUser.studentPhoto!,
                                            128
                                          )
                                    );
                                  }}
                                  onClick={() => {
                                    setZoomedPhoto({
                                      url: selectedUser.studentPhoto!.startsWith(
                                        "http"
                                      )
                                        ? selectedUser.studentPhoto!!
                                        : buildProfilePhotoUrl(
                                            selectedUser.studentPhoto!,
                                            400
                                          ),
                                      type:
                                        type === "student"
                                          ? "Student Photo"
                                          : "Teacher Photo",
                                    });
                                    setIsPhotoZoomOpen(true);
                                  }}
                                  onError={(e) => {
                                    console.error(
                                      `❌ ${
                                        type === "student"
                                          ? "Student"
                                          : "Teacher"
                                      } photo failed to load:`,
                                      selectedUser.studentPhoto!,
                                      "Attempted URL:",
                                      selectedUser.studentPhoto!.startsWith(
                                        "http"
                                      )
                                        ? selectedUser.studentPhoto!
                                        : buildThumbnailUrl(
                                            selectedUser.studentPhoto!,
                                            128
                                          )
                                    );
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = "none";
                                    const fallback =
                                      target.parentElement?.querySelector(
                                        ".photo-fallback"
                                      );
                                    if (fallback) {
                                      fallback.classList.remove("hidden");
                                    }
                                  }}
                                />
                                <div className="photo-fallback hidden absolute inset-0 flex items-center justify-center bg-gray-50">
                                  <div className="text-center">
                                    <Camera className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                                    <p className="text-xs text-gray-600">
                                      Photo failed to load
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      Required for approval
                                    </p>
                                  </div>
                                </div>
                              </>
                            ) : (
                              <div className="text-center">
                                <Camera className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                                <p className="text-xs text-gray-600">
                                  No photo uploaded
                                </p>
                                <p className="text-xs text-gray-500">
                                  Required for approval
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Photo Approval Buttons - disabled per request */}
                          {enableIndividualPhotoApproval &&
                            selectedUser.status === "PENDING" &&
                            selectedUser.studentPhoto && (
                              <div className="mt-2 flex gap-2">
                                {!selectedUser.studentPhotoApproved &&
                                  !selectedUser.studentPhotoRejected && (
                                    <>
                                      <Button
                                        size="sm"
                                        onClick={() =>
                                          handlePhotoApproval(
                                            selectedUser.id,
                                            "studentPhoto",
                                            "approve"
                                          )
                                        }
                                        className="bg-green-600 hover:bg-green-700 text-white text-xs px-2 py-1 h-7"
                                      >
                                        <Check className="w-3 h-3 mr-1" />
                                        Approve
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                          handlePhotoApproval(
                                            selectedUser.id,
                                            "studentPhoto",
                                            "reject"
                                          )
                                        }
                                        className="text-red-600 border-red-300 hover:bg-red-50 text-xs px-2 py-1 h-7"
                                      >
                                        <X className="w-3 h-3 mr-1" />
                                        Reject
                                      </Button>
                                    </>
                                  )}
                                {enableIndividualPhotoApproval &&
                                  selectedUser.studentPhotoApproved && (
                                    <Badge
                                      variant="secondary"
                                      className="bg-green-100 text-green-800 text-xs"
                                    >
                                      <Check className="w-3 h-3 mr-1" />
                                      Approved
                                    </Badge>
                                  )}
                                {enableIndividualPhotoApproval &&
                                  selectedUser.studentPhotoRejected && (
                                    <Badge
                                      variant="secondary"
                                      className="bg-red-100 text-red-800 text-xs"
                                    >
                                      <X className="w-3 h-3 mr-1" />
                                      Rejected
                                    </Badge>
                                  )}
                              </div>
                            )}
                        </div>

                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                            <IdCard className="w-4 h-4" />
                            School ID Photo
                          </p>
                          <div className="w-full h-32 bg-gray-50 rounded border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden relative">
                            {selectedUser.idPhoto &&
                            selectedUser.idPhoto.trim() !== "" ? (
                              <>
                                <img
                                  src={
                                    selectedUser.idPhoto.startsWith("http")
                                      ? selectedUser.idPhoto
                                      : buildThumbnailUrl(
                                          selectedUser.idPhoto!,
                                          128
                                        )
                                  }
                                  alt="School ID Photo"
                                  className="w-full h-full object-cover rounded cursor-pointer hover:opacity-90 transition-opacity"
                                  onLoad={() => {
                                    console.log(
                                      "✅ ID photo loaded successfully:",
                                      selectedUser.idPhoto!,
                                      "Image URL used:",
                                      selectedUser.idPhoto!.startsWith("http")
                                        ? selectedUser.idPhoto!
                                        : buildThumbnailUrl(
                                            selectedUser.idPhoto!,
                                            128
                                          )
                                    );
                                  }}
                                  onClick={() => {
                                    setZoomedPhoto({
                                      url: selectedUser.idPhoto!.startsWith(
                                        "http"
                                      )
                                        ? selectedUser.idPhoto!!
                                        : buildProfilePhotoUrl(
                                            selectedUser.idPhoto!,
                                            400
                                          ),
                                      type: "School ID Photo",
                                    });
                                    setIsPhotoZoomOpen(true);
                                  }}
                                  onError={(e) => {
                                    console.error(
                                      "❌ ID photo failed to load:",
                                      selectedUser.idPhoto!,
                                      "Attempted URL:",
                                      selectedUser.idPhoto!.startsWith("http")
                                        ? selectedUser.idPhoto!
                                        : buildThumbnailUrl(
                                            selectedUser.idPhoto!,
                                            128
                                          )
                                    );
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = "none";
                                    const fallback =
                                      target.parentElement?.querySelector(
                                        ".photo-fallback"
                                      );
                                    if (fallback) {
                                      fallback.classList.remove("hidden");
                                    }
                                  }}
                                />
                                <div className="photo-fallback hidden absolute inset-0 flex items-center justify-center bg-gray-50">
                                  <div className="text-center">
                                    <IdCard className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                                    <p className="text-xs text-gray-600">
                                      ID photo failed to load
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      Required for approval
                                    </p>
                                  </div>
                                </div>
                              </>
                            ) : (
                              <div className="text-center">
                                <IdCard className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                                <p className="text-xs text-gray-600">
                                  No ID uploaded
                                </p>
                                <p className="text-xs text-gray-500">
                                  Required for approval
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Photo Approval Buttons - disabled per request */}
                          {enableIndividualPhotoApproval &&
                            selectedUser.status === "PENDING" &&
                            selectedUser.idPhoto && (
                              <div className="mt-2 flex gap-2">
                                {!selectedUser.idPhotoApproved &&
                                  !selectedUser.idPhotoRejected && (
                                    <>
                                      <Button
                                        size="sm"
                                        onClick={() =>
                                          handlePhotoApproval(
                                            selectedUser.id,
                                            "idPhoto",
                                            "approve"
                                          )
                                        }
                                        className="bg-green-600 hover:bg-green-700 text-white text-xs px-2 py-1 h-7"
                                      >
                                        <Check className="w-3 h-3 mr-1" />
                                        Approve
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                          handlePhotoApproval(
                                            selectedUser.id,
                                            "idPhoto",
                                            "reject"
                                          )
                                        }
                                        className="text-red-600 border-red-300 hover:bg-red-50 text-xs px-2 py-1 h-7"
                                      >
                                        <X className="w-3 h-3 mr-1" />
                                        Reject
                                      </Button>
                                    </>
                                  )}
                                {enableIndividualPhotoApproval &&
                                  selectedUser.idPhotoApproved && (
                                    <Badge
                                      variant="secondary"
                                      className="bg-green-100 text-green-800 text-xs"
                                    >
                                      <Check className="w-3 h-3 mr-1" />
                                      Approved
                                    </Badge>
                                  )}
                                {enableIndividualPhotoApproval &&
                                  selectedUser.idPhotoRejected && (
                                    <Badge
                                      variant="secondary"
                                      className="bg-red-100 text-red-800 text-xs"
                                    >
                                      <X className="w-3 h-3 mr-1" />
                                      Rejected
                                    </Badge>
                                  )}
                              </div>
                            )}
                        </div>
                      </div>

                      {/* Account Status for PENDING users */}
                      {selectedUser.status === "PENDING" && (
                        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-blue-800">
                              Account Status
                            </span>
                            <Badge
                              variant="secondary"
                              className={
                                selectedUser.studentPhotoApproved &&
                                selectedUser.idPhotoApproved
                                  ? "bg-green-100 text-green-800"
                                  : "bg-yellow-100 text-yellow-800"
                              }
                            >
                              {selectedUser.studentPhotoApproved &&
                              selectedUser.idPhotoApproved
                                ? "Ready to Activate"
                                : "Pending Photos"}
                            </Badge>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 p-6 bg-gray-50 rounded-lg border-t">
                <div className="flex justify-between items-center">
                  <div className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <div className="w-4 h-4 bg-gray-200 rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
                    </div>
                    Available Actions
                  </div>
                  <div className="flex space-x-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsViewDialogOpen(false);
                        // View action (already viewing)
                      }}
                      className="p-3 bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 transition-colors"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsViewDialogOpen(false);
                        handleEdit(selectedUser);
                      }}
                      className="p-3 bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 transition-colors"
                      title="Edit User"
                    >
                      <Pencil className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                    {selectedUser.status === "ACTIVE" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setReactivateDialogUser(selectedUser)}
                        className="p-3 bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 transition-colors"
                        title="Deactivate User"
                      >
                        <UserMinus className="w-4 h-4 mr-2" />
                        Deactivate
                      </Button>
                    )}
                    {selectedUser.status === "PENDING" && (
                      <>
                        <Button
                          disabled={isActionLoading(
                            `approve_${selectedUser.id}`
                          )}
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setConfirmAction("approve");
                            setConfirmUser(selectedUser);
                          }}
                          className="p-3 bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 transition-colors"
                          title="Approve User"
                        >
                          {isActionLoading(`approve_${selectedUser.id}`) ? (
                            <span className="inline-flex items-center">
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Approving...
                            </span>
                          ) : (
                            <>
                              <Check className="w-4 h-4 mr-2" />
                              Approve
                            </>
                          )}
                        </Button>
                        <Button
                          disabled={isActionLoading(
                            `reject_${selectedUser.id}`
                          )}
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setConfirmAction("reject");
                            setConfirmUser(selectedUser);
                          }}
                          className="p-3 bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 transition-colors"
                          title="Reject User"
                        >
                          {isActionLoading(`reject_${selectedUser.id}`) ? (
                            <span className="inline-flex items-center">
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Rejecting...
                            </span>
                          ) : (
                            <>
                              <X className="w-4 h-4 mr-2" />
                              Reject
                            </>
                          )}
                        </Button>
                      </>
                    )}
                    {selectedUser.status === "INACTIVE" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setReactivateDialogUser(selectedUser)}
                        className="p-3 bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 transition-colors"
                        title="Reactivate User"
                      >
                        <UserPlus className="w-4 h-4 mr-2" />
                        Reactivate
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* QR Code Dialog */}
      <Dialog open={isQRDialogOpen} onOpenChange={setIsQRDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span className="text-xl font-semibold text-gray-900">
                Student QR Code
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsQRDialogOpen(false)}
                className="ml-2"
              >
                Close
              </Button>
            </DialogTitle>
            <DialogDescription className="text-gray-600 mt-2">
              Student QR code for identification and library transactions
            </DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="p-6">
              <div className="text-center">
                <StudentQRCode
                  studentId={selectedUser.id}
                  firstName={selectedUser.firstName}
                  lastName={selectedUser.lastName}
                  email={selectedUser.email}
                  academicLevelType={selectedUser.academicLevelType}
                  gradeLevel={selectedUser.gradeLevel}
                  course={selectedUser.course}
                  size={200}
                  showActions={true}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Photo Zoom Dialog */}
      <Dialog open={isPhotoZoomOpen} onOpenChange={setIsPhotoZoomOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span className="text-xl font-semibold text-gray-900">
                {zoomedPhoto?.type}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsPhotoZoomOpen(false)}
              >
                Close
              </Button>
            </DialogTitle>
          </DialogHeader>
          {zoomedPhoto && (
            <div className="p-6">
              <div className="text-center">
                <img
                  src={zoomedPhoto.url}
                  alt={zoomedPhoto.type}
                  className="max-w-full max-h-[600px] object-contain mx-auto rounded-lg shadow-lg"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    // Use a proper placeholder for zoom dialog
                    target.src = `https://via.placeholder.com/400x400/cccccc/666666?text=Image+Not+Available`;
                    target.className =
                      "max-w-full max-h-[600px] object-contain mx-auto rounded-lg shadow-lg opacity-50";
                  }}
                  onLoad={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.className =
                      "max-w-full max-h-[600px] object-contain mx-auto rounded-lg shadow-lg";
                  }}
                />
                <div className="mt-4 text-sm text-gray-600">
                  <p className="font-medium">Photo Details:</p>
                  <p>Type: {zoomedPhoto.type}</p>
                  <p className="text-xs text-gray-500 break-all">
                    URL: {zoomedPhoto.url}
                  </p>
                  <p>Click outside or press ESC to close</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve/Reject/Update Confirmation Dialog */}
      <AlertDialog
        open={!!confirmAction}
        onOpenChange={() => {
          setConfirmAction(null);
          setRejectionNote(""); // Clear rejection note when dialog closes
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction === "approve"
                ? "Approve account?"
                : confirmAction === "reject"
                ? "Reject account?"
                : "Update account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction === "approve"
                ? `This will approve ${confirmUser?.firstName} ${confirmUser?.lastName}'s registration and allow them to log in.`
                : confirmAction === "reject"
                ? `This will reject ${confirmUser?.firstName} ${confirmUser?.lastName}'s registration and move them to the archive.`
                : `This will update ${confirmUser?.firstName} ${confirmUser?.lastName}'s account information.`}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Rejection note input for reject action (required) */}
          {confirmAction === "reject" && (
            <div className="space-y-2">
              <Label htmlFor="rejection-note" className="text-sm font-medium">
                Rejection Reason
              </Label>
              <Input
                id="rejection-note"
                placeholder="Enter reason for rejection..."
                value={rejectionNote}
                onChange={(e) => setRejectionNote(e.target.value)}
                className="w-full"
              />
              <p className="text-xs text-gray-500">
                A brief reason helps the user understand what to fix.
              </p>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setConfirmAction(null);
                setRejectionNote("");
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={
                (confirmAction === "approve" &&
                  isActionLoading(`approve_${confirmUser?.id || ""}`)) ||
                (confirmAction === "reject" &&
                  isActionLoading(`reject_${confirmUser?.id || ""}`)) ||
                (confirmAction === "update" && isActionLoading("update")) ||
                (confirmAction === "reject" && !rejectionNote.trim())
              }
              onClick={async () => {
                if (!confirmUser) return;
                if (confirmAction === "approve") {
                  await handleApproveConfirmed();
                } else if (confirmAction === "reject") {
                  await handleRejectConfirmed();
                } else if (confirmAction === "update") {
                  // Handle update confirmation
                  await handleUpdateConfirmed();
                }
                setRejectionNote("");
              }}
            >
              {confirmAction === "approve" &&
              isActionLoading(`approve_${confirmUser?.id || ""}`) ? (
                <span className="inline-flex items-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Approving...
                </span>
              ) : confirmAction === "reject" &&
                isActionLoading(`reject_${confirmUser?.id || ""}`) ? (
                <span className="inline-flex items-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Rejecting...
                </span>
              ) : confirmAction === "update" && isActionLoading("update") ? (
                <span className="inline-flex items-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating...
                </span>
              ) : (
                "Confirm"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reactivate Confirmation Dialog */}
      <AlertDialog
        open={!!reactivateDialogUser}
        onOpenChange={() => {
          setReactivateDialogUser(null);
          setDeactivationReason("");
          setDeactivationNotes("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {reactivateDialogUser?.status === "INACTIVE"
                ? "Reactivate account?"
                : "Deactivate account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {reactivateDialogUser?.status === "INACTIVE"
                ? "This will set the user status to Active and restore access."
                : "This will set the user status to Inactive and move them to the archive tab."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {reactivateDialogUser?.status === "ACTIVE" && (
            <div className="space-y-4 py-4">
              <div>
                <Label
                  htmlFor="deactivation-reason"
                  className="text-sm font-medium"
                >
                  Deactivation Reason *
                </Label>
                <Select
                  value={deactivationReason}
                  onValueChange={setDeactivationReason}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="violation">Policy Violation</SelectItem>
                    <SelectItem value="inactive">Account Inactivity</SelectItem>
                    <SelectItem value="request">User Request</SelectItem>
                    <SelectItem value="disciplinary">
                      Disciplinary Action
                    </SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label
                  htmlFor="deactivation-notes"
                  className="text-sm font-medium"
                >
                  Additional Notes
                </Label>
                <Input
                  id="deactivation-notes"
                  placeholder="Enter additional details..."
                  value={deactivationNotes}
                  onChange={(e) => setDeactivationNotes(e.target.value)}
                />
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setReactivateDialogUser(null);
                setDeactivationReason("");
                setDeactivationNotes("");
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!reactivateDialogUser) return;
                if (reactivateDialogUser.status === "INACTIVE") {
                  await handleActivateUser(reactivateDialogUser);
                } else {
                  if (!deactivationReason) {
                    toast.error("Please select a deactivation reason");
                    return;
                  }
                  await handleDeactivateUser(
                    reactivateDialogUser,
                    deactivationReason,
                    deactivationNotes
                  );
                }
                setReactivateDialogUser(null);
                setDeactivationReason("");
                setDeactivationNotes("");
              }}
              disabled={
                (reactivateDialogUser?.status === "ACTIVE" &&
                  !deactivationReason) ||
                (reactivateDialogUser?.status === "INACTIVE" &&
                  isActionLoading(
                    `activate_${reactivateDialogUser?.id || ""}`
                  )) ||
                (reactivateDialogUser?.status === "ACTIVE" &&
                  isActionLoading(
                    `deactivate_${reactivateDialogUser?.id || ""}`
                  ))
              }
            >
              {reactivateDialogUser?.status === "INACTIVE" &&
              isActionLoading(`activate_${reactivateDialogUser?.id || ""}`) ? (
                <span className="inline-flex items-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Reactivating...
                </span>
              ) : reactivateDialogUser?.status === "ACTIVE" &&
                isActionLoading(
                  `deactivate_${reactivateDialogUser?.id || ""}`
                ) ? (
                <span className="inline-flex items-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deactivating...
                </span>
              ) : (
                "Confirm"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Permanent Delete Confirmation Dialog */}
      <AlertDialog
        open={!!permanentDeleteUser}
        onOpenChange={() => setPermanentDeleteUser(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete User?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {permanentDeleteUser?.firstName}{" "}
              {permanentDeleteUser?.lastName} and all associated data. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPermanentDeleteUser(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isActionLoading(
                `permadelete_${permanentDeleteUser?.id || ""}`
              )}
              onClick={async () => {
                if (!permanentDeleteUser) return;
                await handlePermanentDelete(permanentDeleteUser);
                setPermanentDeleteUser(null);
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isActionLoading(
                `permadelete_${permanentDeleteUser?.id || ""}`
              ) ? (
                <span className="inline-flex items-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </span>
              ) : (
                "Delete Permanently"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Enrollment Status Dialog */}
      <Dialog
        open={enrollmentDialog.isOpen}
        onOpenChange={(open) => {
          if (!open)
            setEnrollmentDialog({
              isOpen: false,
              idNumber: "",
              enrollmentStatus: null,
              userData: null,
            });
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {enrollmentDialog.enrollmentStatus === "Not Found in Roster" ||
              enrollmentDialog.enrollmentStatus === "Roster Check Failed"
                ? "User Not Found in Roster"
                : "User Found in Roster"}
            </DialogTitle>
            <DialogDescription>
              ID Number <strong>{enrollmentDialog.idNumber}</strong>{" "}
              {enrollmentDialog.enrollmentStatus === "Not Found in Roster" ||
              enrollmentDialog.enrollmentStatus === "Roster Check Failed"
                ? "was not found in the school roster."
                : "was found in the school roster."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div
              className={`p-4 rounded-lg ${
                enrollmentDialog.enrollmentStatus === "Not Found in Roster" ||
                enrollmentDialog.enrollmentStatus === "Roster Check Failed"
                  ? "bg-red-50 border border-red-200"
                  : "bg-blue-50 border border-blue-200"
              }`}
            >
              <p>
                <strong>Roster Status:</strong>{" "}
                {enrollmentDialog.enrollmentStatus || "Not specified"}
              </p>
            </div>

            {enrollmentDialog.enrollmentStatus === "Not Found in Roster" ? (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> This user is not in the current roster.
                  They will be created as <strong>PENDING</strong> and require
                  manual approval by a librarian.
                </p>
              </div>
            ) : enrollmentDialog.enrollmentStatus === "Roster Check Failed" ? (
              <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <p className="text-sm text-orange-800">
                  <strong>Note:</strong> Unable to verify roster status. The
                  user will be created as <strong>ACTIVE</strong> since this is
                  a web admin creation, but you may want to verify their status
                  manually.
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-600">
                The user will be created as <strong>ACTIVE</strong> since this
                is a web admin creation. If the enrollment status indicates they
                should not be active, you can manually adjust after creation.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                setEnrollmentDialog({
                  isOpen: false,
                  idNumber: "",
                  enrollmentStatus: null,
                  userData: null,
                })
              }
            >
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (enrollmentDialog.userData) {
                  setFormData(enrollmentDialog.userData);
                  await createUser(
                    enrollmentDialog.enrollmentStatus || undefined
                  );
                  setEnrollmentDialog({
                    isOpen: false,
                    idNumber: "",
                    enrollmentStatus: null,
                    userData: null,
                  });
                }
              }}
              disabled={isActionLoading("add")}
            >
              {isActionLoading("add")
                ? "Creating..."
                : enrollmentDialog.enrollmentStatus === "Not Found in Roster"
                ? "Create as PENDING"
                : "Continue & Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Email Error Dialog */}
      <Dialog
        open={emailErrorDialog.isOpen}
        onOpenChange={(open) =>
          setEmailErrorDialog({ isOpen: open, message: "" })
        }
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Email Already Exists</DialogTitle>
            <DialogDescription>
              {emailErrorDialog.message ||
                "This email address is already registered. Please use a different email address and verify it again."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => {
                setEmailErrorDialog({ isOpen: false, message: "" });
                // Reset OTP verification state
                setOtpVerified(false);
                setOtpError("");
                setOtpSent(false);
                setOtp("");
                // Clear email field so user can enter a new one
                setFormData((prev) => ({ ...prev, email: "" }));
              }}
            >
              Change Email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
