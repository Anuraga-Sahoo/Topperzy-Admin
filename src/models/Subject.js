import mongoose from "mongoose";

const SubjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  associatedChapterIds: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chapter",
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

if (mongoose.models.Subject) {
  delete mongoose.models.Subject;
}

export default mongoose.model("Subject", SubjectSchema);
