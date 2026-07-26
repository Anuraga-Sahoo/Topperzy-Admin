import { v2 as cloudinary } from "cloudinary";

// const isCloudinaryConfigured =
//   process.env.CLOUDINARY_CLOUD_NAME &&
//   !process.env.CLOUDINARY_CLOUD_NAME.includes("your_") &&
//   process.env.CLOUDINARY_API_KEY &&
//   !process.env.CLOUDINARY_API_KEY.includes("your_") &&
//   process.env.CLOUDINARY_API_SECRET &&
//   !process.env.CLOUDINARY_API_SECRET.includes("your_");
const isCloudinaryConfigured = true

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export async function uploadImage(fileBuffer, folder = "topperzy_admin") {
  if (!isCloudinaryConfigured) {
    console.warn("Cloudinary not configured or contains placeholder keys in .env.local. Simulating image upload with data-URI fallback.");
    const base64Image = fileBuffer.toString("base64");
    return {
      url: `data:image/png;base64,${base64Image}`,
      public_id: `simulated_${Date.now()}`,
    };
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      { folder },
      (error, result) => {
        if (error) {
          console.error("Cloudinary upload error:", error);
          return reject(error);
        }
        resolve({
          url: result.secure_url,
          public_id: result.public_id,
        });
      }
    ).end(fileBuffer);
  });
}

export async function deleteImage(publicId) {
  if (!publicId) return { result: "ok" };

  if (!isCloudinaryConfigured) {
    console.warn("Cloudinary not configured. Simulating delete operation.");
    return { result: "ok" };
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(publicId, (error, result) => {
      if (error) {
        console.error("Cloudinary delete error:", error);
        return reject(error);
      }
      resolve(result);
    });
  });
}
