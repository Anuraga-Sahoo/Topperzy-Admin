import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { dbConnect } from "./db";
import Admin from "../models/Admin";
import Student from "../models/Student";
import Topper from "../models/Topper";
import Upload from "../models/Upload";

const JSON_DB_PATH = path.join(process.cwd(), ".topperzy_db.json");

// Generate a mock MongoDB-like ObjectId (24-char hex)
const generateId = () =>
  Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join("");

// Seed data
const defaultHashedPassword = bcrypt.hashSync("Admin123!", 10);
const DEFAULT_SEED_DATA = {
  admins: [
    {
      _id: "65a7fcd88b0b8c3e80931201",
      name: "Topperzy Admin",
      email: "admin@topperzy.com",
      password: defaultHashedPassword,
      avatar: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  students: [
    {
      _id: "696cda28403514912a706e18",
      name: "Arati Sahoo",
      email: "sahuarati557@gmail.com",
      image: "https://lh3.googleusercontent.com/a/ACg8ocJC9UsQHGPzNYea1sID-XFZGvrdzR2IG7lOlj3TFL0aDfKVeA=s96-c",
      subscription: "paid",
      phone: "6371889668",
      paymentStatus: "free",
      createdAt: "2026-01-18T13:03:36.699Z",
      updatedAt: "2026-01-18T13:03:36.699Z",
    },
    {
      _id: "65a7fcd88b0b8c3e80931203",
      name: "Sneha Patel",
      email: "sneha.p@yahoo.com",
      image: "",
      subscription: "free",
      phone: "9876543210",
      paymentStatus: "free",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "65a7fcd88b0b8c3e80931204",
      name: "Rohan Das",
      email: "rohan.das@outlook.com",
      image: "",
      subscription: "paid",
      phone: "9988776655",
      paymentStatus: "paid",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "65a7fcd88b0b8c3e80931205",
      name: "Pooja Rao",
      email: "pooja.rao@gmail.com",
      image: "",
      subscription: "free",
      phone: "7766554433",
      paymentStatus: "free",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "65a7fcd88b0b8c3e80931206",
      name: "Vikram Singh",
      email: "vikram.s@topperzy.edu",
      image: "",
      subscription: "paid",
      phone: "8899001122",
      paymentStatus: "pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  toppers: [
    {
      _id: "65a7fcd88b0b8c3e80931207",
      name: "Aditya Sharma",
      rank: 1,
      score: 98.5,
      examName: "National Scholarship Exam",
      year: 2026,
      testimonial: "Topperzy provided me with the exact practice material and mock tests I needed. The ranking system kept me highly motivated!",
      avatar: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "65a7fcd88b0b8c3e80931208",
      name: "Sneha Patel",
      rank: 2,
      score: 97.2,
      examName: "IIT-JEE Mock Grand Test",
      year: 2026,
      testimonial: "The analytical graphs and performance metrics helped me identify my weak spots. I highly recommend the mock test series!",
      avatar: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "65a7fcd88b0b8c3e80931209",
      name: "Rohan Das",
      rank: 3,
      score: 95.8,
      examName: "NEET Mock Grand Test",
      year: 2026,
      testimonial: "Excellent revision notes and responsive faculty. The topper interviews on this site gave me great insights into preparation strategies.",
      avatar: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  uploads: [],
};

// Helper: read JSON DB
function readJsonDb() {
  if (!fs.existsSync(JSON_DB_PATH)) {
    writeJsonDb(DEFAULT_SEED_DATA);
    return DEFAULT_SEED_DATA;
  }
  try {
    const data = fs.readFileSync(JSON_DB_PATH, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading JSON database, resetting. Error:", error);
    writeJsonDb(DEFAULT_SEED_DATA);
    return DEFAULT_SEED_DATA;
  }
}

// Helper: write JSON DB
function writeJsonDb(data) {
  try {
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing to JSON database:", error);
  }
}

// Ensure the JSON DB is initialized on service load
readJsonDb();

export const dataService = {
  // Check Mode
  async getDbMode() {
    const { isDemo } = await dbConnect();
    return isDemo ? "Demo Mode (JSON File)" : "MongoDB Connected";
  },

  // RESET / RE-SEED database (mainly for settings page)
  async seedDatabase() {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      writeJsonDb(DEFAULT_SEED_DATA);
      return { success: true, message: "Demo Database reset to defaults." };
    } else {
      // Clear existing records and re-seed in MongoDB
      await Admin.deleteMany({});
      await Student.deleteMany({});
      await Topper.deleteMany({});

      // Hash password and seed admin
      await Admin.create(DEFAULT_SEED_DATA.admins);
      await Student.create(DEFAULT_SEED_DATA.students);
      await Topper.create(DEFAULT_SEED_DATA.toppers);

      return { success: true, message: "MongoDB seeded successfully." };
    }
  },

  // ================= ADMINS =================
  async getAdminByEmail(email) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      return db.admins.find((admin) => admin.email === email) || null;
    } else {
      return await Admin.findOne({ email });
    }
  },

  async verifyAdmin(email, password) {
    const admin = await this.getAdminByEmail(email);
    if (!admin) return null;
    const isValid = await bcrypt.compare(password, admin.password);
    if (!isValid) return null;
    return { id: admin._id, name: admin.name, email: admin.email, avatar: admin.avatar };
  },

  async getAdminById(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      return db.admins.find((admin) => admin._id === id) || null;
    } else {
      return await Admin.findById(id);
    }
  },

  async updateAdmin(id, data) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const idx = db.admins.findIndex((admin) => admin._id === id);
      if (idx === -1) return null;
      
      const updated = {
        ...db.admins[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      if (data.password) {
        updated.password = bcrypt.hashSync(data.password, 10);
      }
      db.admins[idx] = updated;
      writeJsonDb(db);
      return updated;
    } else {
      const updateObj = { ...data };
      if (data.password) {
        updateObj.password = await bcrypt.hash(data.password, 10);
      }
      return await Admin.findByIdAndUpdate(id, updateObj, { new: true });
    }
  },

  // ================= STUDENTS =================
  async getStudents() {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      // Sort by date descending
      db.students.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return db.students;
    } else {
      return await Student.find({}).sort({ createdAt: -1 });
    }
  },

  async getStudentById(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      return db.students.find((student) => student._id === id) || null;
    } else {
      return await Student.findById(id);
    }
  },

  async createStudent(data) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const newStudent = {
        _id: generateId(),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.students.push(newStudent);
      db.students.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      writeJsonDb(db);
      return newStudent;
    } else {
      return await Student.create(data);
    }
  },

  async updateStudent(id, data) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const idx = db.students.findIndex((student) => student._id === id);
      if (idx === -1) return null;

      const updated = {
        ...db.students[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      db.students[idx] = updated;
      db.students.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      writeJsonDb(db);
      return updated;
    } else {
      return await Student.findByIdAndUpdate(id, data, { new: true });
    }
  },

  async deleteStudent(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const filtered = db.students.filter((student) => student._id !== id);
      if (filtered.length === db.students.length) return false;
      db.students = filtered;
      writeJsonDb(db);
      return true;
    } else {
      const res = await Student.findByIdAndDelete(id);
      return !!res;
    }
  },

  // ================= TOPPERS =================
  async getToppers() {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      return db.toppers;
    } else {
      return await Topper.find({}).sort({ rank: 1 });
    }
  },

  async getTopperById(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      return db.toppers.find((topper) => topper._id === id) || null;
    } else {
      return await Topper.findById(id);
    }
  },

  async createTopper(data) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const newTopper = {
        _id: generateId(),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.toppers.push(newTopper);
      db.toppers.sort((a, b) => a.rank - b.rank);
      writeJsonDb(db);
      return newTopper;
    } else {
      return await Topper.create(data);
    }
  },

  async updateTopper(id, data) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const idx = db.toppers.findIndex((topper) => topper._id === id);
      if (idx === -1) return null;

      const updated = {
        ...db.toppers[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      db.toppers[idx] = updated;
      db.toppers.sort((a, b) => a.rank - b.rank);
      writeJsonDb(db);
      return updated;
    } else {
      return await Topper.findByIdAndUpdate(id, data, { new: true });
    }
  },

  async deleteTopper(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const filtered = db.toppers.filter((topper) => topper._id !== id);
      if (filtered.length === db.toppers.length) return false;
      db.toppers = filtered;
      writeJsonDb(db);
      return true;
    } else {
      const res = await Topper.findByIdAndDelete(id);
      return !!res;
    }
  },

  // ================= UPLOADS =================
  async getUploads() {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      if (!db.uploads) db.uploads = [];
      db.uploads.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return db.uploads;
    } else {
      return await Upload.find({}).sort({ createdAt: -1 });
    }
  },

  async createUpload(data) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      if (!db.uploads) db.uploads = [];
      const newUpload = {
        _id: generateId(),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.uploads.push(newUpload);
      db.uploads.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      writeJsonDb(db);
      return newUpload;
    } else {
      return await Upload.create(data);
    }
  },

  async deleteUpload(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      if (!db.uploads) db.uploads = [];
      const filtered = db.uploads.filter((upload) => upload._id !== id);
      if (filtered.length === db.uploads.length) return false;
      db.uploads = filtered;
      writeJsonDb(db);
      return true;
    } else {
      const res = await Upload.findByIdAndDelete(id);
      return !!res;
    }
  },

  async getUploadById(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      if (!db.uploads) db.uploads = [];
      return db.uploads.find((upload) => upload._id === id) || null;
    } else {
      return await Upload.findById(id);
    }
  },
};
