import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export async function GET(request: NextRequest) {
  try {
    console.log("Users API: Starting request...");
    console.log("Users API: Testing database connection...");
    const userCount = await prisma.user.count();
    console.log("Users API: User count:", userCount);

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const status = searchParams.get("status");

    console.log("Users API: Search params:", { type, status });

    let whereClause: any = {};

    if (type && type !== "all") {
      whereClause.role = type.toUpperCase();
    }

    if (status) {
      whereClause.status = status.toUpperCase();
    }

    console.log("Users API: Where clause:", whereClause);

    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        firstName: true,
        middleInitial: true,
        lastName: true,
        email: true,
        role: true,
        status: true,
        dateCreated: true,
        lastLogin: true,
        academicLevelType: true,
        gradeLevel: true,
        course: true,
        department: true,
        librarianRole: true,
        studentPhoto: true,
        idPhoto: true,
        deactivationReason: true,
        deactivationDate: true,
        _count: {
          select: {
            borrowtransaction: {
              where: {
                status: 'ACTIVE'
              }
            }
          }
        },
        borrowtransaction: {
          where: {
            status: 'ACTIVE'
          },
          select: {
            dueDate: true
          }
        },
        fine: {
          where: {
            status: 'UNPAID'
          },
          select: {
            amount: true
          }
        }
      },
      orderBy: {
        dateCreated: "desc",
      },
    });

    // Transform the data to include borrowing and fine information
    const transformedUsers = users.map(user => {
      const currentBorrows = user._count.borrowtransaction;
      const totalFines = user.fine.reduce((sum, fine) => sum + fine.amount, 0);
      const hasFines = totalFines > 0;
      
      // Check for overdue books
      const hasOverdue = user.borrowtransaction.some((txn: { dueDate: Date }) => {
        const dueDate = new Date(txn.dueDate);
        return dueDate < new Date();
      });

      return {
        id: user.id,
        firstName: user.firstName,
        middleInitial: user.middleInitial,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        status: user.status,
        dateCreated: user.dateCreated,
        lastLogin: user.lastLogin,
        academicLevelType: user.academicLevelType,
        gradeLevel: user.gradeLevel,
        course: user.course,
        department: user.department,
        librarianRole: user.librarianRole,
        studentPhoto: user.studentPhoto,
        idPhoto: user.idPhoto,
        deactivationReason: user.deactivationReason,
        deactivationDate: user.deactivationDate,
        currentBorrows,
        maxBorrows: user.role === 'STUDENT' ? 3 : user.role === 'TEACHER' ? 10 : 20,
        hasOverdue,
        hasFines,
        fineAmount: totalFines
      };
    });

    console.log("Users API: Found users:", transformedUsers.length);
    console.log(
      "Users API: Sample user:",
      transformedUsers[0]
        ? {
            id: transformedUsers[0].id,
            firstName: transformedUsers[0].firstName,
            lastName: transformedUsers[0].lastName,
            email: transformedUsers[0].email,
            role: transformedUsers[0].role,
            status: transformedUsers[0].status,
            currentBorrows: transformedUsers[0].currentBorrows,
            hasOverdue: transformedUsers[0].hasOverdue,
            hasFines: transformedUsers[0].hasFines,
          }
        : "No users found"
    );

    return NextResponse.json(transformedUsers);
  } catch (error) {
    console.error("Users API: Error details:", error);
    console.error(
      "Users API: Error stack:",
      error instanceof Error ? error.stack : "No stack trace"
    );
    return NextResponse.json(
      { error: "Failed to fetch users", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Handle both FormData and JSON requests
    let formData;
    let body;
    
    try {
      // Try to parse as FormData first
      formData = await request.formData();
      body = {
        firstName: formData.get('firstName') as string,
        middleInitial: formData.get('middleInitial') as string,
        lastName: formData.get('lastName') as string,
        email: formData.get('email') as string,
        password: formData.get('password') as string,
        role: formData.get('role') as string,
        status: formData.get('status') as string,
        academicLevelType: formData.get('academicLevelType') as string,
        gradeLevel: formData.get('gradeLevel') as string,
        course: formData.get('course') as string,
        department: formData.get('department') as string,
        librarianRole: formData.get('librarianRole') as string,
        studentPhoto: formData.get('studentPhoto'),
        idPhoto: formData.get('idPhoto'),
      };
    } catch (formDataError) {
      // Fallback to JSON parsing
      try {
        body = await request.json();
      } catch (jsonError) {
        return NextResponse.json(
          { error: "Invalid request format. Expected FormData or JSON." },
          { status: 400 }
        );
      }
    }
    
    const {
      firstName,
      middleInitial,
      lastName,
      email,
      role,
      status,
      academicLevelType,
      gradeLevel,
      course,
      department,
      librarianRole,
      studentPhoto,
      idPhoto,
    } = body;

    // Validate required fields
    if (!firstName || !lastName || !email || !role) {
      return NextResponse.json(
        { error: "Missing required fields: firstName, lastName, email, role" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 409 }
      );
    }

    // Generate ID because schema uses String @id without default
    const generatedId = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    


    // Handle file uploads if present
    let studentPhotoUrl = null;
    let idPhotoUrl = null;
    
    if (studentPhoto instanceof File) {
      // Handle student photo upload
      const formData = new FormData();
      formData.append('file', studentPhoto);
      formData.append('folder', 'student-photos');
      
      try {
        const uploadResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/upload`, {
          method: 'POST',
          body: formData,
        });
        
        if (uploadResponse.ok) {
          const uploadResult = await uploadResponse.json();
          studentPhotoUrl = uploadResult.url;
        }
      } catch (uploadError) {
        console.error('Error uploading student photo:', uploadError);
      }
    } else if (typeof studentPhoto === 'string') {
      studentPhotoUrl = studentPhoto;
    }
    
    if (idPhoto instanceof File) {
      // Handle ID photo upload
      const formData = new FormData();
      formData.append('file', idPhoto);
      formData.append('folder', 'id-photos');
      
      try {
        const uploadResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/upload`, {
          method: 'POST',
          body: formData,
        });
        
        if (uploadResponse.ok) {
          const uploadResult = await uploadResponse.json();
          idPhotoUrl = uploadResult.url;
        }
      } catch (uploadError) {
        console.error('Error uploading ID photo:', uploadError);
      }
    } else if (typeof idPhoto === 'string') {
      idPhotoUrl = idPhoto;
    }

    // Create user
    const user = await prisma.user.create({
      data: {
        id: generatedId,
        firstName,
        middleInitial,
        lastName,
        email,
        role: String(role).toUpperCase() as any,
        status: (status ? String(status).toUpperCase() : "PENDING") as any,
        academicLevelType,
        gradeLevel,
        course,
        department,
        librarianRole,
        studentPhoto: studentPhotoUrl,
        idPhoto: idPhotoUrl,
        dateCreated: new Date(),
      },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json(
      { error: "Failed to create user", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}