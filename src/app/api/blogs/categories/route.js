import { NextResponse } from "next/server";
import { blogService } from "@/lib/blogService";

export async function GET() {
  try {
    const categories = await blogService.getCategories();
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("GET /api/blogs/categories failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch categories: " + error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { name } = await request.json();
    if (!name) {
      return NextResponse.json(
        { error: "Category name is required." },
        { status: 400 }
      );
    }

    const category = await blogService.createCategory(name);
    return NextResponse.json({ success: true, category }, { status: 201 });
  } catch (error) {
    console.error("POST /api/blogs/categories failed:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create category." },
      { status: 500 }
    );
  }
}
