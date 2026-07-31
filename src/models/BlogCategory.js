import mongoose from "mongoose";

const BlogCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

BlogCategorySchema.virtual("blogs", {
  ref: "Blog",
  localField: "_id",
  foreignField: "category",
});

export default mongoose.models.BlogCategory || mongoose.model("BlogCategory", BlogCategorySchema);
