"use client";

import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { Button } from "@/components/ui/button";
import { Camera, CameraOff } from "lucide-react";
import { parseLibraryQRData } from "@/lib/qr-utils";

interface QRScannerProps {
  onScan: (data: any) => void;
  onError?: (error: string) => void;
  isActive?: boolean;
  className?: string;
}

export function QRScanner({
  onScan,
  onError,
  isActive = false,
  className = "",
}: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const elementId = "qr-reader";

  useEffect(() => {
    if (isActive && isScanning) {
      startScanner();
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [isActive, isScanning]);

  const startScanner = () => {
    if (scannerRef.current) return;

    console.log("Starting QR scanner..."); // Debug log

    try {
      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
        showTorchButtonIfSupported: true,
        showZoomSliderIfSupported: true,
        defaultZoomValueIfSupported: 2,
        // Add experimental features to fix MultiFormat Readers issue
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
        // Suppress verbose logging to reduce console noise
        verbose: false,
      };

      const scanner = new Html5QrcodeScanner(elementId, config, false);

      scanner.render(
        (decodedText: string) => {
          console.log("QR Scanner received:", decodedText); // Debug log
          // Successfully scanned QR code
          const libraryData = parseLibraryQRData(decodedText);
          console.log("Parsed library data:", libraryData); // Debug log

          if (libraryData) {
            // Valid library QR code (book or book copy)
            onScan(libraryData);
            setError(null);
            // Don't stop scanner automatically - let user control it
          } else {
            // Invalid QR code format
            const errorMsg =
              "Invalid QR code. Please scan a library book or book copy QR code.";
            setError(errorMsg);
            onError?.(errorMsg);
          }
        },
        (errorMessage: string) => {
          // Handle scan errors (but don't show for every frame)
          // Suppress common scanning errors that occur during normal operation
          const suppressedErrors = [
            "NotFoundException",
            "No MultiFormat Readers were able to detect the code",
            "QR code parse error",
          ];
          
          const shouldSuppress = suppressedErrors.some((suppressed) =>
            errorMessage.includes(suppressed)
          );

          if (!shouldSuppress) {
            console.error("QR scan error:", errorMessage);

            // Check for camera permission errors
            if (
              errorMessage.includes("NotAllowedError") ||
              errorMessage.includes("PermissionDeniedError")
            ) {
              setError(
                "Camera permission denied. Please allow camera access and try again."
              );
              onError?.(
                "Camera permission denied. Please allow camera access and try again."
              );
            } else if (
              errorMessage.includes("NotFoundError") ||
              errorMessage.includes("NotReadableError")
            ) {
              setError(
                "Camera not found or not accessible. Please check your camera settings."
              );
              onError?.(
                "Camera not found or not accessible. Please check your camera settings."
              );
            }
          }
        }
      );

      scannerRef.current = scanner;
    } catch (error) {
      console.error("Error starting QR scanner:", error);
      setError(
        `Failed to start scanner: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
      onError?.(
        `Failed to start scanner: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      try {
        scannerRef.current.clear();
      } catch (error) {
        console.error("Error stopping scanner:", error);
      }
      scannerRef.current = null;
    }
  };

  const toggleScanner = () => {
    if (isScanning) {
      setIsScanning(false);
      setError(null);
    } else {
      setIsScanning(true);
    }
  };

  return (
    <div className={`qr-scanner-container ${className}`}>
      <div className="flex flex-col items-center space-y-4">
        <Button
          onClick={toggleScanner}
          variant={isScanning ? "destructive" : "default"}
          size="lg"
          className="flex items-center gap-2"
        >
          {isScanning ? (
            <>
              <CameraOff className="w-5 h-5" />
              Stop Camera
            </>
          ) : (
            <>
              <Camera className="w-5 h-5" />
              Start Camera Scanner
            </>
          )}
        </Button>

        {error && (
          <div className="text-red-600 text-sm bg-red-50 p-3 rounded border">
            {error}
          </div>
        )}

        {isScanning && (
          <div className="w-full max-w-md mx-auto">
            <div className="border-2 border-blue-500 rounded-lg p-4 bg-white">
              <div id={elementId} className="w-full"></div>
            </div>
            <p className="text-sm text-gray-600 mt-2 text-center">
              Point your camera at a book or user QR code to scan
            </p>
          </div>
        )}

        {!isScanning && !error && (
          <div className="text-center text-gray-500">
            <Camera className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">
              Click &quot;Start Camera Scanner&quot; to scan book and user QR
              codes
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
