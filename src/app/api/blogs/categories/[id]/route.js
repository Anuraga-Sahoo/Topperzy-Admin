import { NextResponse } from "next/server";
import { blogService } from "@/lib/blogService";

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const category = await blogService.getCategoryByIdOrSlug(id);

    if (!category) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error("GET /api/blogs/categories/[id] failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const success = await blogService.deleteCategory(id);

    if (!success) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Category deleted successfully." });
  } catch (error) {
    console.error("DELETE /api/blogs/categories/[id] failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
