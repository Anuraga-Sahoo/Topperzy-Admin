import mongoose from "mongoose";

const OptionSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  isCorrect: {
    type: Boolean,
    default: false,
  },
});

const QuestionSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
  },
  questionNumber: {
    type: String,
    required: true,
  },
  questionType: {
    type: String,
    required: true,
    enum: ["MCQ", "Short Answer", "Long Answer", "Numerical", "Assertion Reason", "Fill in Blank", "True False"],
  },
  questionText: {
    type: String,
    default: "",
  },
  answerText: {
    type: String,
    default: "",
  },
  explanationText: {
    type: String,
    default: "",
  },
  difficulty: {
    type: String,
    default: "Medium",
    enum: ["Easy", "Medium", "Hard"],
  },
  marks: {
    type: Number,
    default: 1,
  },
  estimatedTime: {
    type: Number, // in minutes
    default: 2,
  },
  tags: [String],
  options: [OptionSchema],
  images: [String], // Array of Cloudinary image URLs
});

const ExerciseSchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      default: null,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      default: null,
    },
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chapter",
      default: null,
    },
    className: String,
    subjectName: String,
    chapterName: String,
    board: {
      type: String,
      required: true,
    },
    book: {
      type: String,
      required: true,
    },
    exerciseNumber: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: String,
    status: {
      type: String,
      default: "Draft",
      enum: ["Draft", "Published"],
    },
    featured: {
      type: Boolean,
      default: false,
    },
    seoSlug: {
      type: String,
      required: true,
      unique: true,
    },
    views: {
      type: Number,
      default: 0,
    },
    questions: [QuestionSchema],
  },
  { timestamps: true }
);

if (mongoose.models.Exercise) {
  delete mongoose.models.Exercise;
}

export default mongoose.model("Exercise", ExerciseSchema);
