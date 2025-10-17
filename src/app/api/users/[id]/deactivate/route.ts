import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

async function handleDeactivate(request: NextRequest, id: string) {
  try {
    // Safely read optional body
    let deactivationReason: string | undefined;
    try {
      const contentType = request.headers.get('content-type') || '';
      if (contentType.includes('application/json') || contentType.includes('multipart/form-data')) {
        const body: any = contentType.includes('multipart/form-data') ? Object.fromEntries((await request.formData()).entries()) : await request.json();
        deactivationReason = (body?.deactivationReason as string) || undefined;
      }
    } catch {}

    // Allow reasons via query string too
    const { searchParams } = new URL(request.url);
    if (!deactivationReason) deactivationReason = searchParams.get('reason') || undefined;

    const existingUser = await prisma.user.findUnique({ where: { id } });
    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (existingUser.status === 'INACTIVE') {
      return NextResponse.json({ message: 'User already inactive', user: existingUser });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        status: 'INACTIVE' as any,
        deactivationReason: deactivationReason || 'Deactivated by librarian',
        deactivationDate: new Date(),
      },
    });

    return NextResponse.json({ message: 'User deactivated successfully', user: updatedUser });
  } catch (error) {
    console.error('Error deactivating user:', error);
    return NextResponse.json({ error: 'Failed to deactivate user' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  return handleDeactivate(request, id);
}

// Support POST as well in case the client uses POST
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  return handleDeactivate(request, id);
}
