import { NextResponse } from "next/server";
import { uploadImage } from "@/lib/cloudinary";

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    // Convert file to buffer for Node uploading
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to Cloudinary (or simulated local fallback)
    const result = await uploadImage(buffer, "topperzy_admin");

    return NextResponse.json({
      success: true,
      url: result.url,
      publicId: result.public_id,
    });
  } catch (error) {
    console.error("Image Upload API Error:", error);
    return NextResponse.json(
      { error: "Image upload failed. " + error.message },
      { status: 500 }
    );
  }
}
