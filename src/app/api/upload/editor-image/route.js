import { NextResponse } from "next/server";
import { multerUpload, runMulter } from "@/lib/multer";
import { uploadImage } from "@/lib/cloudinary";
import { dataService } from "@/lib/dataService";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    // 1. Run Multer parser adapter on request
    const { req } = await runMulter(request, multerUpload.single("file"));
    const file = req.file;

    if (!file) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    // 2. Upload to Cloudinary folder: blogs/content
    const result = await uploadImage(file.buffer, "blogs/content");

    // 3. Save details to database
    const sizeInKb = (file.size / 1024).toFixed(1) + " KB";
    const savedUpload = await dataService.createUpload({
      name: file.originalname || file.name || "editor-image",
      url: result.url,
      publicId: result.public_id,
      size: sizeInKb,
    });

    // 4. Return response
    return NextResponse.json({
      success: true,
      secure_url: result.url,
      public_id: result.public_id,
      data: savedUpload,
    });
  } catch (error) {
    console.error("Editor image upload API error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to upload editor image." },
      { status: 500 }
    );
  }
}
