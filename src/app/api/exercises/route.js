import { NextResponse } from "next/server";
import { exerciseService } from "@/lib/exerciseService";

export const runtime = "nodejs";

// GET - Retrieve filtered and paginated exercises
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const classId = searchParams.get("classId") || "";
    const subjectId = searchParams.get("subjectId") || "";
    const chapterId = searchParams.get("chapterId") || "";
    const board = searchParams.get("board") || "";
    const book = searchParams.get("book") || "";
    const difficulty = searchParams.get("difficulty") || "";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);

    const result = await exerciseService.getExercises({
      search,
      status,
      classId,
      subjectId,
      chapterId,
      board,
      book,
      difficulty,
      page,
      limit,
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("GET Exercises API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch exercises: " + error.message },
      { status: 500 }
    );
  }
}

// POST - Create a new exercise
export async function POST(request) {
  try {
    const payload = await request.json();
    
    // Basic validation
    if (!payload.title || !payload.exerciseNumber || !payload.board || !payload.book) {
      return NextResponse.json(
        { error: "Required fields are missing: Title, Exercise Number, Board, Book." },
        { status: 400 }
      );
    }

    const newExercise = await exerciseService.createExercise(payload);
    
    return NextResponse.json({
      success: true,
      data: newExercise,
    }, { status: 201 });
  } catch (error) {
    console.error("POST Exercise API Error:", error);
    return NextResponse.json(
      { error: "Failed to create exercise: " + error.message },
      { status: 500 }
    );
  }
}
