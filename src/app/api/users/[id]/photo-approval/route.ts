import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "../../../_utils/cors";
import { sendUserApprovalEmail } from "@/lib/email-service";
import { NotificationService } from "@/lib/notification-service";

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

    console.log('📸 Photo approval request:', {
      userId,
      photoType,
      action,
      rejectionReason,
      librarianId
    });

    if (!photoType || !action) {
      return NextResponse.json(
        { error: "Missing required fields: photoType and action" },
        { status: 400, headers: corsHeaders(request) as HeadersInit }
      );
    }

    // Make librarianId optional for now
    const actualLibrarianId = librarianId || 'system';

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
      updateData[`${photoType}ApprovedBy`] = actualLibrarianId;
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
      
      // Create notification for account activation
      try {
        await NotificationService.notifyAccountActivation(updatedUser);
      } catch (error) {
        console.error('Failed to create account activation notification:', error);
      }
      
      // Send account approval email
      try {
        console.log('📧 Attempting to send account activation email:', {
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName
        });

        const emailSent = await sendUserApprovalEmail(
          user.email,
          user.firstName,
          user.lastName,
          'account',
          'approved'
        );
        
        if (emailSent) {
          console.log(`✅ Account approval email sent successfully to ${user.email}`);
        } else {
          console.error('❌ Failed to send account approval email');
        }
      } catch (emailError) {
        console.error('❌ Failed to send account approval email:', emailError);
      }
    }

    // Create notification for photo approval/rejection
    try {
      await NotificationService.notifyPhotoApproval(
        updatedUser, 
        photoType, 
        action as 'approved' | 'rejected'
      );
    } catch (error) {
      console.error('Failed to create photo approval notification:', error);
    }

    // Send email notification
    try {
      console.log('📧 Attempting to send email notification:', {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        photoType,
        action,
        rejectionReason
      });

      const emailSent = await sendUserApprovalEmail(
        user.email,
        user.firstName,
        user.lastName,
        photoType as 'studentPhoto' | 'idPhoto',
        action as 'approved' | 'rejected',
        rejectionReason
      );
      
      if (emailSent) {
        console.log(`✅ Approval email sent successfully to ${user.email}`);
      } else {
        console.error('❌ Failed to send approval email');
      }
    } catch (emailError) {
      console.error('❌ Failed to send email notification:', emailError);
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

// This function is now replaced by sendUserApprovalEmail from email-service.ts
