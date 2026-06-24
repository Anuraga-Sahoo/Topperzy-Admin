import { NextResponse } from "next/server";
import { dataService } from "@/lib/dataService";

// GET all students
export async function GET() {
  try {
    const students = await dataService.getStudents();
    return NextResponse.json({ success: true, data: students });
  } catch (error) {
    console.error("GET Students API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch students." },
      { status: 500 }
    );
  }
}

// POST create a student
export async function POST(request) {
  try {
    const data = await request.json();
    
    // Simple validation
    if (!data.name || !data.email) {
      return NextResponse.json(
        { error: "Name and Email are required." },
        { status: 400 }
      );
    }

    const newStudent = await dataService.createStudent({
      name: data.name,
      email: data.email,
      image: data.image || "",
      subscription: data.subscription || "free",
      phone: data.phone || "",
      paymentStatus: data.paymentStatus || "free",
    });

    return NextResponse.json({ success: true, data: newStudent }, { status: 201 });
  } catch (error) {
    console.error("POST Student API Error:", error);
    return NextResponse.json(
      { error: "Failed to create student." },
      { status: 500 }
    );
  }
}

// PUT update a student
export async function PUT(request) {
  try {
    const data = await request.json();
    const { id, ...updateFields } = data;

    if (!id) {
      return NextResponse.json(
        { error: "Student ID is required for updates." },
        { status: 400 }
      );
    }

    const updated = await dataService.updateStudent(id, {
      name: updateFields.name,
      email: updateFields.email,
      image: updateFields.image,
      subscription: updateFields.subscription,
      phone: updateFields.phone,
      paymentStatus: updateFields.paymentStatus,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Student not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT Student API Error:", error);
    return NextResponse.json(
      { error: "Failed to update student." },
      { status: 500 }
    );
  }
}

// DELETE a student
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Student ID query parameter is required." },
        { status: 400 }
      );
    }

    const success = await dataService.deleteStudent(id);

    if (!success) {
      return NextResponse.json(
        { error: "Student not found or could not be deleted." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Student deleted successfully." });
  } catch (error) {
    console.error("DELETE Student API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete student." },
      { status: 500 }
    );
  }
}
