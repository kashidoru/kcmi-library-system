"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { generateQRCodeDataURL } from "@/lib/qr-utils";
import { Download, Printer, QrCode } from "lucide-react";

interface StudentQRCodeProps {
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  academicLevelType?: string;
  gradeLevel?: string;
  course?: string;
  size?: number;
  showActions?: boolean;
  className?: string;
}

export function StudentQRCode({
  studentId,
  firstName,
  lastName,
  email,
  academicLevelType,
  gradeLevel,
  course,
  size = 150,
  showActions = true,
  className = "",
}: StudentQRCodeProps) {
  const [qrCodeDataURL, setQrCodeDataURL] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const generateQR = async () => {
      try {
        setLoading(true);
        setError(null);

        // Create student QR data
        const qrData = {
          type: "LIBRARY_USER",
          userType: "STUDENT",
          // Ensure scanners expecting `userId` can read student QR
          userId: studentId,
          studentId,
          firstName,
          lastName,
          email,
          academicLevelType,
          gradeLevel,
          course,
          timestamp: new Date().getTime(),
        };

        const qrString = JSON.stringify(qrData);
        console.log("Generated student QR data:", qrString);

        const dataURL = await generateQRCodeDataURL(qrString, {
          width: size,
          margin: 2,
          color: {
            dark: "#000000",
            light: "#FFFFFF",
          },
        });

        setQrCodeDataURL(dataURL);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to generate QR code"
        );
        console.error("Student QR code generation error:", err);
      } finally {
        setLoading(false);
      }
    };

    if (studentId && firstName && lastName && email) {
      generateQR();
    }
  }, [
    studentId,
    firstName,
    lastName,
    email,
    academicLevelType,
    gradeLevel,
    course,
    size,
  ]);

  const handleDownload = () => {
    if (!qrCodeDataURL) return;

    const link = document.createElement("a");
    link.href = qrCodeDataURL;
    const fileName = `student-qr-${studentId}.png`;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    if (!qrCodeDataURL) return;

    // Import jsPDF dynamically
    import("jspdf")
      .then(({ default: jsPDF }) => {
        // Create ID card format (standard credit card size)
        const doc = new jsPDF("p", "mm", [85.6, 54]); // Standard credit card size (85.6mm x 54mm)

        // Set font
        doc.setFont("helvetica");

        // Header - Compact
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("KCMI Library System", 42.8, 6, { align: "center" });

        doc.setFontSize(6);
        doc.setFont("helvetica", "normal");
        doc.text("Student ID", 42.8, 9, { align: "center" });

        // QR Code - Left side (compact size)
        try {
          const base64Data = qrCodeDataURL.split(",")[1];
          doc.addImage(base64Data, "PNG", 5, 12, 18, 18); // Compact QR code
        } catch (error) {
          console.error("Error adding QR code image:", error);
        }

        // Student Information - Right side (compact layout)
        let yPosition = 14;
        doc.setFontSize(7);
        doc.setFont("helvetica", "bold");
        doc.text("Student Info", 30, yPosition);

        yPosition += 4;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(5);

        // Truncate long text to fit in available space
        const truncateText = (text: string, maxLength: number) => {
          return text.length > maxLength
            ? text.substring(0, maxLength) + "..."
            : text;
        };

        doc.text(
          `Name: ${truncateText(`${firstName} ${lastName}`, 12)}`,
          30,
          yPosition
        );

        yPosition += 3;
        doc.text(`ID: ${truncateText(studentId, 15)}`, 30, yPosition);

        yPosition += 3;
        doc.text(`Email: ${truncateText(email, 15)}`, 30, yPosition);

        if (academicLevelType) {
          yPosition += 3;
          doc.text(
            `Level: ${truncateText(academicLevelType, 10)}`,
            30,
            yPosition
          );
        }

        if (gradeLevel) {
          yPosition += 3;
          doc.text(`Grade: ${truncateText(gradeLevel, 10)}`, 30, yPosition);
        }

        // Footer - Compact
        yPosition += 6;
        doc.setFontSize(4);
        doc.text("Scan QR for quick identification", 42.8, yPosition, {
          align: "center",
        });

        // Generate PDF blob and open in new tab
        const pdfBlob = doc.output("blob");
        const pdfUrl = URL.createObjectURL(pdfBlob);

        // Open PDF in new tab with proper blob URL handling
        const newWindow = window.open(pdfUrl, "_blank", "noopener,noreferrer");

        // Keep blob URL alive until window is closed or timeout
        const cleanup = () => {
          URL.revokeObjectURL(pdfUrl);
        };

        // Clean up when window is closed
        if (newWindow) {
          newWindow.addEventListener("beforeunload", cleanup);
        }

        // Fallback cleanup after 2 minutes
        setTimeout(cleanup, 120000);
      })
      .catch((error) => {
        console.error("Error generating PDF:", error);
      });
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-sm text-gray-600">
          Generating QR Code...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center text-red-600 ${className}`}>
        <QrCode className="w-8 h-8 mx-auto mb-2 text-red-500" />
        <p className="text-sm">Failed to generate QR code</p>
        <p className="text-xs text-gray-500">{error}</p>
      </div>
    );
  }

  return (
    <div className={`inline-block ${className}`}>
      <div className="border border-gray-300 rounded-lg p-5 bg-white">
        {showActions ? (
          <>
            {/* Header */}
            <div className="text-center mb-5">
              <div className="flex items-center justify-center mb-3">
                <QrCode className="w-5 h-5 text-gray-600 mr-2" />
                <span className="text-sm font-semibold text-gray-800">
                  Student ID
                </span>
              </div>
              <div className="text-xs text-gray-500">KCMI Library System</div>
              <div className="text-xs text-gray-400">
                Kings College of Marbel Inc.
              </div>
            </div>

            {/* QR Code */}
            <div className="flex justify-center mb-5">
              <img
                src={qrCodeDataURL}
                alt={`QR Code for student ${studentId}`}
                className="block border border-gray-200 rounded"
                style={{ width: size, height: size }}
              />
            </div>

            {/* Student Info */}
            <div className="text-center space-y-2 mb-5">
              <div className="font-medium text-gray-800 text-sm">
                {firstName} {lastName}
              </div>
              <div className="text-xs text-gray-600 font-mono bg-gray-50 px-2 py-1 rounded border">
                {studentId}
              </div>
              {academicLevelType && (
                <div className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded border">
                  {academicLevelType.charAt(0).toUpperCase() +
                    academicLevelType.slice(1)}
                  {gradeLevel && ` - ${gradeLevel}`}
                  {course && ` - ${course}`}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                className="text-xs px-3 py-2 h-8 border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                <Download className="w-3 h-3 mr-1" />
                Download
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="text-xs px-3 py-2 h-8 border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                <Printer className="w-3 h-3 mr-1" />
                Print
              </Button>
            </div>
          </>
        ) : (
          /* QR Code Only - No extra info */
          <div className="flex justify-center">
            <img
              src={qrCodeDataURL}
              alt={`QR Code for student ${studentId}`}
              className="block border border-gray-200 rounded"
              style={{ width: size, height: size }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
