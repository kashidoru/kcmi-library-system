"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "@/components/auth/auth-context";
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
import {
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Check,
  X,
  Users,
  Clock,
  Camera,
  IdCard,
  Loader2,
  CheckSquare,
  Square,
  AlertTriangle,
  UserCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { safeFetch } from "@/lib/safe-fetch";
import { buildProfilePhotoUrl, buildThumbnailUrl } from "@/lib/cloudinary";

interface User {
  id: string;
  firstName: string;
  middleInitial?: string;
  lastName: string;
  email: string;
  role: string;
  status: string;
  dateCreated: string;
  academicLevelType?: string;
  gradeLevel?: string;
  course?: string;
  department?: string;
  librarianRole?: string;
  studentPhoto?: string;
  idPhoto?: string;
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
}

interface RegistrationApprovalProps {
  type: "student" | "teacher";
}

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

  return `${firstChars}...${lastChars}`;
};

const toSentenceCase = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export function RegistrationApproval({ type }: RegistrationApprovalProps) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isPhotoZoomOpen, setIsPhotoZoomOpen] = useState(false);
  const [zoomedPhoto, setZoomedPhoto] = useState<{
    url: string;
    type: string;
  } | null>(null);
  const [isBulkApproving, setIsBulkApproving] = useState(false);
  const [isBulkRejecting, setIsBulkRejecting] = useState(false);
  const [bulkRejectionReason, setBulkRejectionReason] = useState("");
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState<Set<string>>(new Set());

  // Fetch pending users
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await safeFetch(
        `/api/users?type=${type}&status=pending`
      );
      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      } else {
        toast.error("Failed to fetch pending registrations");
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to fetch pending registrations");
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Filter users based on search term
  const filteredUsers = useMemo(() => {
    if (!searchTerm) return users;

    const term = searchTerm.toLowerCase();
    return users.filter(
      (user) =>
        user.firstName.toLowerCase().includes(term) ||
        user.lastName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        (user.middleInitial &&
          user.middleInitial.toLowerCase().includes(term)) ||
        (user.course && user.course.toLowerCase().includes(term)) ||
        (user.department && user.department.toLowerCase().includes(term))
    );
  }, [users, searchTerm]);

  const startAction = (actionId: string) => {
    setActionLoading((prev) => new Set(prev).add(actionId));
  };

  const endAction = (actionId: string) => {
    setActionLoading((prev) => {
      const newSet = new Set(prev);
      newSet.delete(actionId);
      return newSet;
    });
  };

  const isActionLoading = (actionId: string) => actionLoading.has(actionId);

  // Handle individual user approval
  const handleApproveUser = async (user: User) => {
    if (isActionLoading(`approve_${user.id}`)) return;

    try {
      startAction(`approve_${user.id}`);

      const response = await safeFetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "ACTIVE",
          studentPhotoApproved: true,
          idPhotoApproved: true,
          studentPhotoApprovedBy: currentUser?.id,
          idPhotoApprovedBy: currentUser?.id,
          studentPhotoApprovedAt: new Date().toISOString(),
          idPhotoApprovedAt: new Date().toISOString(),
        }),
      });

      if (response.ok) {
        toast.success(
          `${user.firstName} ${user.lastName} approved successfully`
        );
        await fetchUsers();
        setSelectedUsers((prev) => {
          const newSet = new Set(prev);
          newSet.delete(user.id);
          return newSet;
        });
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Failed to approve user");
      }
    } catch (error) {
      console.error("Error approving user:", error);
      toast.error("Failed to approve user");
    } finally {
      endAction(`approve_${user.id}`);
    }
  };

  // Handle individual user rejection
  const handleRejectUser = async (user: User, reason: string) => {
    if (isActionLoading(`reject_${user.id}`)) return;

    try {
      startAction(`reject_${user.id}`);

      const response = await safeFetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "REJECTED",
          studentPhotoRejected: true,
          idPhotoRejected: true,
          studentPhotoRejectionReason: reason,
          idPhotoRejectionReason: reason,
        }),
      });

      if (response.ok) {
        toast.success(`${user.firstName} ${user.lastName} rejected`);
        await fetchUsers();
        setSelectedUsers((prev) => {
          const newSet = new Set(prev);
          newSet.delete(user.id);
          return newSet;
        });
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Failed to reject user");
      }
    } catch (error) {
      console.error("Error rejecting user:", error);
      toast.error("Failed to reject user");
    } finally {
      endAction(`reject_${user.id}`);
    }
  };

  // Handle bulk approval
  const handleBulkApprove = async () => {
    if (selectedUsers.size === 0) {
      toast.error("Please select users to approve");
      return;
    }

    try {
      setIsBulkApproving(true);

      const approvalPromises = Array.from(selectedUsers).map(async (userId) => {
        const response = await safeFetch(`/api/users/${userId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "ACTIVE",
            studentPhotoApproved: true,
            idPhotoApproved: true,
            studentPhotoApprovedBy: currentUser?.id,
            idPhotoApprovedBy: currentUser?.id,
            studentPhotoApprovedAt: new Date().toISOString(),
            idPhotoApprovedAt: new Date().toISOString(),
          }),
        });
        return response.ok;
      });

      const results = await Promise.all(approvalPromises);
      const successCount = results.filter(Boolean).length;

      if (successCount === selectedUsers.size) {
        toast.success(`Successfully approved ${successCount} users`);
      } else {
        toast.warning(
          `Approved ${successCount} out of ${selectedUsers.size} users`
        );
      }

      await fetchUsers();
      setSelectedUsers(new Set());
    } catch (error) {
      console.error("Error in bulk approval:", error);
      toast.error("Failed to approve users");
    } finally {
      setIsBulkApproving(false);
    }
  };

  // Handle bulk rejection
  const handleBulkReject = async () => {
    if (selectedUsers.size === 0) {
      toast.error("Please select users to reject");
      return;
    }

    if (!bulkRejectionReason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    try {
      setIsBulkRejecting(true);

      const rejectionPromises = Array.from(selectedUsers).map(
        async (userId) => {
          const response = await safeFetch(`/api/users/${userId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "REJECTED",
              studentPhotoRejected: true,
              idPhotoRejected: true,
              studentPhotoRejectionReason: bulkRejectionReason,
              idPhotoRejectionReason: bulkRejectionReason,
            }),
          });
          return response.ok;
        }
      );

      const results = await Promise.all(rejectionPromises);
      const successCount = results.filter(Boolean).length;

      if (successCount === selectedUsers.size) {
        toast.success(`Successfully rejected ${successCount} users`);
      } else {
        toast.warning(
          `Rejected ${successCount} out of ${selectedUsers.size} users`
        );
      }

      await fetchUsers();
      setSelectedUsers(new Set());
      setBulkRejectionReason("");
      setIsRejectDialogOpen(false);
    } catch (error) {
      console.error("Error in bulk rejection:", error);
      toast.error("Failed to reject users");
    } finally {
      setIsBulkRejecting(false);
    }
  };

  // Handle select all
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUsers(new Set(filteredUsers.map((user) => user.id)));
    } else {
      setSelectedUsers(new Set());
    }
  };

  // Handle individual user selection
  const handleUserSelection = (userId: string, checked: boolean) => {
    setSelectedUsers((prev) => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(userId);
      } else {
        newSet.delete(userId);
      }
      return newSet;
    });
  };

  const openViewDialog = (user: User) => {
    setSelectedUser(user);
    setIsViewDialogOpen(true);
  };

  const openPhotoZoom = (url: string, type: string) => {
    setZoomedPhoto({ url, type });
    setIsPhotoZoomOpen(true);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin" />
          <span className="ml-2">Loading pending registrations...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {type === "student" ? "Student" : "Teacher"} Registration Approval
          </h1>
          <p className="text-gray-600">
            Review and approve pending {type} registrations based on photos and
            ID verification
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <Badge variant="secondary" className="text-sm">
            <Users className="w-4 h-4 mr-1" />
            {filteredUsers.length} Pending
          </Badge>
        </div>
      </div>

      {/* Search and Bulk Actions */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center justify-between space-x-4">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder={`Search ${type}s...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {filteredUsers.length > 0 && (
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={
                    selectedUsers.size === filteredUsers.length &&
                    filteredUsers.length > 0
                  }
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm text-gray-600">
                  Select All ({selectedUsers.size}/{filteredUsers.length})
                </span>
              </div>

              {selectedUsers.size > 0 && (
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={handleBulkApprove}
                    disabled={isBulkApproving}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isBulkApproving ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4 mr-2" />
                    )}
                    Approve Selected ({selectedUsers.size})
                  </Button>

                  <AlertDialog
                    open={isRejectDialogOpen}
                    onOpenChange={setIsRejectDialogOpen}
                  >
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" disabled={isBulkRejecting}>
                        {isBulkRejecting ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <XCircle className="w-4 h-4 mr-2" />
                        )}
                        Reject Selected ({selectedUsers.size})
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Reject Selected Users
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Please provide a reason for rejecting{" "}
                          {selectedUsers.size} user(s). This reason will be sent
                          to the users.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <div className="py-4">
                        <Label htmlFor="rejection-reason">
                          Rejection Reason
                        </Label>
                        <Textarea
                          id="rejection-reason"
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
                          onClick={handleBulkReject}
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
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow">
        {filteredUsers.length === 0 ? (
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
                        selectedUsers.size === filteredUsers.length &&
                        filteredUsers.length > 0
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="w-32">ID</TableHead>
                  <TableHead className="w-40">Name</TableHead>
                  <TableHead className="w-48">Email</TableHead>
                  <TableHead className="w-32">
                    {type === "student" ? "Academic" : "Department"}
                  </TableHead>
                  <TableHead className="w-28">Created</TableHead>
                  <TableHead className="w-32">Photos</TableHead>
                  <TableHead className="w-48">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedUsers.has(user.id)}
                        onCheckedChange={(checked) =>
                          handleUserSelection(user.id, checked as boolean)
                        }
                      />
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {maskUserId(user.id)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {user.firstName} {user.middleInitial} {user.lastName}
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
                        : user.department || "N/A"}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {new Date(user.dateCreated).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {user.studentPhoto && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              openPhotoZoom(user.studentPhoto!, "Student Photo")
                            }
                          >
                            <Camera className="w-4 h-4" />
                          </Button>
                        )}
                        {user.idPhoto && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              openPhotoZoom(user.idPhoto!, "ID Photo")
                            }
                          >
                            <IdCard className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openViewDialog(user)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleApproveUser(user)}
                          disabled={isActionLoading(`approve_${user.id}`)}
                          className="text-green-600 hover:text-green-700"
                        >
                          {isActionLoading(`approve_${user.id}`) ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Check className="w-4 h-4" />
                          )}
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:text-red-700"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Reject User</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to reject {user.firstName}{" "}
                                {user.lastName}? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="py-4">
                              <Label htmlFor="individual-rejection-reason">
                                Rejection Reason
                              </Label>
                              <Textarea
                                id="individual-rejection-reason"
                                placeholder="Enter reason for rejection..."
                                className="mt-2"
                              />
                            </div>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={(e) => {
                                  const reason = (e.target as any)
                                    .closest(".space-y-4")
                                    .querySelector("textarea").value;
                                  if (reason.trim()) {
                                    handleRejectUser(user, reason);
                                  } else {
                                    toast.error(
                                      "Please provide a rejection reason"
                                    );
                                  }
                                }}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Reject User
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
          </div>
        )}
      </div>

      {/* View User Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
            <DialogDescription>
              Review user information and photos for approval
            </DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">
                    Name
                  </Label>
                  <p className="text-lg font-semibold">
                    {selectedUser.firstName} {selectedUser.middleInitial}{" "}
                    {selectedUser.lastName}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">
                    Email
                  </Label>
                  <p className="text-lg">{selectedUser.email}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">
                    Role
                  </Label>
                  <p className="text-lg">{toSentenceCase(selectedUser.role)}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">
                    Registration Date
                  </Label>
                  <p className="text-lg">
                    {new Date(selectedUser.dateCreated).toLocaleDateString()}
                  </p>
                </div>
                {type === "student" && (
                  <>
                    <div>
                      <Label className="text-sm font-medium text-gray-500">
                        Academic Level
                      </Label>
                      <p className="text-lg">
                        {selectedUser.academicLevelType
                          ? toSentenceCase(selectedUser.academicLevelType)
                          : "N/A"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-500">
                        Grade/Course
                      </Label>
                      <p className="text-lg">
                        {selectedUser.gradeLevel ||
                          selectedUser.course ||
                          "N/A"}
                      </p>
                    </div>
                  </>
                )}
                {type === "teacher" && (
                  <div>
                    <Label className="text-sm font-medium text-gray-500">
                      Department
                    </Label>
                    <p className="text-lg">
                      {selectedUser.department || "N/A"}
                    </p>
                  </div>
                )}
              </div>

              {/* Photos Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  Photos for Verification
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedUser.studentPhoto && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">
                        Student Photo (2x2)
                      </Label>
                      <div className="relative">
                        <img
                          src={buildProfilePhotoUrl(selectedUser.studentPhoto)}
                          alt="Student Photo"
                          className="w-full h-64 object-cover rounded-lg border"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={() =>
                            openPhotoZoom(
                              selectedUser.studentPhoto!,
                              "Student Photo"
                            )
                          }
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}

                  {selectedUser.idPhoto && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">ID Photo</Label>
                      <div className="relative">
                        <img
                          src={buildProfilePhotoUrl(selectedUser.idPhoto)}
                          alt="ID Photo"
                          className="w-full h-64 object-cover rounded-lg border"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={() =>
                            openPhotoZoom(selectedUser.idPhoto!, "ID Photo")
                          }
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsViewDialogOpen(false)}
            >
              Close
            </Button>
            {selectedUser && (
              <>
                <Button
                  onClick={() => {
                    handleApproveUser(selectedUser);
                    setIsViewDialogOpen(false);
                  }}
                  disabled={isActionLoading(`approve_${selectedUser.id}`)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isActionLoading(`approve_${selectedUser.id}`) ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <UserCheck className="w-4 h-4 mr-2" />
                  )}
                  Approve User
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Photo Zoom Dialog */}
      <Dialog open={isPhotoZoomOpen} onOpenChange={setIsPhotoZoomOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{zoomedPhoto?.type}</DialogTitle>
          </DialogHeader>
          {zoomedPhoto && (
            <div className="flex justify-center">
              <img
                src={buildProfilePhotoUrl(zoomedPhoto.url)}
                alt={zoomedPhoto.type}
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
