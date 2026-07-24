import { NextResponse } from "next/server";
import { blogService } from "@/lib/blogService";

// GET /api/blogs/slug/[slug] - Get blog by slug and optionally increment views
export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const incrementViews = searchParams.get("inc") === "true";

    const blog = await blogService.getBlogBySlug(slug, incrementViews);

    if (!blog) {
      return NextResponse.json({ error: "Blog not found." }, { status: 404 });
    }

    return NextResponse.json(blog);
  } catch (error) {
    console.error("GET /api/blogs/slug/[slug] failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
