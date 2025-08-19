"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { generateQRCodeDataURL, generateUserQRData } from "@/lib/qr-utils";
import { Users, QrCode, Search, Printer } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import jsPDF from "jspdf";

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "STUDENT" | "TEACHER" | "LIBRARIAN";
  additionalData?: Record<string, any>;
}

interface BatchUserQRPrinterProps {
  users: User[];
  onClose?: () => void;
}

export function BatchUserQRPrinter({
  users,
  onClose,
}: BatchUserQRPrinterProps) {
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredUsers, setFilteredUsers] = useState<User[]>(users);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const filtered = users.filter(
      (user) =>
        user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.role.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredUsers(filtered);
  }, [searchTerm, users]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUsers(new Set(filteredUsers.map((user) => user.id)));
    } else {
      setSelectedUsers(new Set());
    }
  };

  const handleSelectUser = (userId: string, checked: boolean) => {
    const newSelected = new Set(selectedUsers);
    if (checked) {
      newSelected.add(userId);
    } else {
      newSelected.delete(userId);
    }
    setSelectedUsers(newSelected);
  };

  const handleRowClick = (userId: string) => {
    const isCurrentlySelected = selectedUsers.has(userId);
    handleSelectUser(userId, !isCurrentlySelected);
  };

  const generateUserQRCode = async (user: User): Promise<string> => {
    const qrData = generateUserQRData(
      user.id,
      user.firstName,
      user.lastName,
      user.email,
      user.role,
      user.additionalData
    );
    return await generateQRCodeDataURL(qrData, {
      width: 150,
      margin: 1,
    });
  };

  const handleBatchPrint = async () => {
    if (selectedUsers.size === 0) {
      toast({
        title: "No users selected",
        description: "Please select at least one user to print QR codes.",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);

    try {
      const selectedUserObjects = filteredUsers.filter((user) =>
        selectedUsers.has(user.id)
      );

      // Create PDF document
      const doc = new jsPDF("p", "mm", "a4");
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 15;
      const cardWidth = (pageWidth - 2 * margin - 10) / 2; // 2 columns
      const cardHeight = 80;
      let currentX = margin;
      let currentY = margin;
      let userIndex = 0;

      for (const user of selectedUserObjects) {
        // Check if we need a new page
        if (currentY + cardHeight > pageHeight - margin) {
          doc.addPage();
          currentX = margin;
          currentY = margin;
        }

        // Check if we need to move to next column
        if (currentX + cardWidth > pageWidth - margin) {
          currentX = margin;
          currentY += cardHeight + 10;

          // Check if we need a new page after column change
          if (currentY + cardHeight > pageHeight - margin) {
            doc.addPage();
            currentX = margin;
            currentY = margin;
          }
        }

        // Generate QR code for this user
        const qrCodeDataURL = await generateUserQRCode(user);

        // Add QR code image to PDF
        try {
          const img = new Image();
          img.src = qrCodeDataURL;
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
          });

          // Calculate QR code position and size
          const qrSize = 25;
          const qrX = currentX + 5;
          const qrY = currentY + 5;

          doc.addImage(img, "PNG", qrX, qrY, qrSize, qrSize);
        } catch (error) {
          console.error("Failed to add QR code image:", error);
        }

        // Add user information
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(
          "KCMI Library System - Student ID",
          currentX + cardWidth / 2,
          currentY + 5,
          { align: "center" }
        );

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Student QR Code", currentX + cardWidth / 2, currentY + 15, {
          align: "center",
        });

        // User details
        doc.setFontSize(9);
        doc.text(
          `Name: ${user.firstName} ${user.lastName}`,
          currentX + 35,
          currentY + 25
        );
        doc.text(`ID: ${user.id}`, currentX + 35, currentY + 32);
        doc.text(`Email: ${user.email}`, currentX + 35, currentY + 39);
        doc.text(
          `Level: ${user.role.toLowerCase()}`,
          currentX + 35,
          currentY + 46
        );

        if (user.additionalData?.course) {
          doc.text(
            `Course: ${user.additionalData.course}`,
            currentX + 35,
            currentY + 53
          );
        }

        // Add border around the card
        doc.setDrawColor(0);
        doc.setLineWidth(0.5);
        doc.rect(currentX, currentY, cardWidth, cardHeight);

        // Move to next position
        currentX += cardWidth + 10;
        userIndex++;

        // Add some spacing between rows
        if (userIndex % 2 === 0) {
          currentY += cardHeight + 15;
          currentX = margin;
        }
      }

      // Open PDF in new tab
      const pdfBlob = doc.output("blob");
      const pdfUrl = URL.createObjectURL(pdfBlob);
      window.open(pdfUrl, "_blank");

      // Clean up the URL object after a delay
      setTimeout(() => {
        URL.revokeObjectURL(pdfUrl);
      }, 30000);

      toast({
        title: "QR codes generated",
        description: `Successfully generated ${selectedUsers.size} user QR codes for printing.`,
      });
    } catch (error) {
      console.error("Error generating QR codes:", error);
      toast({
        title: "Error generating QR codes",
        description: "Failed to generate QR codes. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "STUDENT":
        return "default";
      case "TEACHER":
        return "secondary";
      case "LIBRARIAN":
        return "outline";
      default:
        return "default";
    }
  };

  return (
    <Dialog onOpenChange={(open) => !open && onClose?.()}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Users className="w-4 h-4" />
          Batch Print User QR Codes
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl w-[90vw] max-h-[90vh] overflow-hidden z-[60] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Print User QR Codes</DialogTitle>
          <DialogDescription>
            Select users to generate and print their QR codes in formal ID
            format. Each QR code will contain the user's identification
            information.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 flex-1 flex flex-col min-h-0">
          <div className="flex items-center gap-2 flex-shrink-0">
            <Search className="w-4 h-4 text-gray-500" />
            <Input
              placeholder="Search by name, email, or role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
          </div>

          {/* Scrollable Table Container */}
          <div className="border border-slate-200 rounded-lg overflow-hidden flex-1 min-h-0 flex flex-col bg-white">
            <div
              className="overflow-y-auto flex-1"
              style={{ maxHeight: "500px" }}
            >
              <Table>
                <TableHeader className="sticky top-0 bg-slate-50 z-10">
                  <TableRow className="border-slate-200">
                    <TableHead className="w-12 bg-slate-50 text-slate-700 font-semibold">
                      <Checkbox
                        checked={
                          selectedUsers.size === filteredUsers.length &&
                          filteredUsers.length > 0
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="bg-slate-50 text-slate-700 font-semibold">
                      Name
                    </TableHead>
                    <TableHead className="bg-slate-50 text-slate-700 font-semibold">
                      Email
                    </TableHead>
                    <TableHead className="bg-slate-50 text-slate-700 font-semibold">
                      Role
                    </TableHead>
                    <TableHead className="bg-slate-50 text-slate-700 font-semibold">
                      Course
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow
                      key={user.id}
                      className={`hover:bg-slate-50 cursor-pointer border-slate-200 ${
                        selectedUsers.has(user.id)
                          ? "bg-blue-50 border-l-4 border-blue-500"
                          : ""
                      }`}
                      onClick={() => handleRowClick(user.id)}
                    >
                      <TableCell
                        className="w-12"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <Checkbox
                          checked={selectedUsers.has(user.id)}
                          onCheckedChange={(checked) => {
                            handleSelectUser(user.id, checked as boolean);
                          }}
                          className="cursor-pointer"
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {user.firstName} {user.lastName}
                          </div>
                          <div className="text-xs text-gray-400">
                            ID: {user.id}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{user.email}</TableCell>
                      <TableCell>
                        <Badge variant={getRoleBadgeVariant(user.role)}>
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        {user.additionalData?.course || "N/A"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              {selectedUsers.size} of {filteredUsers.length} users selected
            </span>
            <span>{filteredUsers.length} users available</span>
          </div>

          {/* Selection Controls */}
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSelectAll(true)}
                className="text-xs h-8 px-3 border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Select All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSelectAll(false)}
                className="text-xs h-8 px-3 border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Clear All
              </Button>
            </div>
            <div className="text-xs text-slate-600">
              <span className="font-medium">{selectedUsers.size}</span> of{" "}
              <span className="font-medium">{filteredUsers.length}</span> users
              selected
            </div>
          </div>

          {/* Compact Selection Summary */}
          {selectedUsers.size > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg flex-shrink-0">
              <div className="px-3 py-2 border-b border-slate-200 bg-slate-100 rounded-t-lg">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-800">
                    Selected: {selectedUsers.size} users
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span className="bg-white px-2 py-1 rounded border">
                      {Array.from(selectedUsers)
                        .slice(0, 3)
                        .map((userId) => {
                          const user = filteredUsers.find(
                            (u) => u.id === userId
                          );
                          return user ? (
                            <span key={userId} className="inline-block mr-2">
                              {user.firstName} {user.lastName}
                            </span>
                          ) : null;
                        })}
                      {selectedUsers.size > 3 && (
                        <span className="text-slate-500">
                          +{selectedUsers.size - 3} more
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-slate-200 pt-4 mt-4 flex-shrink-0">
          <div className="flex items-center justify-between w-full">
            <div className="text-sm text-slate-600">
              <span className="font-semibold text-slate-800">
                {selectedUsers.size}
              </span>{" "}
              users selected for QR generation
            </div>
            <Button
              onClick={handleBatchPrint}
              disabled={selectedUsers.size === 0 || isGenerating}
              className="gap-2"
              size="lg"
            >
              <Printer className="w-4 h-4" />
              {isGenerating
                ? `Generating ${selectedUsers.size} QR codes...`
                : `Generate & Print ${selectedUsers.size} User QR Codes`}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
