import { NextResponse } from "next/server";
import { blogService } from "@/lib/blogService";
import { blogValidationSchema, publishValidationSchema } from "@/lib/blogValidation";
import { calculateReadingTimeAndWordCount } from "@/lib/blogUtils";

// GET /api/blogs/[id] - Fetch single blog details
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const blog = await blogService.getBlogById(id);
    if (!blog) {
      return NextResponse.json({ error: "Blog not found." }, { status: 404 });
    }
    return NextResponse.json(blog);
  } catch (error) {
    console.error("GET /api/blogs/[id] failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/blogs/[id] - Update blog details
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    // 1. Validate inputs based on status
    const schema = body.status === "Published" ? publishValidationSchema : blogValidationSchema;
    const validation = schema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    // 2. Automatically calculate content metrics
    const { wordCount, readingTime } = calculateReadingTimeAndWordCount(body.content);

    const updateData = {
      ...validation.data,
      wordCount,
      readingTime,
    };

    // 3. Save updates
    const blog = await blogService.updateBlog(id, updateData);

    return NextResponse.json({ success: true, blog });
  } catch (error) {
    console.error("PUT /api/blogs/[id] failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/blogs/[id] - Soft delete blog & clean up cover/content images on Cloudinary
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const success = await blogService.deleteBlog(id);

    if (!success) {
      return NextResponse.json({ error: "Blog not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Blog soft-deleted successfully." });
  } catch (error) {
    console.error("DELETE /api/blogs/[id] failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
