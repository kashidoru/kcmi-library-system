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
    const [, domain] = email.split('@');
    const lowerDomain = (domain || '').toLowerCase();
    if (!(lowerDomain === 'gmail.com' || lowerDomain === 'googlemail.com')) {
      return new Response(JSON.stringify({ deliverable: true, skipped: true }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
    }
    const transporter = createTransporter();
    try {
      await transporter.sendMail({
        from: 'KCMI Library <renzmariscal031417@gmail.com>',
        to: email,
        subject: 'Verification check',
        text: 'This message verifies that your email can receive mail from KCMI Library.'
      });
      return new Response(JSON.stringify({ deliverable: true }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
    } catch (e) {
      return new Response(JSON.stringify({ deliverable: false }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
    }
  } catch (e) {
    return new Response(JSON.stringify({ error: 'probe failed' }), { status: 500, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string,string>) } });
  }
}


