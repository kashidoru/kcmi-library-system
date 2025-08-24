import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "../../../_utils/cors";

export const runtime = 'nodejs';

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;
    const body = await request.json();
    const { 
      photoType, 
      action, 
      rejectionReason, 
      librarianId 
    } = body;

    if (!photoType || !action || !librarianId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Validate photo type
    if (!['studentPhoto', 'idPhoto'].includes(photoType)) {
      return NextResponse.json(
        { error: "Invalid photo type" },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Validate action
    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: "Invalid action" },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Update photo approval status
    const updateData: any = {};
    
    if (action === 'approve') {
      updateData[`${photoType}Approved`] = true;
      updateData[`${photoType}Rejected`] = false;
      updateData[`${photoType}ApprovedBy`] = librarianId;
      updateData[`${photoType}ApprovedAt`] = new Date();
      updateData[`${photoType}RejectionReason`] = null;
    } else {
      updateData[`${photoType}Rejected`] = true;
      updateData[`${photoType}Approved`] = false;
      updateData[`${photoType}RejectionReason`] = rejectionReason || 'Photo does not meet requirements';
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData
    });

    // Check if both photos are approved to activate account
    const shouldActivateAccount = updatedUser.studentPhotoApproved && updatedUser.idPhotoApproved;
    
    if (shouldActivateAccount && updatedUser.status === 'PENDING') {
      await prisma.user.update({
        where: { id: userId },
        data: { status: 'ACTIVE' }
      });
    }

    // Send email notification
    try {
      await sendPhotoApprovalEmail(user, photoType, action, rejectionReason);
    } catch (emailError) {
      console.error('Failed to send email notification:', emailError);
      // Don't fail the request if email fails
    }

    return NextResponse.json({
      success: true,
      message: `Photo ${action}d successfully`,
      user: updatedUser,
      accountActivated: shouldActivateAccount
    }, {
      headers: corsHeaders(request) as HeadersInit
    });

  } catch (error) {
    console.error('Photo approval error:', error);
    return NextResponse.json(
      { error: "Failed to process photo approval" },
      { status: 500, headers: corsHeaders(request) as HeadersInit }
    );
  }
}

async function sendPhotoApprovalEmail(
  user: any, 
  photoType: string, 
  action: string, 
  rejectionReason?: string
) {
  // This is a placeholder for email functionality
  // You'll need to implement your email service here
  console.log(`Email notification for ${user.email}:`);
  console.log(`Photo type: ${photoType}`);
  console.log(`Action: ${action}`);
  if (rejectionReason) {
    console.log(`Rejection reason: ${rejectionReason}`);
  }
  
  // Example email implementation (you can use nodemailer, SendGrid, etc.)
  // const emailContent = {
  //   to: user.email,
  //   subject: `Photo ${action === 'approve' ? 'Approved' : 'Rejected'} - Library Registration`,
  //   body: `Dear ${user.firstName} ${user.lastName},\n\nYour ${photoType === 'studentPhoto' ? 'student photo' : 'ID photo'} has been ${action}d.${rejectionReason ? `\n\nReason: ${rejectionReason}\n\nPlease upload a new photo that meets our requirements.` : ''}\n\nBest regards,\nLibrary Management System`
  // };
  
  // await sendEmail(emailContent);
}
