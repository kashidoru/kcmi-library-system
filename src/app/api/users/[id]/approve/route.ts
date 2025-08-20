import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corsHeaders } from '../../../_utils/cors'
import nodemailer from 'nodemailer'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // First get the user to get their email
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
    });

    if (!existingUser) {
      return new Response(JSON.stringify({ error: 'User not found' }), { 
        status: 404, 
        headers: { 
          'Content-Type': 'application/json', 
          ...(corsHeaders(request) as Record<string, string>) 
        } 
      })
    }

    // Update user status
    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        status: 'ACTIVE',
      },
    })

    // Send approval email
    try {
      console.log('Attempting to send approval email to:', user.email);
      console.log('Email config - USER:', process.env.EMAIL_USER ? 'SET' : 'NOT SET');
      console.log('Email config - PASS:', process.env.EMAIL_PASS ? 'SET' : 'NOT SET');

      if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.error('Email environment variables not configured');
        throw new Error('Email configuration missing');
      }

      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

      // Verify connection
      await transporter.verify();
      console.log('Email connection verified');

      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: 'Account Approved - KCMI Library System',
        html: `
          <h2>Account Approval Notification</h2>
          <p>Dear ${user.firstName} ${user.lastName},</p>
          <p>Your account has been approved! You can now log in to the KCMI Library System.</p>
          <p><strong>Login Details:</strong></p>
          <ul>
            <li><strong>Email:</strong> ${user.email}</li>
            <li><strong>Role:</strong> ${user.role}</li>
          </ul>
          <p>You can now access the library system and start using its features.</p>
          <p>Best regards,<br>KCMI Library Administration</p>
        `
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('Approval email sent successfully to:', user.email);
      console.log('Email result:', result);
    } catch (emailError) {
      console.error('Failed to send approval email:', emailError);
      if (emailError instanceof Error) {
        console.error('Email error details:', {
          message: emailError.message,
          name: emailError.name
        });
      }
      // Don't fail the approval if email fails
    }

    return new Response(JSON.stringify(user), { 
      status: 200, 
      headers: { 
        'Content-Type': 'application/json', 
        ...(corsHeaders(request) as Record<string, string>) 
      } 
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to approve user' }), { 
      status: 500, 
      headers: { 
        'Content-Type': 'application/json', 
        ...(corsHeaders(request) as Record<string, string>) 
      } 
    })
  }
}
