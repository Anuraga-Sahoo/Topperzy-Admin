import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Quiz from "@/models/Quiz";
import MockTest from "@/models/MockTest";
import PreviousYearPaper from "@/models/PreviousYearPaper";
import Exam from "@/models/Exam";

// Map type parameter to model
function getModel(type) {
  const t = (type || "").toLowerCase();
  if (t === "quiz") return Quiz;
  if (t === "mock") return MockTest;
  if (t === "pyp") return PreviousYearPaper;
  return null;
}

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const examId = searchParams.get("examId");

    const Model = getModel(type);
    if (!Model) {
      return NextResponse.json({ error: "Invalid or missing type parameter ('quiz', 'mock', 'pyp')." }, { status: 400 });
    }

    const query = {};
    if (examId) {
      query.associatedExamId = examId;
    }

    const data = await Model.find(query).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("GET Quizzes API Error:", error);
    return NextResponse.json({ error: "Failed to fetch exam papers." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    
    const Model = getModel(type);
    if (!Model) {
      return NextResponse.json({ error: "Invalid or missing type parameter." }, { status: 400 });
    }

    const data = await request.json();

    if (!data.title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }

    // Create the test record
    const payload = {
      title: data.title,
      timerMinutes: Number(data.timerMinutes || 60),
      associatedExamId: data.associatedExamId || null,
      associatedExamName: data.associatedExamName || "",
      description: data.description || "",
      status: data.status || "Draft",
      sections: data.sections || [],
    };

    if (type === "quiz") {
      payload.premium = !!data.premium;
    } else {
      // Mock and PYP have academic identifiers
      payload.classId = data.classId || null;
      payload.subjectId = data.subjectId || null;
      payload.chapterId = data.chapterId || null;
    }

    const newPaper = await Model.create(payload);

    // If associated with an Exam, link the ID back to the Exam model
    if (payload.associatedExamId) {
      const examUpdate = {};
      if (type === "quiz") examUpdate.quizIds = newPaper._id;
      if (type === "mock") examUpdate.mockExamIds = newPaper._id;
      if (type === "pyp") examUpdate.previousYearExamsIds = newPaper._id;
      
      await Exam.findByIdAndUpdate(payload.associatedExamId, {
        $addToSet: examUpdate,
      });
    }

    return NextResponse.json({ success: true, data: newPaper }, { status: 201 });
  } catch (error) {
    console.error("POST Quiz API Error:", error);
    return NextResponse.json({ error: "Failed to create exam paper." }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    const Model = getModel(type);
    if (!Model) {
      return NextResponse.json({ error: "Invalid or missing type parameter." }, { status: 400 });
    }

    const data = await request.json();
    const { id, ...updateFields } = data;

    if (!id) {
      return NextResponse.json({ error: "Paper ID is required." }, { status: 400 });
    }

    // Update the document
    const updated = await Model.findByIdAndUpdate(id, updateFields, { new: true });

    if (!updated) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT Quiz API Error:", error);
    return NextResponse.json({ error: "Failed to update exam paper." }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id");

    const Model = getModel(type);
    if (!Model || !id) {
      return NextResponse.json({ error: "Invalid type parameter or missing id parameter." }, { status: 400 });
    }

    const deleted = await Model.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    // If associated with an Exam, pull the ID from the Exam model
    if (deleted.associatedExamId) {
      const examPull = {};
      if (type === "quiz") examPull.quizIds = id;
      if (type === "mock") examPull.mockExamIds = id;
      if (type === "pyp") examPull.previousYearExamsIds = id;

      await Exam.findByIdAndUpdate(deleted.associatedExamId, {
        $pull: examPull,
      });
    }

    return NextResponse.json({ success: true, message: "Exam paper deleted successfully." });
  } catch (error) {
    console.error("DELETE Quiz API Error:", error);
    return NextResponse.json({ error: "Failed to delete exam paper." }, { status: 500 });
  }
}
