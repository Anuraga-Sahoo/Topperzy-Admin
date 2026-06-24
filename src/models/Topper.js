import mongoose from "mongoose";

const TopperSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    rank: { type: Number, required: true },
    score: { type: Number, required: true },
    examName: { type: String, required: true },
    year: { type: Number, required: true },
    testimonial: { type: String, default: "" },
    avatar: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Topper || mongoose.model("Topper", TopperSchema);
