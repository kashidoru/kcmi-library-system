import { NextRequest } from 'next/server';
import nodemailer from 'nodemailer';
import { corsHeaders } from '../../_utils/cors';

export const runtime = 'nodejs';

function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'renzmariscal031417@gmail.com',
      pass: 'tptv psmb jaky valk',
    },
    tls: { rejectUnauthorized: false },
  });
}

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit });
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    if (!email) return new Response(JSON.stringify({ error: 'email is required' }), { status: 400, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
    
    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(JSON.stringify({ deliverable: false, error: 'Invalid email format' }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
    }
    
    const [, domain] = email.split('@');
    const lowerDomain = (domain || '').toLowerCase();
    
    // Check for common Gmail typos
    const gmailTypos = ['gmaiI.com', 'gma1l.com', 'gmial.com', 'gamil.com', 'gmal.com', 'gmai.com', 'gmaill.com'];
    if (gmailTypos.some(typo => lowerDomain.includes(typo))) {
      return new Response(JSON.stringify({ deliverable: false, error: 'Possible Gmail typo detected' }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
    }
    
    if (!(lowerDomain === 'gmail.com' || lowerDomain === 'googlemail.com')) {
      return new Response(JSON.stringify({ deliverable: true, skipped: true }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
    }
    
    // For Gmail addresses, perform strict validation using multiple methods
    const transporter = createTransporter();
    
    try {
      // Method 1: Try to send a verification email with strict error handling
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000); // 15 second timeout
      
      // Use a more aggressive approach - try to send with immediate bounce detection
      const result = await transporter.sendMail({
        from: 'KCMI Library <renzmariscal031417@gmail.com>',
        to: email,
        subject: 'Email Verification Test - DO NOT REPLY',
        text: 'This is a verification test. If you receive this, your email is valid.',
        html: '<p>This is a verification test. If you receive this, your email is valid.</p>',
        // Force immediate delivery attempt
        envelope: {
          from: 'renzmariscal031417@gmail.com',
          to: email
        },
        // Add headers to help with bounce detection
        headers: {
          'X-Mailer': 'KCMI-Library-Verification',
          'X-Priority': '1',
          'Return-Path': 'renzmariscal031417@gmail.com'
        }
      });
      
      clearTimeout(timeout);
      
      // Method 2: Additional validation - check if the email looks suspicious
      const [localPart, domain] = email.split('@');
      
      // Check for obviously fake patterns
      const suspiciousPatterns = [
        /^[0-9]+$/,  // All numbers
        /^[a-z]+[0-9]+$/,  // Letters followed by numbers
        /^[0-9]+[a-z]+$/,  // Numbers followed by letters
        /^[a-z]{1,3}[0-9]{6,}$/,  // Short letters + long numbers
        /^[a-z]{6,}[0-9]{1,3}$/,  // Long letters + short numbers
        /^[a-z]+[0-9]+[a-z]+$/,  // Mixed pattern
        /^[a-z]{1,2}[0-9]{8,}$/,  // Very short letters + very long numbers
      ];
      
      if (suspiciousPatterns.some(pattern => pattern.test(localPart))) {
        return new Response(JSON.stringify({ 
          deliverable: false, 
          error: 'Suspicious email pattern detected',
          message: 'This Gmail address appears to be fake or auto-generated. Please use a real Gmail account.'
        }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
      }
      
      // Method 3: Check for common fake email patterns
      const fakePatterns = [
        'test', 'fake', 'dummy', 'temp', 'temporary', 'sample', 'example',
        'asdf', 'qwerty', '123456', 'abcdef', 'random', 'generated'
      ];
      
      if (fakePatterns.some(pattern => localPart.toLowerCase().includes(pattern))) {
        return new Response(JSON.stringify({ 
          deliverable: false, 
          error: 'Fake email pattern detected',
          message: 'This appears to be a test or fake email address. Please use a real Gmail account.'
        }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
      }
      
      // Method 4: Length and complexity checks
      if (localPart.length < 3 || localPart.length > 30) {
        return new Response(JSON.stringify({ 
          deliverable: false, 
          error: 'Invalid email format',
          message: 'Gmail username must be between 3-30 characters.'
        }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
      }
      
      // If all checks pass, consider it valid
      return new Response(JSON.stringify({ 
        deliverable: true, 
        message: 'Gmail address appears to be valid'
      }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
      
    } catch (e: any) {
      console.error('Email probe failed for:', email, e.message);
      
      // Check for specific error codes that indicate invalid email
      if (e.responseCode === 550 || 
          e.responseCode === 551 || 
          e.responseCode === 553 ||
          e.responseCode === 554 ||
          e.message?.includes('User unknown') ||
          e.message?.includes('Invalid recipient') ||
          e.message?.includes('Recipient address rejected') ||
          e.message?.includes('No such user') ||
          e.message?.includes('Mailbox unavailable') ||
          e.message?.includes('User not found') ||
          e.message?.includes('Address not found') ||
          e.message?.includes('Invalid address') ||
          e.message?.includes('Recipient address rejected') ||
          e.message?.includes('User does not exist')) {
        return new Response(JSON.stringify({ 
          deliverable: false, 
          error: 'Gmail address does not exist',
          message: 'This Gmail address does not exist. Please check the address or create a real Gmail account.'
        }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
      }
      
      // For timeout or other errors, consider it undeliverable
      if (e.name === 'AbortError' || e.message?.includes('timeout')) {
        return new Response(JSON.stringify({ 
          deliverable: false, 
          error: 'Email verification timeout',
          message: 'Could not verify this Gmail address. Please check the address.'
        }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
      }
      
      // For any other error, be conservative and reject
      return new Response(JSON.stringify({ 
        deliverable: false, 
        error: 'Email verification failed',
        message: 'Could not verify this Gmail address. Please use a real Gmail account.'
      }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
    }
  } catch (e) {
    console.error('Email probe error:', e);
    return new Response(JSON.stringify({ error: 'probe failed', message: 'Email verification service unavailable' }), { status: 500, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
  }
}


