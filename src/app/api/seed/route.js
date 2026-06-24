import { NextResponse } from "next/server";
import { dataService } from "@/lib/dataService";

export async function POST() {
  try {
    const result = await dataService.seedDatabase();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Database Seeding API Error:", error);
    return NextResponse.json(
      { error: "Failed to reset and seed database: " + error.message },
      { status: 500 }
    );
  }
}
