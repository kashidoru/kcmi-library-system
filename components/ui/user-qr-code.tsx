"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { generateQRCodeDataURL, generateUserQRData } from "@/lib/qr-utils";
import { Download, Printer } from "lucide-react";

interface UserQRCodeProps {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "STUDENT" | "TEACHER" | "LIBRARIAN";
  additionalData?: Record<string, any>;
  size?: number;
  showActions?: boolean;
  className?: string;
}

export function UserQRCode({
  userId,
  firstName,
  lastName,
  email,
  role,
  additionalData = {},
  size = 200,
  showActions = true,
  className = "",
}: UserQRCodeProps) {
  const [qrCodeDataURL, setQrCodeDataURL] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const generateQR = async () => {
      try {
        setLoading(true);
        setError(null);

        const qrData = generateUserQRData(
          userId,
          firstName,
          lastName,
          email,
          role,
          additionalData
        );

        console.log("Generated User QR data:", qrData); // Debug log
        const dataURL = await generateQRCodeDataURL(qrData, {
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
        console.error("User QR code generation error:", err);
      } finally {
        setLoading(false);
      }
    };

    if (userId && firstName && lastName && email && role) {
      generateQR();
    }
  }, [userId, firstName, lastName, email, role, additionalData, size]);

  const handleDownload = () => {
    if (!qrCodeDataURL) return;

    try {
      // Convert data URL to blob for better download handling
      const response = fetch(qrCodeDataURL);
      response
        .then((res) => res.blob())
        .then((blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          const fileName = `user-qr-${userId}.png`;
          link.download = fileName;
          link.style.display = "none";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          // Clean up the blob URL
          setTimeout(() => {
            window.URL.revokeObjectURL(url);
          }, 100);
        })
        .catch((error) => {
          console.error("Download error:", error);
          // Fallback to direct download
          const link = document.createElement("a");
          link.href = qrCodeDataURL;
          const fileName = `user-qr-${userId}.png`;
          link.download = fileName;
          link.style.display = "none";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        });
    } catch (error) {
      console.error("Download error:", error);
      // Final fallback
      const link = document.createElement("a");
      link.href = qrCodeDataURL;
      const fileName = `user-qr-${userId}.png`;
      link.download = fileName;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handlePrint = () => {
    if (!qrCodeDataURL) return;

    // Import jsPDF dynamically
    import("jspdf")
      .then(({ default: jsPDF }) => {
        // Create ID card format (larger page size to fit content)
        const doc = new jsPDF('p', 'mm', [100, 65]); // Larger ID card size (100mm x 65mm)

        // Set font
        doc.setFont("helvetica");

        // Header
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("KCMI Library System - Student ID", 50, 10, { align: "center" });
        
        doc.setFontSize(7);
        doc.setFont("helvetica", "normal");
        doc.text("Student QR Code", 50, 15, { align: "center" });

        // QR Code - Left side (smaller to leave more space for text)
        try {
          const base64Data = qrCodeDataURL.split(",")[1];
          doc.addImage(base64Data, "PNG", 8, 20, 20, 20); // Smaller QR code on left
        } catch (error) {
          console.error("Error adding QR code image:", error);
        }

        // Student Information - Right side (narrower text area)
        let yPosition = 22;
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("Student Information", 35, yPosition);
        
        yPosition += 7;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6);
        
        // Truncate long text to fit in available space
        const truncateText = (text: string, maxLength: number) => {
          return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
        };
        
        doc.text(`Name: ${truncateText(`${firstName} ${lastName}`, 15)}`, 35, yPosition);
        
        yPosition += 5;
        doc.text(`ID: ${truncateText(userId, 20)}`, 35, yPosition);
        
        yPosition += 5;
        doc.text(`Email: ${truncateText(email, 18)}`, 35, yPosition);
        
        yPosition += 5;
        doc.text(`Level: ${truncateText(role, 12)}`, 35, yPosition);

        // Footer
        yPosition += 8;
        doc.setFontSize(5);
        doc.text("Scan this QR code for quick student identification", 50, yPosition, { align: "center" });

        // Generate PDF blob and open in new tab with download button
        const pdfBlob = doc.output("blob");
        const pdfUrl = URL.createObjectURL(pdfBlob);

        // Open PDF in new tab with proper blob URL handling
        const newWindow = window.open(pdfUrl, '_blank', 'noopener,noreferrer');
        
        // Keep blob URL alive until window is closed or timeout
        const cleanup = () => {
          URL.revokeObjectURL(pdfUrl);
        };
        
        // Clean up when window is closed
        if (newWindow) {
          newWindow.addEventListener('beforeunload', cleanup);
        }
        
        // Fallback cleanup after 2 minutes
        setTimeout(cleanup, 120000);
      })
      .catch((error) => {
        console.error("Error generating PDF:", error);
        // Fallback to simple print if jsPDF fails
        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>User QR Code - ${userId}</title>
                <style>
                  body { font-family: Arial, sans-serif; margin: 20px; text-align: center; }
                  .qr-container { border: 2px solid #000; padding: 20px; display: inline-block; }
                  @media print { body { margin: 0; } }
                </style>
              </head>
              <body>
                <div class="qr-container">
                  <img src="${qrCodeDataURL}" alt="QR Code" style="max-width: 200px;" />
                  <div style="margin-top: 10px;">
                    <div><strong>Name:</strong> ${firstName} ${lastName}</div>
                    <div><strong>Role:</strong> ${role}</div>
                    <div><strong>ID:</strong> ${userId}</div>
                    <div><strong>Email:</strong> ${email}</div>
                  </div>
                </div>
                <script>
                  // Auto-print when page loads
                  window.onload = function() {
                    window.print();
                    // Close window after printing
                    setTimeout(() => {
                      window.close();
                    }, 1000);
                  };
                </script>
              </body>
            </html>
          `);
          printWindow.document.close();
        }
      });
  };

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        <div className="text-center text-red-600 text-sm">
          <p>QR Code Error</p>
          <p className="text-xs">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-block ${className}`}>
      <div className="border-2 border-gray-300 rounded p-2 bg-white">
        <img
          src={qrCodeDataURL}
          alt={`QR Code for user ${userId}`}
          className="block"
          style={{ width: size, height: size }}
        />
        <div className="text-xs text-center mt-1">
          <div className="font-medium text-gray-800 mb-1">
            {firstName} {lastName}
          </div>
          <div className="text-gray-600 mb-1">{role}</div>
          <div className="text-gray-500">{userId}</div>
        </div>
      </div>

      {showActions && (
        <div className="flex justify-center gap-2 mt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            className="text-xs px-2 py-1"
          >
            <Download className="w-3 h-3 mr-1" />
            Download
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="text-xs px-2 py-1"
            title="Open PDF in new tab"
          >
            <Printer className="w-3 h-3 mr-1" />
            View PDF
          </Button>
        </div>
      )}
    </div>
  );
}
