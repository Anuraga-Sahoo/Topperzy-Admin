import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Exam from "@/models/Exam";

export async function GET() {
  try {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      // In Demo Mode, return mock list or empty
      return NextResponse.json({ success: true, data: [] });
    }
    
    const exams = await Exam.find({}).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: exams });
  } catch (error) {
    console.error("GET Exams API Error:", error);
    return NextResponse.json({ error: "Failed to fetch exams." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const data = await request.json();

    if (!data.name) {
      return NextResponse.json({ error: "Exam name is required." }, { status: 400 });
    }

    const newExam = await Exam.create({
      name: data.name,
      title: data.title || "",
      description: data.description || "",
      image: data.image || "",
      category: data.category || "General",
      quizIds: [],
      previousYearExamsIds: [],
      mockExamIds: [],
    });

    return NextResponse.json({ success: true, data: newExam }, { status: 201 });
  } catch (error) {
    console.error("POST Exam API Error:", error);
    return NextResponse.json({ error: "Failed to create exam." }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const data = await request.json();
    const { id, ...updateFields } = data;

    if (!id) {
      return NextResponse.json({ error: "Exam ID is required." }, { status: 400 });
    }

    const updated = await Exam.findByIdAndUpdate(id, updateFields, { new: true });
    
    if (!updated) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT Exam API Error:", error);
    return NextResponse.json({ error: "Failed to update exam." }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Exam ID is required." }, { status: 400 });
    }

    const deleted = await Exam.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Exam deleted successfully." });
  } catch (error) {
    console.error("DELETE Exam API Error:", error);
    return NextResponse.json({ error: "Failed to delete exam." }, { status: 500 });
  }
}
