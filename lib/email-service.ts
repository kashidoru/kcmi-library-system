import nodemailer from "nodemailer";

// Gmail configuration using environment variables
const createGmailTransporter = () => {
  // Support multiple env var names to match existing project config
  const user = process.env.EMAIL_USER || process.env.GMAIL_USER;
  const pass = process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_PASS;
  if (!user || !pass) {
    throw new Error("Email credentials not configured. Set EMAIL_USER and EMAIL_PASS.");
  }
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Alternative Gmail setup using different port
const createGmailTransporterAlt = () => {
  // Support multiple env var names to match existing project config
  const user = process.env.EMAIL_USER || process.env.GMAIL_USER;
  const pass = process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_PASS;
  if (!user || !pass) {
    throw new Error("Email credentials not configured. Set EMAIL_USER and EMAIL_PASS.");
  }
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user,
      pass,
    }
  });
};

export async function sendUserApprovalEmail(
  userEmail: string,
  firstName: string,
  lastName: string,
  approvalType: 'account' | 'studentPhoto' | 'idPhoto',
  action: 'approved' | 'rejected',
  rejectionReason?: string
) {
  try {
    // Try multiple Gmail configurations
    let emailSent = false;

    // Try Gmail method 1 (standard)
    const gmailTransporter = createGmailTransporter();
    try {
      
      let subject = '';
      let content = '';
      
      if (approvalType === 'account') {
        subject = `Account ${action === 'approved' ? 'Approved' : 'Rejected'} - KCMI Library System`;
        content = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0;">KCMI Library System</h1>
              <p style="color: #6b7280; margin: 5px 0;">Kings College of Marbel Inc.</p>
            </div>
            
            <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 30px;">
              <h2 style="color: #1f2937; margin-top: 0;">Account ${action === 'approved' ? 'Approved' : 'Rejected'}</h2>
              <p>Hello <strong>${firstName} ${lastName}</strong>,</p>
              
              ${action === 'approved' ? `
                <p>Great news! Your library account has been <strong>approved</strong> and is now active.</p>
                <p>You can now:</p>
                <ul style="margin: 15px 0; padding-left: 20px;">
                  <li>Borrow books from the library</li>
                  <li>Access the mobile app</li>
                  <li>Use your QR code for identification</li>
                </ul>
                <p>Welcome to the KCMI Library System!</p>
              ` : `
                <p>We regret to inform you that your library account has been <strong>rejected</strong>.</p>
                ${rejectionReason && rejectionReason !== 'No reason provided' ? `
                  <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 15px; margin: 15px 0;">
                    <h4 style="color: #dc2626; margin: 0 0 10px 0; font-size: 14px;">Reason for rejection:</h4>
                    <p style="color: #7f1d1d; margin: 0; font-size: 14px;">${rejectionReason}</p>
                  </div>
                ` : ''}
                <p>Please contact the library staff for assistance or to submit a new application with the required documents.</p>
              `}
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                <p style="color: #6b7280; font-size: 14px; margin: 0;">
                  Best regards,<br>
                  KCMI Library Management Team
                </p>
              </div>
            </div>
          </div>
        `;
      } else {
        const photoType = approvalType === 'studentPhoto' ? 'Student Photo' : 'School ID Photo';
        subject = `${photoType} ${action === 'approved' ? 'Approved' : 'Rejected'} - KCMI Library System`;
        content = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0;">KCMI Library System</h1>
              <p style="color: #6b7280; margin: 5px 0;">Kings College of Marbel Inc.</p>
            </div>
            
            <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 30px;">
              <h2 style="color: #1f2937; margin-top: 0;">${photoType} ${action === 'approved' ? 'Approved' : 'Rejected'}</h2>
              <p>Hello <strong>${firstName} ${lastName}</strong>,</p>
              
              ${action === 'approved' ? `
                <p>Your <strong>${photoType.toLowerCase()}</strong> has been <strong>approved</strong>.</p>
                <p>Your account will be fully activated once all required documents are approved.</p>
              ` : `
                <p>Your <strong>${photoType.toLowerCase()}</strong> has been <strong>rejected</strong>.</p>
                ${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>` : ''}
                <p>Please upload a new ${photoType.toLowerCase()} that meets our requirements:</p>
                <ul style="margin: 15px 0; padding-left: 20px;">
                  <li>Clear and high-quality image</li>
                  <li>Proper lighting and focus</li>
                  <li>Complete document/photo visible</li>
                  <li>No blur or shadows</li>
                </ul>
              `}
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                <p style="color: #6b7280; font-size: 14px; margin: 0;">
                  Best regards,<br>
                  KCMI Library Management Team
                </p>
              </div>
            </div>
          </div>
        `;
      }

      const fromAddress = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'no-reply@example.com';
      const mailOptions = {
        from: `"KCMI Library System" <${fromAddress}>`,
        to: userEmail,
        subject: subject,
        html: content
      };

      await gmailTransporter.sendMail(mailOptions);
      emailSent = true;
      console.log(`Approval email sent successfully to ${userEmail}`);
    } catch (error) {
      console.error('Gmail method 1 failed:', error);
    }

    // Try Gmail method 2 (alternative)
    if (!emailSent) {
      try {
        const gmailTransporterAlt = createGmailTransporterAlt();
        
        let subject = '';
        let content = '';
        
        if (approvalType === 'account') {
          subject = `Account ${action === 'approved' ? 'Approved' : 'Rejected'} - KCMI Library System`;
          content = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #2563eb; margin: 0;">KCMI Library System</h1>
                <p style="color: #6b7280; margin: 5px 0;">Kings College of Marbel Inc.</p>
              </div>
              
              <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 30px;">
                <h2 style="color: #1f2937; margin-top: 0;">Account ${action === 'approved' ? 'Approved' : 'Rejected'}</h2>
                <p>Hello <strong>${firstName} ${lastName}</strong>,</p>
                
                ${action === 'approved' ? `
                  <p>Great news! Your library account has been <strong>approved</strong> and is now active.</p>
                  <p>You can now:</p>
                  <ul style="margin: 15px 0; padding-left: 20px;">
                    <li>Borrow books from the library</li>
                    <li>Access the mobile app</li>
                    <li>Use your QR code for identification</li>
                  </ul>
                  <p>Welcome to the KCMI Library System!</p>
                ` : `
                  <p>We regret to inform you that your library account has been <strong>rejected</strong>.</p>
                  ${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>` : ''}
                  <p>Please contact the library staff for assistance or to submit a new application.</p>
                `}
                
                <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                  <p style="color: #6b7280; font-size: 14px; margin: 0;">
                    Best regards,<br>
                    KCMI Library Management Team
                  </p>
                </div>
              </div>
            </div>
          `;
        } else {
          const photoType = approvalType === 'studentPhoto' ? 'Student Photo' : 'School ID Photo';
          subject = `${photoType} ${action === 'approved' ? 'Approved' : 'Rejected'} - KCMI Library System`;
          content = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #2563eb; margin: 0;">KCMI Library System</h1>
                <p style="color: #6b7280; margin: 5px 0;">Kings College of Marbel Inc.</p>
              </div>
              
              <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 30px;">
                <h2 style="color: #1f2937; margin-top: 0;">${photoType} ${action === 'approved' ? 'Approved' : 'Rejected'}</h2>
                <p>Hello <strong>${firstName} ${lastName}</strong>,</p>
                
                ${action === 'approved' ? `
                  <p>Your <strong>${photoType.toLowerCase()}</strong> has been <strong>approved</strong>.</p>
                  <p>Your account will be fully activated once all required documents are approved.</p>
                ` : `
                  <p>Your <strong>${photoType.toLowerCase()}</strong> has been <strong>rejected</strong>.</p>
                  ${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>` : ''}
                  <p>Please upload a new ${photoType.toLowerCase()} that meets our requirements:</p>
                  <ul style="margin: 15px 0; padding-left: 20px;">
                    <li>Clear and high-quality image</li>
                    <li>Proper lighting and focus</li>
                    <li>Complete document/photo visible</li>
                    <li>No blur or shadows</li>
                  </ul>
                `}
                
                <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                  <p style="color: #6b7280; font-size: 14px; margin: 0;">
                    Best regards,<br>
                    KCMI Library Management Team
                  </p>
                </div>
              </div>
            </div>
          `;
        }

        const fromAddress = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'no-reply@example.com';
        const mailOptions = {
          from: `"KCMI Library System" <${fromAddress}>`,
          to: userEmail,
          subject: subject,
          html: content
        };

        await gmailTransporter.sendMail(mailOptions);
        emailSent = true;
        console.log(`Approval email sent successfully to ${userEmail} (method 1)`);
      } catch (error) {
        console.error('Gmail method 1 failed:', error);
      }
    }

    return emailSent;
  } catch (error) {
    console.error('Failed to send approval email:', error);
    return false;
  }
}
