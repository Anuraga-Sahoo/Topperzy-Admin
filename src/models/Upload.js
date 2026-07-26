import mongoose from "mongoose";

const UploadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    size: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.models.Upload || mongoose.model("Upload", UploadSchema);
