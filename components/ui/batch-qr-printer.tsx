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
import { generateQRCodeDataURL, generateBookCopyQRData } from "@/lib/qr-utils";
import { handleBatchPrint } from "@/components/ui/qr-code";
import { Printer, QrCode, Search } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

interface BookCopy {
  id: string;
  bookId: string;
  copyNumber: number;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR" | "DAMAGED";
  status: "AVAILABLE" | "BORROWED" | "RESERVED" | "LOST" | "DAMAGED";
  location: string;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
  };
}

interface BatchQRPrinterProps {
  bookCopies: BookCopy[];
  onClose?: () => void;
}

export function BatchQRPrinter({ bookCopies, onClose }: BatchQRPrinterProps) {
  const [selectedCopies, setSelectedCopies] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredCopies, setFilteredCopies] = useState<BookCopy[]>(bookCopies);
  const [isGenerating, setIsGenerating] = useState(false);

  // Debug logging
  console.log("BatchQRPrinter received bookCopies:", bookCopies.length);
  console.log("Current filteredCopies:", filteredCopies.length);
  console.log("Current selectedCopies:", selectedCopies.size);

  useEffect(() => {
    const filtered = bookCopies.filter(
      (copy) =>
        copy.book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        copy.book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
        copy.book.isbn.includes(searchTerm) ||
        copy.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredCopies(filtered);
  }, [searchTerm, bookCopies]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCopies(new Set(filteredCopies.map((copy) => copy.id)));
    } else {
      setSelectedCopies(new Set());
    }
  };

  const handleSelectCopy = (copyId: string, checked: boolean) => {
    console.log("Selecting copy:", copyId, "checked:", checked);
    const newSelected = new Set(selectedCopies);
    if (checked) {
      newSelected.add(copyId);
    } else {
      newSelected.delete(copyId);
    }
    setSelectedCopies(newSelected);
    console.log("Updated selection:", Array.from(newSelected));
  };

  const handleRowClick = (copyId: string) => {
    console.log("Row clicked for copy:", copyId);
    const isCurrentlySelected = selectedCopies.has(copyId);
    handleSelectCopy(copyId, !isCurrentlySelected);
  };

  const generateQRCode = async (copy: BookCopy): Promise<string> => {
    const qrData = generateBookCopyQRData(
      copy.id,
      copy.bookId,
      copy.book.isbn,
      copy.book.title
    );
    return await generateQRCodeDataURL(qrData, {
      width: 200,
      margin: 1,
    });
  };

  const handlePrintSelected = async () => {
    console.log("Print button clicked! Selected copies:", selectedCopies.size);

    if (selectedCopies.size === 0) {
      toast({
        title: "No copies selected",
        description: "Please select at least one book copy to print QR codes.",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);

    try {
      const selectedCopyObjects = filteredCopies.filter((copy) =>
        selectedCopies.has(copy.id)
      );
      const qrCodes: Array<{
        bookId: string;
        isbn: string;
        bookCopyId?: string;
        title?: string;
        copyNumber?: number;
        qrCodeDataURL: string;
      }> = [];

      // Generate all QR codes
      for (const copy of selectedCopyObjects) {
        const dataURL = await generateQRCode(copy);
        qrCodes.push({
          bookId: copy.bookId,
          isbn: copy.book.isbn,
          bookCopyId: copy.id,
          title: copy.book.title,
          copyNumber: copy.copyNumber,
          qrCodeDataURL: dataURL,
        });
      }

      // Use the new batch print function
      try {
        handleBatchPrint(qrCodes);
        toast({
          title: "QR codes generated",
          description: `Successfully generated ${selectedCopies.size} QR codes for printing.`,
        });
      } catch (printError) {
        console.error("Error in handleBatchPrint:", printError);
        toast({
          title: "Error printing QR codes",
          description: "Failed to open print dialog. Please try again.",
          variant: "destructive",
        });
      }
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

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return "default";
      case "BORROWED":
        return "secondary";
      case "RESERVED":
        return "outline";
      case "LOST":
      case "DAMAGED":
        return "destructive";
      default:
        return "default";
    }
  };

  return (
    <Dialog onOpenChange={(open) => !open && onClose?.()}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <QrCode className="w-4 h-4" />
          Batch Print QR Codes
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl w-[90vw] max-h-[90vh] overflow-hidden z-[60] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Print QR Codes for Book Copies</DialogTitle>
          <DialogDescription>
            Select book copies to generate and print their QR codes. Each QR
            code will contain the specific copy ID.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 flex-1 flex flex-col min-h-0">
          <div className="flex items-center gap-2 flex-shrink-0">
            <Search className="w-4 h-4 text-gray-500" />
            <Input
              placeholder="Search by title, author, ISBN, or copy ID..."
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
                          selectedCopies.size === filteredCopies.length &&
                          filteredCopies.length > 0
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="bg-slate-50 text-slate-700 font-semibold">
                      Title
                    </TableHead>
                    <TableHead className="bg-slate-50 text-slate-700 font-semibold">
                      Copy #
                    </TableHead>
                    <TableHead className="bg-slate-50 text-slate-200 font-semibold">
                      Status
                    </TableHead>
                    <TableHead className="bg-slate-50 text-slate-700 font-semibold">
                      Condition
                    </TableHead>
                    <TableHead className="bg-slate-50 text-slate-700 font-semibold">
                      Location
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCopies.map((copy) => (
                    <TableRow
                      key={copy.id}
                      className={`hover:bg-slate-50 cursor-pointer border-slate-200 ${
                        selectedCopies.has(copy.id)
                          ? "bg-blue-50 border-l-4 border-blue-500"
                          : ""
                      }`}
                      onClick={() => handleRowClick(copy.id)}
                    >
                      <TableCell
                        className="w-12"
                        onClick={(e) => {
                          e.stopPropagation();
                          console.log("Checkbox cell clicked for:", copy.id);
                        }}
                      >
                        <Checkbox
                          checked={selectedCopies.has(copy.id)}
                          onCheckedChange={(checked) => {
                            console.log(
                              "Checkbox changed for:",
                              copy.id,
                              "to:",
                              checked
                            );
                            handleSelectCopy(copy.id, checked as boolean);
                          }}
                          className="cursor-pointer"
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{copy.book.title}</div>
                          <div className="text-sm text-gray-500">
                            by {copy.book.author}
                          </div>
                          <div className="text-xs text-gray-400">
                            ISBN: {copy.book.isbn}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        #{copy.copyNumber}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(copy.status)}>
                          {copy.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{copy.condition}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{copy.location}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              {selectedCopies.size} of {filteredCopies.length} copies selected
            </span>
            <span>{filteredCopies.length} copies available</span>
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
              <span className="font-medium">{selectedCopies.size}</span> of{" "}
              <span className="font-medium">{filteredCopies.length}</span>{" "}
              copies selected
            </div>
          </div>

          {/* Compact Selection Summary */}
          {selectedCopies.size > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg flex-shrink-0">
              <div className="px-3 py-2 border-b border-slate-200 bg-slate-100 rounded-t-lg">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-800">
                    Selected: {selectedCopies.size} copies
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span className="bg-white px-2 py-1 rounded border">
                      {Array.from(selectedCopies)
                        .slice(0, 3)
                        .map((copyId) => {
                          const copy = filteredCopies.find(
                            (c) => c.id === copyId
                          );
                          return copy ? (
                            <span key={copyId} className="inline-block mr-2">
                              {copy.book.title} #{copy.copyNumber}
                            </span>
                          ) : null;
                        })}
                      {selectedCopies.size > 3 && (
                        <span className="text-slate-500">
                          +{selectedCopies.size - 3} more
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
                {selectedCopies.size}
              </span>{" "}
              copies selected for QR generation
            </div>
            <Button
              onClick={handlePrintSelected}
              disabled={selectedCopies.size === 0 || isGenerating}
              className="gap-2"
              size="lg"
            >
              <Printer className="w-4 h-4" />
              {isGenerating
                ? `Generating ${selectedCopies.size} QR codes...`
                : `Generate & Print ${selectedCopies.size} QR Codes`}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
