import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { dbConnect } from "./db";
import Exercise from "../models/Exercise";
import Class from "../models/Class";
import Subject from "../models/Subject";
import Chapter from "../models/Chapter";
import { deleteImage } from "./cloudinary";

const JSON_DB_PATH = path.join(process.cwd(), ".topperzy_db.json");

// Helper: read local JSON DB
function readJsonDb() {
  if (!fs.existsSync(JSON_DB_PATH)) {
    return { exercises: [] };
  }
  try {
    const data = fs.readFileSync(JSON_DB_PATH, "utf-8");
    const parsed = JSON.parse(data);
    if (!parsed.exercises) parsed.exercises = [];
    return parsed;
  } catch (error) {
    console.error("Error reading JSON database:", error);
    return { exercises: [] };
  }
}

// Helper: write local JSON DB
function writeJsonDb(data) {
  try {
    const db = readJsonDb();
    const merged = { ...db, ...data };
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(merged, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing to JSON database:", error);
  }
}

// Helper: generate 24-char hex ID for JSON fallback
const generateId = () =>
  Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join("");

// Helper to extract Cloudinary public IDs of images inside a text/HTML string
export function extractImagePublicIds(text) {
  if (!text) return [];
  const regex = /https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/v\d+\/([a-zA-Z0-9_\-/]+)\.[a-z]+/g;
  const publicIds = [];
  let match;
  while ((match = regex.exec(text)) !== null) {
    publicIds.push(match[1]);
  }
  return publicIds;
}

// Extract all Cloudinary public IDs from an exercise document
function getExerciseAllImageIds(exercise) {
  const ids = [];
  if (!exercise || !exercise.questions) return ids;
  
  exercise.questions.forEach((q) => {
    // 1. Text editor images
    ids.push(...extractImagePublicIds(q.questionText));
    ids.push(...extractImagePublicIds(q.answerText));
    ids.push(...extractImagePublicIds(q.explanationText));
    
    // 2. MCQ Option images
    if (q.options) {
      q.options.forEach((opt) => {
        ids.push(...extractImagePublicIds(opt.text));
      });
    }

    // 3. Attachments
    if (q.images) {
      q.images.forEach((imgUrl) => {
        ids.push(...extractImagePublicIds(imgUrl));
      });
    }
  });

  return Array.from(new Set(ids)); // Deduplicate
}

export const exerciseService = {
  // Generate a unique SEO slug
  async generateUniqueSlug(baseText) {
    let slug = baseText
      .toString()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^\w\-]+/g, "")
      .replace(/\-\-+/g, "-")
      .replace(/^-+/, "")
      .replace(/-+$/, "");

    if (!slug) slug = "exercise";

    const { isDemo } = await dbConnect();
    let uniqueSlug = slug;
    let counter = 1;
    let exists = true;

    while (exists) {
      if (isDemo) {
        const db = readJsonDb();
        exists = db.exercises?.some((e) => e.seoSlug === uniqueSlug) || false;
      } else {
        const found = await Exercise.findOne({ seoSlug: uniqueSlug });
        exists = !!found;
      }

      if (exists) {
        counter++;
        uniqueSlug = `${slug}-${counter}`;
      }
    }

    return uniqueSlug;
  },

  // GET LIST OF EXERCISES
  async getExercises({
    search = "",
    status = "",
    classId = "",
    subjectId = "",
    chapterId = "",
    board = "",
    book = "",
    difficulty = "",
    page = 1,
    limit = 10,
  } = {}) {
    const { isDemo } = await dbConnect();
    const skip = (page - 1) * limit;

    if (isDemo) {
      const db = readJsonDb();
      let list = db.exercises || [];

      // Filter by Class
      if (classId) {
        list = list.filter((e) => e.classId === classId);
      }
      // Filter by Subject
      if (subjectId) {
        list = list.filter((e) => e.subjectId === subjectId);
      }
      // Filter by Chapter
      if (chapterId) {
        list = list.filter((e) => e.chapterId === chapterId);
      }
      // Filter by Status
      if (status) {
        list = list.filter((e) => e.status === status);
      }
      // Filter by Board
      if (board) {
        list = list.filter((e) => e.board?.toLowerCase() === board.toLowerCase());
      }
      // Filter by Book
      if (book) {
        list = list.filter((e) => e.book?.toLowerCase() === book.toLowerCase());
      }
      // Filter by Difficulty (search inside questions)
      if (difficulty) {
        list = list.filter((e) => e.questions?.some((q) => q.difficulty === difficulty));
      }
      // Filter by Search text (title, description, exerciseNumber)
      if (search) {
        const q = search.toLowerCase();
        list = list.filter(
          (e) =>
            e.title?.toLowerCase().includes(q) ||
            e.description?.toLowerCase().includes(q) ||
            e.exerciseNumber?.toLowerCase().includes(q) ||
            e.chapterName?.toLowerCase().includes(q) ||
            e.subjectName?.toLowerCase().includes(q)
        );
      }

      // Sort by newest updated
      list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

      const total = list.length;
      const paginatedList = list.slice(skip, skip + limit);
      const pages = Math.ceil(total / limit);

      return {
        exercises: paginatedList,
        total,
        page,
        pages,
      };
    } else {
      const query = {};

      if (classId) query.classId = classId;
      if (subjectId) query.subjectId = subjectId;
      if (chapterId) query.chapterId = chapterId;
      if (status) query.status = status;
      if (board) query.board = { $regex: new RegExp(`^${board}$`, "i") };
      if (book) query.book = { $regex: new RegExp(`^${book}$`, "i") };
      if (difficulty) {
        query["questions.difficulty"] = difficulty;
      }

      if (search) {
        query.$or = [
          { title: { $regex: search, $options: "i" } },
          { description: { $regex: search, $options: "i" } },
          { exerciseNumber: { $regex: search, $options: "i" } },
          { chapterName: { $regex: search, $options: "i" } },
          { subjectName: { $regex: search, $options: "i" } },
        ];
      }

      const total = await Exercise.countDocuments(query);
      const exercises = await Exercise.find(query)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit);

      const pages = Math.ceil(total / limit);

      return {
        exercises,
        total,
        page,
        pages,
      };
    }
  },

  // GET SINGLE EXERCISE
  async getExerciseById(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      return db.exercises?.find((e) => e._id === id) || null;
    } else {
      return await Exercise.findById(id);
    }
  },

  // CREATE EXERCISE
  async createExercise(data) {
    const { isDemo } = await dbConnect();

    // Cache parent names from MongoDB
    if (!isDemo) {
      try {
        if (data.classId) {
          const c = await Class.findById(data.classId);
          if (c) data.className = c.name;
        }
        if (data.subjectId) {
          const s = await Subject.findById(data.subjectId);
          if (s) data.subjectName = s.name;
        }
        if (data.chapterId) {
          const ch = await Chapter.findById(data.chapterId);
          if (ch) data.chapterName = ch.name;
        }
      } catch (err) {
        console.error("Error loading hierarchy names for exercise cache:", err);
      }
    } else {
      // In Demo mode, populate with placeholder/sample names if missing
      data.className = data.className || "Class " + (data.classId || "10");
      data.subjectName = data.subjectName || "Subject " + (data.subjectId || "Science");
      data.chapterName = data.chapterName || "Chapter " + (data.chapterId || "1");
    }

    // Force unique slug
    data.seoSlug = await this.generateUniqueSlug(data.seoSlug || `${data.book}-${data.chapterName}-${data.exerciseNumber}`);

    if (isDemo) {
      const db = readJsonDb();
      const newExercise = {
        _id: generateId(),
        views: 0,
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.exercises.push(newExercise);
      writeJsonDb({ exercises: db.exercises });
      return newExercise;
    } else {
      return await Exercise.create(data);
    }
  },

  // UPDATE EXERCISE
  async updateExercise(id, data) {
    const { isDemo } = await dbConnect();
    const existing = await this.getExerciseById(id);
    if (!existing) throw new Error("Exercise not found.");

    // Handle slug updates
    if (data.seoSlug && data.seoSlug !== existing.seoSlug) {
      data.seoSlug = await this.generateUniqueSlug(data.seoSlug);
    }

    // Cache parent names from MongoDB
    if (!isDemo) {
      try {
        if (data.classId && data.classId !== existing.classId?.toString()) {
          const c = await Class.findById(data.classId);
          if (c) data.className = c.name;
        }
        if (data.subjectId && data.subjectId !== existing.subjectId?.toString()) {
          const s = await Subject.findById(data.subjectId);
          if (s) data.subjectName = s.name;
        }
        if (data.chapterId && data.chapterId !== existing.chapterId?.toString()) {
          const ch = await Chapter.findById(data.chapterId);
          if (ch) data.chapterName = ch.name;
        }
      } catch (err) {
        console.error("Error loading hierarchy names for exercise cache:", err);
      }
    }

    // Clean up replaced or deleted images from Cloudinary
    const oldImageIds = getExerciseAllImageIds(existing);
    const newImageIds = getExerciseAllImageIds(data);
    const deletedImageIds = oldImageIds.filter((imgId) => !newImageIds.includes(imgId));

    for (const publicId of deletedImageIds) {
      try {
        await deleteImage(publicId);
      } catch (err) {
        console.error("Cloudinary image deletion failed for ID:", publicId, err);
      }
    }

    if (isDemo) {
      const db = readJsonDb();
      const list = db.exercises || [];
      const idx = list.findIndex((e) => e._id === id);
      if (idx === -1) return null;

      const updatedExercise = {
        ...list[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      list[idx] = updatedExercise;
      writeJsonDb({ exercises: list });
      return updatedExercise;
    } else {
      return await Exercise.findByIdAndUpdate(id, data, { new: true });
    }
  },

  // DELETE EXERCISE
  async deleteExercise(id) {
    const existing = await this.getExerciseById(id);
    if (!existing) return false;

    // Clean up all associated images from Cloudinary
    const imageIds = getExerciseAllImageIds(existing);
    for (const publicId of imageIds) {
      try {
        await deleteImage(publicId);
      } catch (err) {
        console.error("Cloudinary image deletion failed for ID:", publicId, err);
      }
    }

    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const list = db.exercises || [];
      const filtered = list.filter((e) => e._id !== id);
      if (list.length === filtered.length) return false;
      writeJsonDb({ exercises: filtered });
      return true;
    } else {
      const res = await Exercise.findByIdAndDelete(id);
      return !!res;
    }
  },

  // GET CMS METRIC STATS
  async getStats() {
    const { isDemo } = await dbConnect();
    let exercises = [];
    let classesCount = 0;
    let subjectsCount = 0;
    let chaptersCount = 0;

    if (isDemo) {
      const db = readJsonDb();
      exercises = db.exercises || [];
      classesCount = db.classes?.length || 5;
      subjectsCount = db.subjects?.length || 10;
      chaptersCount = db.chapters?.length || 20;
    } else {
      exercises = await Exercise.find({});
      classesCount = await Class.countDocuments({});
      subjectsCount = await Subject.countDocuments({});
      chaptersCount = await Chapter.countDocuments({});
    }

    const totalQuestions = exercises.reduce((sum, e) => sum + (e.questions?.length || 0), 0);
    const publishedCount = exercises.filter((e) => e.status === "Published").length;
    const draftCount = exercises.filter((e) => e.status === "Draft").length;

    // Last 5 exercises created/updated
    const sorted = [...exercises].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    const recentUploads = sorted.slice(0, 5).map((e) => ({
      _id: e._id,
      title: e.title,
      exerciseNumber: e.exerciseNumber,
      className: e.className,
      subjectName: e.subjectName,
      chapterName: e.chapterName,
      questionsCount: e.questions?.length || 0,
      status: e.status,
      updatedAt: e.updatedAt || e.createdAt,
    }));

    return {
      totalClasses: classesCount,
      totalSubjects: subjectsCount,
      totalChapters: chaptersCount,
      totalExercises: exercises.length,
      totalQuestions,
      published: publishedCount,
      draft: draftCount,
      recentUploads,
    };
  },
};
