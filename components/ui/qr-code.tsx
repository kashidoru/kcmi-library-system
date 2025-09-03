"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  generateQRCodeDataURL,
  generateBookQRData,
  generateBookCopyQRData,
} from "@/lib/qr-utils";
import { Download, Printer } from "lucide-react";

interface QRCodeProps {
  bookId: string;
  isbn: string;
  bookCopyId?: string;
  title?: string;
  copyNumber?: number;
  size?: number;
  showActions?: boolean;
  className?: string;
  hideLabels?: boolean;
  variant?: "default" | "compact";
}

interface BatchQRPrintProps {
  qrCodes: Array<{
    bookId: string;
    isbn: string;
    bookCopyId?: string;
    title?: string;
    copyNumber?: number;
    qrCodeDataURL: string;
  }>;
}

export function QRCode({
  bookId,
  isbn,
  bookCopyId,
  title,
  copyNumber,
  size = 200,
  showActions = true,
  className = "",
  hideLabels = false,
  variant = "default",
}: QRCodeProps) {
  const [qrCodeDataURL, setQrCodeDataURL] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const generateQR = async () => {
      try {
        setLoading(true);
        setError(null);

        const qrData =
          bookCopyId && title
            ? generateBookCopyQRData(bookCopyId, bookId, isbn, title)
            : generateBookQRData(bookId, isbn);

        console.log("Generated QR data:", qrData); // Debug log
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
        console.error("QR code generation error:", err);
      } finally {
        setLoading(false);
      }
    };

    if (bookId && isbn) {
      generateQR();
    }
  }, [bookId, isbn, bookCopyId, title, size]);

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
          const fileName = bookCopyId
            ? `book-copy-qr-${bookCopyId}.png`
            : `book-qr-${bookId}.png`;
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
          const fileName = bookCopyId
            ? `book-copy-qr-${bookCopyId}.png`
            : `book-qr-${bookId}.png`;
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
      const fileName = bookCopyId
        ? `book-copy-qr-${bookCopyId}.png`
        : `book-qr-${bookId}.png`;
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
        const doc = new jsPDF();

        // Set font to Times New Roman
        doc.setFont("helvetica");

        // QR Code Section - Centered and Larger
        let yPosition = 50;

        // Add QR code image - Larger and centered
        try {
          // Convert data URL to base64
          const base64Data = qrCodeDataURL.split(",")[1];
          doc.addImage(base64Data, "PNG", 75, yPosition, 60, 60); // Larger QR code
          yPosition += 80; // More space after QR code
        } catch (error) {
          console.error("Error adding QR code image:", error);
        }

        // Essential Information Only
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(title || "Book Title", 105, yPosition, { align: "center" });

        yPosition += 10;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(`Copy #${copyNumber || "N/A"}`, 105, yPosition, {
          align: "center",
        });

        yPosition += 8;
        doc.setFontSize(9);
        doc.text(`ID: ${bookCopyId || bookId}`, 105, yPosition, {
          align: "center",
        });

        // Generate PDF blob and open in new tab with download button
        const pdfBlob = doc.output("blob");
        const pdfUrl = URL.createObjectURL(pdfBlob);

        // Open PDF directly in new tab - browser will handle download
        window.open(pdfUrl, "_blank");

        // Clean up the URL object after a longer delay
        setTimeout(() => {
          URL.revokeObjectURL(pdfUrl);
        }, 30000); // 30 seconds to allow viewing and downloading
      })
      .catch((error) => {
        console.error("Error generating PDF:", error);
        // Fallback to simple print if jsPDF fails
        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>QR Code - ${bookCopyId || bookId}</title>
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
                    <div><strong>Book ID:</strong> ${bookId}</div>
                    <div><strong>ISBN:</strong> ${isbn}</div>
                    ${
                      bookCopyId
                        ? `<div><strong>Copy ID:</strong> ${bookCopyId}</div>`
                        : ""
                    }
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
      <div
        className={
          variant === "compact"
            ? "border border-gray-300 rounded-md p-1 bg-white"
            : "border-2 border-gray-300 rounded p-2 bg-white"
        }
      >
        <img
          src={qrCodeDataURL}
          alt={`QR Code for book ${bookId}`}
          className="block"
          style={{ width: size, height: size }}
        />
        {!hideLabels && (
          <div className="text-xs text-center mt-1">
            {title && (
              <div className="font-medium text-gray-800 mb-1">{title}</div>
            )}
            {copyNumber && (
              <div className="text-gray-600 mb-1">Copy #{copyNumber}</div>
            )}
            <div className="text-gray-500">{bookCopyId || bookId}</div>
          </div>
        )}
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

// Batch print function for multiple QR codes
export const handleBatchPrint = (qrCodes: BatchQRPrintProps["qrCodes"]) => {
  if (!qrCodes || qrCodes.length === 0) return;

  // Import jsPDF dynamically
  import("jspdf")
    .then(({ default: jsPDF }) => {
      const doc = new jsPDF();
      doc.setFont("helvetica");

      const pageWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const margin = 10; // margin in mm
      const usableWidth = pageWidth - 2 * margin;
      const usableHeight = pageHeight - 2 * margin;

      // Calculate grid dimensions (3x3)
      const gridCols = 3;
      const gridRows = 3;
      const qrWidth = usableWidth / gridCols;
      const qrHeight = usableHeight / gridRows;

      // QR code size (smaller for grid)
      const qrSize = Math.min(qrWidth * 0.6, qrHeight * 0.6); // 60% of cell size

      let currentPage = 0;
      let qrIndex = 0;

      while (qrIndex < qrCodes.length) {
        if (currentPage > 0) {
          doc.addPage();
        }

        // Draw grid for current page
        for (let row = 0; row < gridRows && qrIndex < qrCodes.length; row++) {
          for (let col = 0; col < gridCols && qrIndex < qrCodes.length; col++) {
            const qrCode = qrCodes[qrIndex];

            // Calculate position
            const x = margin + col * qrWidth + (qrWidth - qrSize) / 2;
            const y = margin + row * qrHeight + 10;

            try {
              // Add QR code image
              const base64Data = qrCode.qrCodeDataURL.split(",")[1];
              doc.addImage(base64Data, "PNG", x, y, qrSize, qrSize);

              // Add text below QR code
              const textY = y + qrSize + 5;
              const textX = margin + col * qrWidth + qrWidth / 2;

              // Title (truncated if too long)
              const title = qrCode.title || "Book Title";
              const shortTitle =
                title.length > 20 ? title.substring(0, 17) + "..." : title;

              doc.setFontSize(8);
              doc.setFont("helvetica", "bold");
              doc.text(shortTitle, textX, textY, { align: "center" });

              // Copy number and ID
              doc.setFont("helvetica", "normal");
              doc.setFontSize(7);
              doc.text(
                `Copy #${qrCode.copyNumber || "N/A"}`,
                textX,
                textY + 4,
                { align: "center" }
              );
              doc.text(
                `ID: ${qrCode.bookCopyId || qrCode.bookId}`,
                textX,
                textY + 8,
                { align: "center" }
              );
            } catch (error) {
              console.error("Error adding QR code image:", error);
            }

            qrIndex++;
          }
        }

        currentPage++;
      }

      // Generate PDF blob and open in new tab with download button
      const pdfBlob = doc.output("blob");
      const pdfUrl = URL.createObjectURL(pdfBlob);

      // Open PDF directly in new tab - browser will handle download
      window.open(pdfUrl, "_blank");

      // Clean up the URL object after a longer delay
      setTimeout(() => {
        URL.revokeObjectURL(pdfUrl);
      }, 30000); // 30 seconds to allow viewing and downloading
    })
    .catch((error) => {
      console.error("Error generating batch PDF:", error);
    });
};
