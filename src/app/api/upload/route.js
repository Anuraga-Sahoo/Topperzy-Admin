import { NextResponse } from "next/server";
import { multerUpload, runMulter } from "@/lib/multer";
import { uploadImage, deleteImage } from "@/lib/cloudinary";
import { dataService } from "@/lib/dataService";

export const runtime = "nodejs";

// GET - Retrieve all uploaded assets
export async function GET() {
  try {
    const uploads = await dataService.getUploads();
    return NextResponse.json({
      success: true,
      data: uploads,
    });
  } catch (error) {
    console.error("Fetch Uploads Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch uploads: " + error.message },
      { status: 500 }
    );
  }
}

// POST - Upload asset (via Multer) and save to DB
export async function POST(request) {
  try {
    // 1. Parse request using Multer
    const { req } = await runMulter(request, multerUpload.single("file"));
    const file = req.file;

    if (!file) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    // 2. Upload to Cloudinary
    const result = await uploadImage(file.buffer, "topperzy_admin");

    // 3. Save to database
    const sizeInKb = (file.size / 1024).toFixed(1) + " KB";
    const savedUpload = await dataService.createUpload({
      name: file.originalname || file.name || "uploaded-image",
      url: result.url,
      publicId: result.public_id,
      size: sizeInKb,
    });

    // 4. Return response (supporting existing fields "url" and "publicId")
    return NextResponse.json({
      success: true,
      url: result.url,
      publicId: result.public_id,
      data: savedUpload,
    });
  } catch (error) {
    console.error("Image Upload API Error:", error);
    return NextResponse.json(
      { error: "Image upload failed. " + error.message },
      { status: 500 }
    );
  }
}

// DELETE - Remove asset from Cloudinary and DB
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const publicId = searchParams.get("publicId");

    if (!id && !publicId) {
      return NextResponse.json(
        { error: "Asset ID or publicId is required for deletion." },
        { status: 400 }
      );
    }

    if (publicId) {
      // 1. Delete from Cloudinary
      await deleteImage(publicId);

      // 2. Clean up from uploads database if a matching record exists
      try {
        const uploads = await dataService.getUploads();
        const asset = uploads.find((u) => u.publicId === publicId);
        if (asset) {
          await dataService.deleteUpload(asset._id);
        }
      } catch (dbErr) {
        console.error("Failed to clean up upload record during direct publicId delete:", dbErr);
      }

      return NextResponse.json({
        success: true,
        message: "Asset deleted successfully from Cloudinary.",
      });
    }

    // 1. Get the upload metadata to find publicId
    const asset = await dataService.getUploadById(id);
    if (!asset) {
      return NextResponse.json(
        { error: "Asset not found in database." },
        { status: 404 }
      );
    }

    // 2. Delete from Cloudinary
    if (asset.publicId) {
      await deleteImage(asset.publicId);
    }

    // 3. Delete from database
    const success = await dataService.deleteUpload(id);

    if (!success) {
      return NextResponse.json(
        { error: "Failed to delete asset from database." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Asset deleted successfully from Cloudinary and database.",
    });
  } catch (error) {
    console.error("Delete Asset Error:", error);
    return NextResponse.json(
      { error: "Failed to delete asset: " + error.message },
      { status: 500 }
    );
  }
}
