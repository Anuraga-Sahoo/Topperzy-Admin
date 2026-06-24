import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function dbConnect() {
  if (cached.conn) {
    return { conn: cached.conn, isDemo: false };
  }

  if (!MONGODB_URI || MONGODB_URI.includes("your_mongodb_") || MONGODB_URI === "") {
    return { conn: null, isDemo: true };
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 2000, // 2-second timeout for quick fallback
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts)
      .then((m) => {
        console.log("Connected to MongoDB successfully!");
        return m;
      })
      .catch((err) => {
        console.warn("Failed to connect to MongoDB, falling back to JSON Demo Mode. Error:", err.message);
        cached.promise = null;
        return null;
      });
  }

  try {
    const conn = await cached.promise;
    if (!conn) {
      return { conn: null, isDemo: true };
    }
    cached.conn = conn;
    return { conn: cached.conn, isDemo: false };
  } catch (e) {
    cached.promise = null;
    return { conn: null, isDemo: true };
  }
}
