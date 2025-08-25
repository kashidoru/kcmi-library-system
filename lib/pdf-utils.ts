import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateOverdueReport = (data: any) => {
  const doc = new jsPDF();
  
  // Add header
  doc.setFontSize(20);
  doc.text('OVERDUE BOOK REPORT', 105, 20, { align: 'center' });
  
  // Add school information
  doc.setFontSize(12);
  doc.text('School Library Management System', 105, 35, { align: 'center' });
  doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 105, 45, { align: 'center' });
  
  // Add borrower information
  doc.setFontSize(14);
  doc.text('Borrower Information', 20, 65);
  doc.setFontSize(10);
  doc.text(`Name: ${data.borrowerName}`, 20, 75);
  doc.text(`Email: ${data.borrowerEmail}`, 20, 85);
  doc.text(`Role: ${data.borrowerRole}`, 20, 95);
  
  // Add book information
  doc.setFontSize(14);
  doc.text('Book Information', 20, 115);
  doc.setFontSize(10);
  doc.text(`Title: ${data.bookTitle}`, 20, 125);
  doc.text(`Author: ${data.bookAuthor}`, 20, 135);
  doc.text(`Copy Number: #${data.copyNumber}`, 20, 145);
  
  // Add transaction details
  doc.setFontSize(14);
  doc.text('Transaction Details', 20, 165);
  doc.setFontSize(10);
  doc.text(`Transaction ID: ${data.transactionId}`, 20, 175);
  doc.text(`Borrow Date: ${data.borrowDate}`, 20, 185);
  doc.text(`Due Date: ${data.dueDate}`, 20, 195);
  doc.text(`Days Late: ${data.daysLate}`, 20, 205);
  doc.text(`Fine Amount: ₱${data.fineAmount.toFixed(2)}`, 20, 215);
  doc.text(`Initial Condition: ${data.initialCondition}`, 20, 225);
  doc.text(`Notes: ${data.notes || 'None'}`, 20, 235);
  
  // Add footer
  doc.setFontSize(8);
  doc.text('This report was generated automatically by the School Library Management System', 105, 280, { align: 'center' });
  
  // Generate PDF blob and open in new tab instead of downloading
  const pdfBlob = doc.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  
  // Open PDF in new tab (keep URL alive for download)
  const newWindow = window.open(pdfUrl, '_blank', 'noopener,noreferrer');
  if (newWindow) newWindow.focus();
  const safeRevoke = () => URL.revokeObjectURL(pdfUrl);
  newWindow?.addEventListener?.('beforeunload', safeRevoke);
  setTimeout(safeRevoke, 120000);
};

export const generatePaymentReceipt = (data: any) => {
  const doc = new jsPDF();
  
  // Add header
  doc.setFontSize(20);
  doc.text('PAYMENT RECEIPT', 105, 20, { align: 'center' });
  
  // Add school information
  doc.setFontSize(12);
  doc.text('School Library Management System', 105, 35, { align: 'center' });
  doc.text(`Receipt Date: ${new Date().toLocaleDateString()}`, 105, 45, { align: 'center' });
  
  // Add receipt number
  doc.setFontSize(14);
  doc.text(`Receipt #: ${data.id}`, 20, 65);
  
  // Add borrower information
  doc.setFontSize(14);
  doc.text('Borrower Information', 20, 85);
  doc.setFontSize(10);
  doc.text(`Name: ${data.borrowerName}`, 20, 95);
  doc.text(`ID: ${data.borrowerId}`, 20, 105);
  
  // Add book information
  doc.setFontSize(14);
  doc.text('Book Information', 20, 125);
  doc.setFontSize(10);
  doc.text(`Title: ${data.bookTitle}`, 20, 135);
  doc.text(`Transaction ID: ${data.transactionId}`, 20, 145);
  
  // Add payment details
  doc.setFontSize(14);
  doc.text('Payment Details', 20, 165);
  doc.setFontSize(10);
  doc.text(`Fine Amount: ₱${data.fineAmount.toFixed(2)}`, 20, 175);
  doc.text(`Amount Paid: ₱${data.amountPaid.toFixed(2)}`, 20, 185);
  doc.text(`Payment Method: ${data.paymentMethod || 'CASH'}`, 20, 195);
  doc.text(`Date Paid: ${data.datePaid || new Date().toLocaleDateString()}`, 20, 205);
  
  // Add total and change
  const change = (data.amountPaid || 0) - data.fineAmount;
  doc.text(`Change: ₱${change.toFixed(2)}`, 20, 215);
  
  // Add notes
  if (data.notes) {
    doc.text(`Notes: ${data.notes}`, 20, 235);
  }
  
  // Add signature field for librarian
  doc.setFontSize(12);
  doc.text('Librarian Signature:', 20, 250);
  doc.rect(20, 255, 60, 20); // Signature box
  doc.setFontSize(8);
  doc.text('Date: ___________', 20, 280);
  
  // Add footer
  doc.setFontSize(8);
  doc.text('Thank you for your payment. Please keep this receipt for your records.', 105, 290, { align: 'center' });
  
  // Generate PDF blob and open in new tab instead of downloading
  const pdfBlob = doc.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  
  // Open PDF in new tab (keep URL alive for download)
  const newWindow = window.open(pdfUrl, '_blank', 'noopener,noreferrer');
  if (newWindow) newWindow.focus();
  const safeRevoke = () => URL.revokeObjectURL(pdfUrl);
  newWindow?.addEventListener?.('beforeunload', safeRevoke);
  setTimeout(safeRevoke, 120000);
};

export const generateFineReport = (data: any) => {
  const doc = new jsPDF();
  
  // Add header
  doc.setFontSize(20);
  doc.text('FINE MANAGEMENT REPORT', 105, 20, { align: 'center' });
  
  // Add school information
  doc.setFontSize(12);
  doc.text('School Library Management System', 105, 35, { align: 'center' });
  doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 105, 45, { align: 'center' });
  
  // Add fine information
  doc.setFontSize(14);
  doc.text('Fine Information', 20, 65);
  doc.setFontSize(10);
  doc.text(`Fine ID: ${data.id}`, 20, 75);
  doc.text(`Type: ${data.fineType}`, 20, 85);
  doc.text(`Status: ${data.status}`, 20, 95);
  
  // Add borrower information
  doc.setFontSize(14);
  doc.text('Borrower Information', 20, 115);
  doc.setFontSize(10);
  doc.text(`Name: ${data.borrowerName}`, 20, 125);
  doc.text(`ID: ${data.borrowerId}`, 20, 135);
  
  // Add book information
  doc.setFontSize(14);
  doc.text('Book Information', 20, 155);
  doc.setFontSize(10);
  doc.text(`Title: ${data.bookTitle}`, 20, 165);
  doc.text(`Transaction ID: ${data.transactionId}`, 20, 175);
  
  // Add financial details
  doc.setFontSize(14);
  doc.text('Financial Details', 20, 195);
  doc.setFontSize(10);
  doc.text(`Fine Amount: ₱${data.fineAmount.toFixed(2)}`, 20, 205);
  doc.text(`Amount Paid: ₱${data.amountPaid.toFixed(2)}`, 20, 215);
  doc.text(`Amount Due: ₱${data.amountDue.toFixed(2)}`, 20, 225);
  doc.text(`Date Issued: ${data.dateIssued}`, 20, 235);
  if (data.datePaid) {
    doc.text(`Date Paid: ${data.datePaid}`, 20, 245);
  }
  
  // Add notes
  if (data.notes) {
    doc.text(`Notes: ${data.notes}`, 20, 265);
  }
  
  // Add signature field for librarian
  doc.setFontSize(12);
  doc.text('Librarian Signature:', 20, 270);
  doc.rect(20, 275, 60, 20); // Signature box
  doc.setFontSize(8);
  doc.text('Date: ___________', 20, 300);
  
  // Add footer
  doc.setFontSize(8);
  doc.text('This report was generated automatically by the School Library Management System', 105, 280, { align: 'center' });
  
  // Generate PDF blob and open in new tab instead of downloading
  const pdfBlob = doc.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  
  // Open PDF in new tab (keep URL alive for download)
  const newWindow = window.open(pdfUrl, '_blank', 'noopener,noreferrer');
  if (newWindow) newWindow.focus();
  const safeRevoke = () => URL.revokeObjectURL(pdfUrl);
  newWindow?.addEventListener?.('beforeunload', safeRevoke);
  setTimeout(safeRevoke, 120000);
};

export const generateFineStatement = (data: any) => {
  const doc = new jsPDF();
  
  // Add header
  doc.setFontSize(20);
  doc.text('LIBRARY FINE STATEMENT', 105, 20, { align: 'center' });
  
  // Add school information
  doc.setFontSize(12);
  doc.text('School Library Management System', 105, 35, { align: 'center' });
  doc.text(`Date: ${new Date().toLocaleDateString()}`, 105, 45, { align: 'center' });
  
  // Add borrower information
  doc.setFontSize(14);
  doc.text('Borrower Information', 20, 65);
  doc.setFontSize(10);
  doc.text(`Name: ${data.borrowerName}`, 20, 75);
  doc.text(`ID: ${data.borrowerId}`, 20, 85);
  
  // Add fine details
  doc.setFontSize(14);
  doc.text('Fine Details', 20, 105);
  doc.setFontSize(10);
  doc.text(`Fine ID: ${data.id}`, 20, 115);
  doc.text(`Book Title: ${data.bookTitle}`, 20, 125);
  doc.text(`Fine Type: ${data.fineType}`, 20, 135);
  doc.text(`Date Issued: ${data.dateIssued}`, 20, 145);
  
  // Add payment amount (highlighted)
  doc.setFontSize(16);
  doc.text('AMOUNT TO PAY:', 20, 165);
  doc.setFontSize(20);
  doc.text(`₱${data.amountDue.toFixed(2)}`, 20, 180);
  
  // Add payment instructions
  doc.setFontSize(12);
  doc.text('Payment Instructions:', 20, 200);
  doc.setFontSize(10);
  doc.text('1. Take this statement to the cashier', 20, 210);
  doc.text('2. Pay the amount shown above', 20, 220);
  doc.text('3. Get a receipt from the cashier', 20, 230);
  doc.text('4. Return to the library with the receipt', 20, 240);
  doc.text('5. Show the receipt to the librarian for confirmation', 20, 250);
  
  // Add signature field for librarian
  doc.setFontSize(12);
  doc.text('Librarian Signature:', 20, 270);
  doc.rect(20, 275, 60, 20); // Signature box
  doc.setFontSize(8);
  doc.text('Date: ___________', 20, 300);
  
  // Add footer
  doc.setFontSize(8);
  doc.text('This statement was generated by the School Library Management System', 105, 280, { align: 'center' });
  
  // Generate PDF blob and open in new tab instead of downloading
  const pdfBlob = doc.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  
  // Open PDF in new tab
  const newWindow = window.open(pdfUrl, '_blank');
  if (newWindow) {
    newWindow.focus();
  }
  
  // Clean up the URL object after a delay
  setTimeout(() => {
    URL.revokeObjectURL(pdfUrl);
  }, 1000);
};

/**
 * Generate a formal PDF for Reports & Analysis module.
 * Opens in a new tab using a blob URL; letter size, simple text + table.
 */
export const generateReportsAnalysisPDF = (
  reportType: string,
  params: {
    data: any[];
    analytics?: any;
    dateRange?: string;
  }
) => {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });

  const titleMap: Record<string, string> = {
    'total-borrowed': 'Total Borrowed Books Report',
    'most-borrowed': 'Most Borrowed Books Report',
    'unreturned': 'Unreturned Books Report',
    'lost-damaged': 'Lost & Damaged Books Report',
    'overdue-fines': 'Overdue & Fines Report',
    'book-condition': 'Book Condition History Report',
  };

  const title = titleMap[reportType] || 'Library Report';

  // Header
  doc.setFont('Times', 'Normal');
  doc.setFontSize(16);
  doc.text(title, 306, 60, { align: 'center' });
  doc.setFontSize(10);
  const today = new Date();
  doc.text('School Library Management System', 306, 80, { align: 'center' });
  doc.text(`Generated on: ${today.toLocaleDateString()} ${today.toLocaleTimeString()}`, 306, 95, { align: 'center' });
  if (params.dateRange) {
    doc.text(`Date Range: ${params.dateRange}`, 306, 110, { align: 'center' });
  }

  // Analytics summary (if available)
  let y = 140;
  if (params.analytics) {
    doc.setFontSize(11);
    doc.text('Summary', 60, y);
    y += 14;
    doc.setFontSize(10);
    const lines: string[] = [];
    switch (reportType) {
      case 'total-borrowed':
        lines.push(
          `Total Borrows: ${params.analytics.totalBorrows || 0}`,
          `Active Borrows: ${params.analytics.activeBorrows || 0}`,
          `Returned Books: ${params.analytics.returnedBooks || 0}`,
          `Overdue Books: ${params.analytics.overdueBooks || 0}`,
        );
        break;
      case 'most-borrowed':
        lines.push(
          `Total Books: ${params.analytics.totalBooks || 0}`,
          `Average Borrows/Book: ${params.analytics.averageBorrowsPerBook || 0}`,
          `Top Book: ${params.analytics.topBook?.title || 'N/A'} (${params.analytics.topBook?.borrowCount || 0})`,
        );
        break;
      case 'unreturned':
        lines.push(
          `Total Unreturned: ${params.analytics.totalUnreturned || 0}`,
          `Overdue Books: ${params.analytics.overdueBooks || 0}`,
          `Total Fine Amount: ₱${Number(params.analytics.totalFineAmount || 0).toFixed(2)}`,
        );
        break;
      case 'lost-damaged':
        lines.push(
          `Total Reports: ${params.analytics.totalReports || 0}`,
          `Pending: ${params.analytics.pendingReports || 0}`,
          `On Process: ${params.analytics.onProcessReports || 0}`,
          `Resolved: ${params.analytics.resolvedReports || 0}`,
          `Total Replacement Cost: ₱${Number(params.analytics.totalReplacementCost || 0).toFixed(2)}`,
        );
        break;
      case 'overdue-fines':
        lines.push(
          `Total Fines: ${params.analytics.totalFines || 0}`,
          `Total Amount: ₱${Number(params.analytics.totalAmount || 0).toFixed(2)}`,
          `Paid: ${params.analytics.paidFines || 0}`,
          `Unpaid: ${params.analytics.unpaidFines || 0}`,
        );
        break;
      case 'book-condition':
        lines.push(
          `Total Records: ${params.analytics.totalRecords || 0}`,
          `Excellent: ${params.analytics.excellentCondition || 0}`,
          `Good: ${params.analytics.goodCondition || 0}`,
          `Fair: ${params.analytics.fairCondition || 0}`,
          `Poor: ${params.analytics.poorCondition || 0}`,
        );
        break;
    }
    lines.forEach((line) => { doc.text(line, 80, y); y += 12; });
  }

  // Detail table (first 50 rows to keep page concise)
  const rows = (params.data || []).slice(0, 50);
  const head: string[][] = [];
  const body: (string | number)[][] = [];

  const safe = (v: any) => (v === undefined || v === null ? '' : String(v));

  switch (reportType) {
    case 'total-borrowed': {
      head.push(['Book Title', 'Borrower', 'Borrow Date', 'Due Date', 'Status']);
      rows.forEach((r: any) => {
        body.push([
          safe(r.book?.title || 'Unknown'),
          safe(r.user ? `${r.user.firstName} ${r.user.lastName}` : 'Unknown'),
          safe(new Date(r.borrowDate).toLocaleDateString()),
          safe(new Date(r.dueDate).toLocaleDateString()),
          safe(r.status),
        ]);
      });
      break;
    }
    case 'most-borrowed': {
      head.push(['Book Title', 'Author', 'Category', 'Borrow Count', 'Total Copies']);
      rows.forEach((b: any) => {
        const borrowCount = Number(b.borrowCount) || 0;
        body.push([
          safe(b.title || 'Unknown'),
          safe(b.author || 'Unknown'),
          safe(b.category || 'Uncategorized'),
          borrowCount,
          safe(b.copies?.length || 0),
        ]);
      });
      break;
    }
    case 'unreturned': {
      head.push(['Book Title', 'Borrower', 'Borrow Date', 'Due Date', 'Overdue', 'Fine']);
      rows.forEach((r: any) => {
        const overdue = new Date(r.dueDate) < new Date();
        body.push([
          safe(r.book?.title || 'Unknown'),
          safe(r.user ? `${r.user.firstName} ${r.user.lastName}` : 'Unknown'),
          safe(new Date(r.borrowDate).toLocaleDateString()),
          safe(new Date(r.dueDate).toLocaleDateString()),
          overdue ? 'Yes' : 'No',
          overdue ? `₱${Number(r.fine?.amount || 0).toFixed(2)}` : '-',
        ]);
      });
      break;
    }
    case 'overdue-fines': {
      head.push(['Fine Type', 'Borrower', 'Amount', 'Status', 'Date Issued']);
      rows.forEach((f: any) => {
        body.push([
          safe(f.fineType),
          safe(f.user ? `${f.user.firstName} ${f.user.lastName}` : 'Unknown'),
          `₱${Number(f.amount || 0).toFixed(2)}`,
          safe(f.status),
          safe(new Date(f.dateIssued).toLocaleDateString()),
        ]);
      });
      break;
    }
    case 'lost-damaged': {
      head.push(['Type', 'Book Title', 'Borrower', 'Status', 'Replacement Cost']);
      rows.forEach((r: any) => {
        body.push([
          safe(r.reportType),
          safe(r.bookTitle),
          safe(r.borrowerName),
          safe(r.status === 'RESOLVED' && r.resolutionType === 'FINE_PAID' ? 'On Process' : r.status),
          `₱${Number(r.replacementCost || 0).toFixed(2)}`,
        ]);
      });
      break;
    }
    case 'book-condition': {
      head.push(['Book Title', 'Previous', 'New', 'Change Date', 'Notes']);
      rows.forEach((rec: any) => {
        body.push([
          safe(rec.bookTitle || 'Unknown'),
          safe(rec.previousCondition || 'Unknown'),
          safe(rec.newCondition || 'Unknown'),
          safe(new Date(rec.changeDate).toLocaleDateString()),
          safe(rec.reason || '—'),
        ]);
      });
      break;
    }
  }

  if (head.length > 0) {
    autoTable(doc as any, {
      head,
      body,
      startY: y + 6,
      theme: 'plain',
      styles: { font: 'Times', fontSize: 9, cellPadding: 4 },
      headStyles: { fontStyle: 'bold' },
    });
  }

  // Footer
  const footerY = 760;
  doc.setFontSize(8);
  doc.text('This report is system-generated.', 306, footerY, { align: 'center' });

  // Open PDF in new tab (keep URL alive for download)
  const pdfBlob = doc.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  const newWindow = window.open(pdfUrl, '_blank', 'noopener,noreferrer');
  if (newWindow) newWindow.focus();
  const safeRevoke = () => URL.revokeObjectURL(pdfUrl);
  newWindow?.addEventListener?.('beforeunload', safeRevoke);
  setTimeout(safeRevoke, 120000);
};