import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { deactivationReason, deactivationNotes } = body;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Update user status to INACTIVE and add deactivation details
    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        status: "INACTIVE",
        deactivationReason: deactivationReason || "Deactivated by librarian",
        deactivationNotes: deactivationNotes || null,
        deactivationDate: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      message: "User deactivated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error deactivating user:", error);
    return NextResponse.json(
      { error: "Failed to deactivate user" },
      { status: 500 }
    );
  }
}
