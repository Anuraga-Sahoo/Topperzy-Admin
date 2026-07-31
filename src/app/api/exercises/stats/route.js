import { NextResponse } from "next/server";
import { exerciseService } from "@/lib/exerciseService";

export const runtime = "nodejs";

// GET /api/exercises/stats - Retrieve dashboard statistics
export async function GET() {
  try {
    const stats = await exerciseService.getStats();
    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("GET Exercise Stats API Error:", error);
    return NextResponse.json(
      { error: "Failed to compile exercise statistics: " + error.message },
      { status: 500 }
    );
  }
}
