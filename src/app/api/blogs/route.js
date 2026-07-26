import { NextResponse } from "next/server";
import { blogService } from "@/lib/blogService";
import { blogValidationSchema, publishValidationSchema } from "@/lib/blogValidation";
import { calculateReadingTimeAndWordCount } from "@/lib/blogUtils";

// GET /api/blogs - List blogs with filters & pagination
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const category = searchParams.get("category") || "";
    const tag = searchParams.get("tag") || "";
    const featured = searchParams.get("featured");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const includeDeleted = searchParams.get("includeDeleted") === "true";

    const result = await blogService.getBlogs({
      search,
      status,
      category,
      tag,
      featured,
      page,
      limit,
      includeDeleted,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/blogs failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch blogs: " + error.message },
      { status: 500 }
    );
  }
}

// POST /api/blogs - Create a new blog post
export async function POST(request) {
  try {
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

    const blogData = {
      ...validation.data,
      wordCount,
      readingTime,
    };

    // 3. Save to database/JSON DB
    const blog = await blogService.createBlog(blogData);

    return NextResponse.json(
      { success: true, blog },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/blogs failed:", error);
    return NextResponse.json(
      { error: "Failed to create blog: " + error.message },
      { status: 500 }
    );
  }
}
