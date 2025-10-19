"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Plus,
  Search,
  Filter,
  History,
  TrendingUp,
  TrendingDown,
  Loader2,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import {
  getValidConditionOptions,
  isValidConditionChange,
  getConditionChangeErrorMessage,
  getConditionDisplayInfo,
  type BookCondition,
} from "../utils/condition-validation";

interface ConditionChange {
  id: string;
  bookCopyId: string;
  bookTitle: string;
  copyNumber: number;
  previousCondition: BookCondition;
  newCondition: BookCondition;
  reason: string;
  librarianId: string;
  librarianName: string;
  changeDate: string;
  severity: "IMPROVEMENT" | "DETERIORATION" | "MAINTENANCE" | "RECOVERY";
  isRecovery?: boolean;
}

interface BookCopy {
  id: string;
  bookId: string;
  copyNumber: number;
  condition: BookCondition;
  status: string;
  location: string;
  qr: string;
  dateAcquired: string;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string;
    qrCode: string;
  };
}

export function BookConditionHistory() {
  const { user } = useAuth();
  const [conditionHistory, setConditionHistory] = useState<ConditionChange[]>(
    []
  );
  const [bookCopies, setBookCopies] = useState<BookCopy[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedBookCopy, setSelectedBookCopy] = useState<BookCopy | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [bookCopySearchTerm, setBookCopySearchTerm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string>("");

  // Form states
  const [formData, setFormData] = useState({
    bookCopyId: "",
    newCondition: "" as BookCondition | "",
    reason: "",
  });

  // Filter book copies based on search term
  const filteredBookCopies = bookCopies.filter(
    (bookCopy) =>
      bookCopy.book.title
        .toLowerCase()
        .includes(bookCopySearchTerm.toLowerCase()) ||
      bookCopy.book.author
        .toLowerCase()
        .includes(bookCopySearchTerm.toLowerCase()) ||
      bookCopy.book.isbn
        .toLowerCase()
        .includes(bookCopySearchTerm.toLowerCase()) ||
      bookCopy.copyNumber.toString().includes(bookCopySearchTerm)
  );

  // Fetch condition history from API
  const fetchConditionHistory = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/book-condition-history");
      if (!response.ok) {
        throw new Error("Failed to fetch condition history");
      }
      const data = await response.json();
      setConditionHistory(data);
    } catch (error) {
      console.error("Error fetching condition history:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Failed to fetch condition history"
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch books for dropdown
  const fetchBookCopies = async () => {
    try {
      const response = await fetch("/api/book-copies");
      if (response.ok) {
        const data: BookCopy[] = await response.json();
        setBookCopies(data);
      }
    } catch (error) {
      console.error("Error fetching book copies:", error);
    }
  };

  useEffect(() => {
    fetchConditionHistory();
    fetchBookCopies();
  }, []);

  const handleAddConditionChange = async () => {
    if (
      !formData.bookCopyId ||
      !formData.newCondition ||
      !formData.reason ||
      formData.bookCopyId === "placeholder"
    ) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    // Validate condition change
    if (selectedBookCopy && formData.newCondition) {
      const isValid = isValidConditionChange(
        selectedBookCopy.condition,
        formData.newCondition as BookCondition
      );

      if (!isValid) {
        const errorMessage = getConditionChangeErrorMessage(
          selectedBookCopy.condition,
          formData.newCondition as BookCondition
        );
        setValidationError(errorMessage);
        toast({
          title: "Invalid Condition Change",
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }
    }

    if (isSubmitting) return;

    setIsSubmitting(true);
    setValidationError("");

    try {
      // Call the book copy condition update API which updates both the copy and creates history
      const response = await fetch(
        `/api/book-copies/${formData.bookCopyId}/condition`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            condition: formData.newCondition,
            reason: formData.reason,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || "Failed to update book copy condition"
        );
      }

      // Refresh the data
      await fetchConditionHistory();
      await fetchBookCopies();

      toast({
        title: "Success",
        description: "Book condition updated successfully.",
      });

      setIsAddDialogOpen(false);
      setFormData({ bookCopyId: "", newCondition: "", reason: "" });
      setSelectedBookCopy(null);
      setValidationError("");
    } catch (error) {
      console.error("Error updating book condition:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to update book condition.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSeverity = (
    previous: BookCopy["condition"],
    current: BookCopy["condition"]
  ): "IMPROVEMENT" | "DETERIORATION" | "MAINTENANCE" => {
    const conditionOrder = ["DAMAGED", "POOR", "FAIR", "GOOD", "EXCELLENT"];
    const previousIndex = conditionOrder.indexOf(previous);
    const currentIndex = conditionOrder.indexOf(current);

    if (currentIndex > previousIndex) return "IMPROVEMENT";
    if (currentIndex < previousIndex) return "DETERIORATION";
    return "MAINTENANCE";
  };

  const getConditionBadge = (condition: BookCondition) => {
    const conditionInfo = getConditionDisplayInfo(condition);

    switch (condition) {
      case "EXCELLENT":
        return (
          <Badge className="bg-emerald-500 hover:bg-emerald-600">
            {conditionInfo.emoji} {conditionInfo.label}
          </Badge>
        );
      case "GOOD":
        return (
          <Badge className="bg-green-500 hover:bg-green-600 text-white">
            {conditionInfo.emoji} {conditionInfo.label}
          </Badge>
        );
      case "FAIR":
        return (
          <Badge className="bg-yellow-300 text-yellow-900 border-yellow-300">
            {conditionInfo.emoji} {conditionInfo.label}
          </Badge>
        );
      case "POOR":
        return (
          <Badge className="bg-orange-500 hover:bg-orange-600 text-white">
            {conditionInfo.emoji} {conditionInfo.label}
          </Badge>
        );
      case "DAMAGED":
        return (
          <Badge variant="destructive">
            {conditionInfo.emoji} {conditionInfo.label}
          </Badge>
        );
      default:
        return <Badge variant="outline">{condition}</Badge>;
    }
  };

  const getSeverityBadge = (
    severity: ConditionChange["severity"],
    isRecovery?: boolean
  ) => {
    if (isRecovery || severity === "RECOVERY") {
      return (
        <Badge className="bg-blue-500 hover:bg-blue-600 text-white flex items-center gap-1">
          <History className="w-3 h-3" />
          Recovery
        </Badge>
      );
    }

    switch (severity) {
      case "IMPROVEMENT":
        return (
          <Badge className="bg-green-500 hover:bg-green-600 text-white flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Improvement
          </Badge>
        );
      case "DETERIORATION":
        return (
          <Badge className="bg-red-500 hover:bg-red-600 text-white flex items-center gap-1">
            <TrendingDown className="w-3 h-3" />
            Deterioration
          </Badge>
        );
      case "MAINTENANCE":
        return (
          <Badge variant="outline" className="flex items-center gap-1">
            <History className="w-3 h-3" />
            Maintenance
          </Badge>
        );
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  const filteredHistory = conditionHistory.filter((change) => {
    const matchesSearch =
      searchTerm === "" ||
      change.bookTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      change.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      change.librarianName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCondition =
      conditionFilter === "all" ||
      change.newCondition.toLowerCase() === conditionFilter;

    const matchesSeverity =
      severityFilter === "all" ||
      change.severity.toLowerCase() === severityFilter;

    const matchesDate =
      dateFilter === "" || change.changeDate.includes(dateFilter);

    return matchesSearch && matchesCondition && matchesSeverity && matchesDate;
  });

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading condition history...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Book Condition History
          </h1>
          <p className="text-gray-600">
            Track and manage historical records of book condition changes
          </p>
        </div>

        <Dialog
          open={isAddDialogOpen}
          onOpenChange={(open) => {
            setIsAddDialogOpen(open);
            if (!open) {
              // Reset form when dialog closes
              setFormData({ bookCopyId: "", newCondition: "", reason: "" });
              setSelectedBookCopy(null);
              setValidationError("");
            }
          }}
        >
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                setFormData({ bookCopyId: "", newCondition: "", reason: "" });
                setSelectedBookCopy(null);
                setValidationError("");
              }}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Plus className="w-4 h-4 mr-2" />
              )}
              {isSubmitting ? "Processing..." : "Record Condition Change"}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Record Condition Change</DialogTitle>
              <DialogDescription>
                Update the condition of a book and provide a reason for the
                change.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="bookCopyId">Select Book Copy</Label>
                <Input
                  placeholder="Search by title, author, ISBN, or copy number..."
                  value={bookCopySearchTerm}
                  onChange={(e) => setBookCopySearchTerm(e.target.value)}
                  className="mb-2"
                />
                <Select
                  value={formData.bookCopyId}
                  onValueChange={(value) => {
                    const bookCopy = bookCopies.find(
                      (copy) => copy.id === value
                    );
                    setSelectedBookCopy(bookCopy || null);
                    setFormData((prev) => ({
                      ...prev,
                      bookCopyId: value,
                      newCondition: "", // Reset condition when book copy changes
                    }));
                    setValidationError(""); // Clear validation error
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a book copy" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredBookCopies.map((bookCopy) => (
                      <SelectItem key={bookCopy.id} value={bookCopy.id}>
                        {bookCopy.book.title} - Copy {bookCopy.copyNumber} -{" "}
                        {getConditionDisplayInfo(bookCopy.condition).emoji}{" "}
                        {getConditionDisplayInfo(bookCopy.condition).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="newCondition">New Condition</Label>
                {selectedBookCopy && (
                  <div className="text-sm text-gray-600 mb-2">
                    Current condition:{" "}
                    {getConditionDisplayInfo(selectedBookCopy.condition).emoji}{" "}
                    {getConditionDisplayInfo(selectedBookCopy.condition).label}
                  </div>
                )}
                <Select
                  value={formData.newCondition}
                  onValueChange={(value) => {
                    setFormData((prev) => ({
                      ...prev,
                      newCondition: value as BookCondition,
                    }));
                    setValidationError(""); // Clear validation error when condition changes
                  }}
                  disabled={!selectedBookCopy}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        selectedBookCopy
                          ? "Select new condition"
                          : "Select a book copy first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedBookCopy ? (
                      getValidConditionOptions(selectedBookCopy.condition).map(
                        (condition: BookCondition) => {
                          const conditionInfo =
                            getConditionDisplayInfo(condition);
                          const isCurrentCondition =
                            condition === selectedBookCopy.condition;
                          return (
                            <SelectItem
                              key={condition}
                              value={condition}
                              disabled={isCurrentCondition}
                            >
                              {conditionInfo.emoji} {conditionInfo.label}
                              {isCurrentCondition && " (Current)"}
                            </SelectItem>
                          );
                        }
                      )
                    ) : (
                      <SelectItem value="placeholder" disabled>
                        Select a book copy first
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {validationError && (
                  <div className="text-sm text-red-600 bg-red-50 p-2 rounded border border-red-200">
                    {validationError}
                  </div>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="reason">Reason for Change</Label>
                <Textarea
                  id="reason"
                  placeholder="Describe the reason for the condition change..."
                  value={formData.reason}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleAddConditionChange}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Recording Change...
                  </>
                ) : (
                  "Record Change"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filter */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Search and Filter Condition History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Input
                placeholder="Search by book title, reason, or librarian..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select value={conditionFilter} onValueChange={setConditionFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by condition" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Conditions</SelectItem>
                <SelectItem value="excellent">🟢 Excellent</SelectItem>
                <SelectItem value="good">🟡 Good</SelectItem>
                <SelectItem value="fair">🟠 Fair</SelectItem>
                <SelectItem value="poor">🔴 Poor</SelectItem>
                <SelectItem value="damaged">⚫ Damaged</SelectItem>
              </SelectContent>
            </Select>

            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Changes</SelectItem>
                <SelectItem value="recovery">🔄 Recovery</SelectItem>
                <SelectItem value="improvement">📈 Improvement</SelectItem>
                <SelectItem value="deterioration">📉 Deterioration</SelectItem>
                <SelectItem value="maintenance">🔧 Maintenance</SelectItem>
              </SelectContent>
            </Select>

            <div>
              <Input
                type="date"
                placeholder="Filter by date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Condition History Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Condition Change History</h3>
            <p className="text-sm text-gray-600">
              {filteredHistory.length} changes found
            </p>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Book</TableHead>
              <TableHead>Condition Change</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Librarian</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredHistory.map((change) => (
              <TableRow key={change.id}>
                <TableCell>
                  <div>
                    <div className="font-medium">{change.bookTitle}</div>
                    <div className="text-sm text-gray-600">
                      Copy {change.copyNumber}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {getConditionBadge(change.previousCondition)}
                    <span className="text-gray-400">→</span>
                    {getConditionBadge(change.newCondition)}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="max-w-xs">
                    <p className="text-sm text-gray-800">{change.reason}</p>
                  </div>
                </TableCell>
                <TableCell>
                  {getSeverityBadge(change.severity, change.isRecovery)}
                </TableCell>
                <TableCell>
                  <div className="text-sm">
                    <div className="font-medium">{change.librarianName}</div>
                    <div className="text-gray-600">
                      ID: {change.librarianId}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-sm">
                    {new Date(change.changeDate).toLocaleDateString()}
                    <div className="text-gray-600">
                      {new Date(change.changeDate).toLocaleTimeString()}
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filteredHistory.length === 0 && (
          <div className="p-8 text-center">
            <History className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No condition changes found
            </h3>
            <p className="text-gray-600">
              Try adjusting your search criteria or filters.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
