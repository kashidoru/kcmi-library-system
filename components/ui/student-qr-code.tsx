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
        const doc = new jsPDF();

        // Set font to Times New Roman
        doc.setFont("helvetica");

        // Student QR Code Section - Centered and Professional
        let yPosition = 30;

        // Add title
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text("KCMI Library System - Student ID", 105, yPosition, {
          align: "center",
        });
        yPosition += 10;

        // Add subtitle
        doc.setFontSize(12);
        doc.setFont("helvetica", "normal");
        doc.text("Student QR Code", 105, yPosition, { align: "center" });
        yPosition += 15;

        // Add QR code image
        try {
          const base64Data = qrCodeDataURL.split(",")[1];
          doc.addImage(base64Data, "PNG", 75, yPosition, 60, 60);
          yPosition += 80;
        } catch (error) {
          console.error("Error adding QR code image:", error);
        }

        // Student Information
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Student Information", 105, yPosition, { align: "center" });
        yPosition += 10;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(`Name: ${firstName} ${lastName}`, 20, yPosition);
        yPosition += 8;
        doc.text(`ID: ${studentId}`, 20, yPosition);
        yPosition += 8;
        doc.text(`Email: ${email}`, 20, yPosition);
        yPosition += 8;

        if (academicLevelType) {
          doc.text(`Level: ${academicLevelType}`, 20, yPosition);
          yPosition += 8;
        }

        if (gradeLevel) {
          doc.text(`Grade: ${gradeLevel}`, 20, yPosition);
          yPosition += 8;
        }

        if (course) {
          doc.text(`Course: ${course}`, 20, yPosition);
          yPosition += 8;
        }

        // Footer
        yPosition += 10;
        doc.setFontSize(8);
        doc.text(
          "Scan this QR code for quick student identification",
          105,
          yPosition,
          { align: "center" }
        );

        // Generate PDF blob and open in new tab
        const pdfBlob = doc.output("blob");
        const pdfUrl = URL.createObjectURL(pdfBlob);

        // Open PDF in new tab
        const newWindow = window.open(pdfUrl, "_blank");

        // Clean up the URL object after a delay
        setTimeout(() => {
          URL.revokeObjectURL(pdfUrl);
        }, 1000);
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
