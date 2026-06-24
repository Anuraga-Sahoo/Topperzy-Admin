import { NextResponse } from "next/server";
import { dataService } from "@/lib/dataService";

// GET all toppers
export async function GET() {
  try {
    const toppers = await dataService.getToppers();
    return NextResponse.json({ success: true, data: toppers });
  } catch (error) {
    console.error("GET Toppers API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch toppers." },
      { status: 500 }
    );
  }
}

// POST create a topper
export async function POST(request) {
  try {
    const data = await request.json();

    // Simple validation
    if (!data.name || data.rank === undefined || data.score === undefined || !data.examName || !data.year) {
      return NextResponse.json(
        { error: "Name, Rank, Score, Exam Name, and Year are required." },
        { status: 400 }
      );
    }

    const newTopper = await dataService.createTopper({
      name: data.name,
      rank: Number(data.rank),
      score: Number(data.score),
      examName: data.examName,
      year: Number(data.year),
      testimonial: data.testimonial || "",
      avatar: data.avatar || "",
    });

    return NextResponse.json({ success: true, data: newTopper }, { status: 201 });
  } catch (error) {
    console.error("POST Topper API Error:", error);
    return NextResponse.json(
      { error: "Failed to create topper." },
      { status: 500 }
    );
  }
}

// PUT update a topper
export async function PUT(request) {
  try {
    const data = await request.json();
    const { id, ...updateFields } = data;

    if (!id) {
      return NextResponse.json(
        { error: "Topper ID is required for updates." },
        { status: 400 }
      );
    }

    // Cast numbers if present
    if (updateFields.rank !== undefined) updateFields.rank = Number(updateFields.rank);
    if (updateFields.score !== undefined) updateFields.score = Number(updateFields.score);
    if (updateFields.year !== undefined) updateFields.year = Number(updateFields.year);

    const updated = await dataService.updateTopper(id, updateFields);

    if (!updated) {
      return NextResponse.json(
        { error: "Topper not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT Topper API Error:", error);
    return NextResponse.json(
      { error: "Failed to update topper." },
      { status: 500 }
    );
  }
}

// DELETE a topper
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Topper ID query parameter is required." },
        { status: 400 }
      );
    }

    const success = await dataService.deleteTopper(id);

    if (!success) {
      return NextResponse.json(
        { error: "Topper not found or could not be deleted." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Topper deleted successfully." });
  } catch (error) {
    console.error("DELETE Topper API Error:", error);
    return NextResponse.json(
      { error: "Failed to delete topper." },
      { status: 500 }
    );
  }
}
