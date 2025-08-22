import jsPDF from 'jspdf';
import 'jspdf-autotable';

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
