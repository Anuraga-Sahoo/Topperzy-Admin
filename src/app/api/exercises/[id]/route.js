import { NextResponse } from "next/server";
import { exerciseService } from "@/lib/exerciseService";

export const runtime = "nodejs";

// GET /api/exercises/[id] - Fetch single exercise details
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const exercise = await exerciseService.getExerciseById(id);
    if (!exercise) {
      return NextResponse.json({ error: "Exercise not found." }, { status: 404 });
    }
    return NextResponse.json(exercise);
  } catch (error) {
    console.error("GET /api/exercises/[id] failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/exercises/[id] - Update exercise details
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Basic validation
    if (!body.title || !body.exerciseNumber || !body.board || !body.book) {
      return NextResponse.json(
        { error: "Required fields are missing: Title, Exercise Number, Board, Book." },
        { status: 400 }
      );
    }

    const updatedExercise = await exerciseService.updateExercise(id, body);
    if (!updatedExercise) {
      return NextResponse.json({ error: "Exercise not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updatedExercise });
  } catch (error) {
    console.error("PUT /api/exercises/[id] failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/exercises/[id] - Delete exercise & clean up images on Cloudinary
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const success = await exerciseService.deleteExercise(id);

    if (!success) {
      return NextResponse.json({ error: "Exercise not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Exercise deleted successfully." });
  } catch (error) {
    console.error("DELETE /api/exercises/[id] failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
