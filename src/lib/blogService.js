import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { dbConnect } from "./db";
import Blog from "../models/Blog";
import BlogCategory from "../models/BlogCategory";
import { deleteImage } from "./cloudinary";

const JSON_DB_PATH = path.join(process.cwd(), ".topperzy_db.json");

// Helper: read local JSON DB
function readJsonDb() {
  if (!fs.existsSync(JSON_DB_PATH)) {
    return { blogs: [] };
  }
  try {
    const data = fs.readFileSync(JSON_DB_PATH, "utf-8");
    const parsed = JSON.parse(data);
    if (!parsed.blogs) parsed.blogs = [];
    return parsed;
  } catch (error) {
    console.error("Error reading JSON database:", error);
    return { blogs: [] };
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

// Helper: Extract Cloudinary public IDs of content images in TipTap editor HTML
export function extractContentImagePublicIds(html) {
  if (!html) return [];
  // Match Cloudinary secure URLs and extract public IDs inside "blogs/content/..."
  const regex = /https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/v\d+\/([a-zA-Z0-9_\-/]+)\.[a-z]+/g;
  const publicIds = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    const publicId = match[1];
    if (publicId.startsWith("blogs/content")) {
      publicIds.push(publicId);
    }
  }
  return publicIds;
}

export const blogService = {
  // GET ALL BLOGS (Admin list and Public list)
  async getBlogs({ search = "", status = "", category = "", tag = "", featured = null, page = 1, limit = 10, includeDeleted = false } = {}) {
    const { isDemo } = await dbConnect();
    const skip = (page - 1) * limit;

    if (isDemo) {
      const db = readJsonDb();
      let list = db.blogs || [];

      // Filter deleted
      if (!includeDeleted) {
        list = list.filter((b) => !b.isDeleted);
      }

      // Filter status
      if (status) {
        list = list.filter((b) => b.status === status);
      }

      // Filter category
      if (category) {
        const cats = db.categories || [];
        const catObj = cats.find(c => c._id === category || c.name.toLowerCase() === category.toLowerCase() || c.slug?.toLowerCase() === category.toLowerCase());
        const catId = catObj ? catObj._id : category;
        list = list.filter((b) => {
          const bCatId = (typeof b.category === "object") ? b.category?._id : b.category;
          return bCatId === catId || b.category?.toLowerCase() === category.toLowerCase();
        });
      }

      // Filter tags
      if (tag) {
        list = list.filter((b) => b.tags?.some((t) => t.toLowerCase() === tag.toLowerCase()));
      }

      // Filter featured
      if (featured !== null) {
        list = list.filter((b) => b.featured === (featured === "true" || featured === true));
      }

      // Filter search
      if (search) {
        const q = search.toLowerCase();
        list = list.filter(
          (b) =>
            b.title?.toLowerCase().includes(q) ||
            b.excerpt?.toLowerCase().includes(q) ||
            b.content?.toLowerCase().includes(q)
        );
      }

      // Sort: newest first
      list.sort((a, b) => {
        if (status === "Published") {
          const dateA = a.publishedAt ? new Date(a.publishedAt) : new Date(a.createdAt);
          const dateB = b.publishedAt ? new Date(b.publishedAt) : new Date(b.createdAt);
          return dateB - dateA;
        } else {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
      });

      const total = list.length;
      const paginatedList = list.slice(skip, skip + limit);
      const pages = Math.ceil(total / limit);

      const categories = db.categories || [];
      const populatedList = paginatedList.map(blog => {
        const catObj = categories.find(c => c._id === blog.category || c.name === blog.category);
        return {
          ...blog,
          category: catObj ? { _id: catObj._id, name: catObj.name, slug: catObj.slug } : blog.category
        };
      });

      return {
        blogs: populatedList,
        total,
        page,
        pages,
      };
    } else {
      const query = {};

      if (!includeDeleted) {
        query.isDeleted = { $ne: true };
      }

      if (status) {
        query.status = status;
      }

      if (category) {
        if (mongoose.isValidObjectId(category)) {
          query.category = category;
        } else {
          const foundCat = await BlogCategory.findOne({
            $or: [
              { name: { $regex: new RegExp(`^${category}$`, "i") } },
              { slug: { $regex: new RegExp(`^${category}$`, "i") } },
            ]
          });
          if (foundCat) {
            query.category = foundCat._id;
          } else {
            query.category = new mongoose.Types.ObjectId();
          }
        }
      }

      if (tag) {
        query.tags = { $regex: new RegExp(`^${tag}$`, "i") };
      }

      if (featured !== null) {
        query.featured = featured === "true" || featured === true;
      }

      if (search) {
        query.$or = [
          { title: { $regex: search, $options: "i" } },
          { excerpt: { $regex: search, $options: "i" } },
          { content: { $regex: search, $options: "i" } },
        ];
      }

      const total = await Blog.countDocuments(query);
      const sort = status === "Published" ? { publishedAt: -1, createdAt: -1 } : { createdAt: -1 };
      const blogs = await Blog.find(query)
        .populate("category")
        .sort(sort)
        .skip(skip)
        .limit(limit);

      const pages = Math.ceil(total / limit);

      return {
        blogs,
        total,
        page,
        pages,
      };
    }
  },

  // GET BLOG BY ID
  async getBlogById(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const blog = db.blogs?.find((b) => b._id === id && !b.isDeleted) || null;
      if (blog) {
        const catObj = db.categories?.find(c => c._id === blog.category || c.name === blog.category);
        return {
          ...blog,
          category: catObj ? { _id: catObj._id, name: catObj.name, slug: catObj.slug } : blog.category
        };
      }
      return null;
    } else {
      return await Blog.findOne({ _id: id, isDeleted: { $ne: true } }).populate("category");
    }
  },

  // GET BLOG BY SLUG
  async getBlogBySlug(slug, incrementViews = false) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const list = db.blogs || [];
      const idx = list.findIndex((b) => b.slug === slug && !b.isDeleted);
      if (idx === -1) return null;

      if (incrementViews) {
        list[idx].views = (list[idx].views || 0) + 1;
        writeJsonDb({ blogs: list });
      }

      const blog = list[idx];
      const catObj = db.categories?.find(c => c._id === blog.category || c.name === blog.category);
      return {
        ...blog,
        category: catObj ? { _id: catObj._id, name: catObj.name, slug: catObj.slug } : blog.category
      };
    } else {
      if (incrementViews) {
        return await Blog.findOneAndUpdate(
          { slug, isDeleted: { $ne: true } },
          { $inc: { views: 1 } },
          { new: true }
        ).populate("category");
      }
      return await Blog.findOne({ slug, isDeleted: { $ne: true } }).populate("category");
    }
  },

  // CREATE NEW BLOG
  async createBlog(data) {
    const { isDemo } = await dbConnect();

    // Force unique slug
    data.slug = await this.generateUniqueSlug(data.slug || data.title);

    // Set publishedAt timestamp
    if (data.status === "Published") {
      data.publishedAt = new Date().toISOString();
    }

    if (isDemo) {
      const db = readJsonDb();
      const newBlog = {
        _id: generateId(),
        views: 0,
        isDeleted: false,
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.blogs.push(newBlog);
      writeJsonDb({ blogs: db.blogs });
      return newBlog;
    } else {
      return await Blog.create(data);
    }
  },

  // UPDATE BLOG (Handles image cleanups on Cloudinary)
  async updateBlog(id, data) {
    const { isDemo } = await dbConnect();
    const existing = await this.getBlogById(id);
    if (!existing) throw new Error("Blog not found.");

    // Handle slug updates
    if (data.slug && data.slug !== existing.slug) {
      data.slug = await this.generateUniqueSlug(data.slug);
    }

    // Set publishedAt timestamp
    if (data.status === "Published" && existing.status !== "Published") {
      data.publishedAt = new Date().toISOString();
    }

    // Clean up replaced or removed cover image from Cloudinary
    if (existing.coverImagePublicId && data.coverImagePublicId !== existing.coverImagePublicId) {
      await deleteImage(existing.coverImagePublicId);
    }

    // Clean up deleted editor images from Cloudinary
    if (data.content !== undefined) {
      const oldImageIds = extractContentImagePublicIds(existing.content);
      const newImageIds = extractContentImagePublicIds(data.content);
      const deletedImageIds = oldImageIds.filter((id) => !newImageIds.includes(id));

      for (const publicId of deletedImageIds) {
        await deleteImage(publicId);
      }
    }

    if (isDemo) {
      const db = readJsonDb();
      const list = db.blogs || [];
      const idx = list.findIndex((b) => b._id === id);
      if (idx === -1) return null;

      const updatedBlog = {
        ...list[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      list[idx] = updatedBlog;
      writeJsonDb({ blogs: list });
      return updatedBlog;
    } else {
      return await Blog.findByIdAndUpdate(id, data, { new: true });
    }
  },

  // DELETE BLOG (Soft delete + Cloudinary cleanups)
  async deleteBlog(id) {
    const existing = await this.getBlogById(id);
    if (!existing) return false;

    // Clean up cover image
    if (existing.coverImagePublicId) {
      await deleteImage(existing.coverImagePublicId);
    }

    // Clean up content images
    const contentImageIds = extractContentImagePublicIds(existing.content);
    for (const publicId of contentImageIds) {
      await deleteImage(publicId);
    }

    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const list = db.blogs || [];
      const idx = list.findIndex((b) => b._id === id);
      if (idx === -1) return false;

      list[idx].isDeleted = true;
      list[idx].status = "Archived";
      list[idx].updatedAt = new Date().toISOString();
      writeJsonDb({ blogs: list });
      return true;
    } else {
      const res = await Blog.findByIdAndUpdate(id, { isDeleted: true, status: "Archived" }, { new: true });
      return !!res;
    }
  },

  // Generate a unique slug checking databases
  async generateUniqueSlug(baseText) {
    let slug = baseText
      .toString()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^\w\-]+/g, "")
      .replace(/\-\-+/g, "-")
      .replace(/^-+/, "")
      .replace(/-+$/, "");

    if (!slug) slug = "post";

    const { isDemo } = await dbConnect();
    let uniqueSlug = slug;
    let counter = 1;
    let exists = true;

    while (exists) {
      if (isDemo) {
        const db = readJsonDb();
        exists = db.blogs?.some((b) => b.slug === uniqueSlug && !b.isDeleted) || false;
      } else {
        const found = await Blog.findOne({ slug: uniqueSlug, isDeleted: { $ne: true } });
        exists = !!found;
      }

      if (exists) {
        counter++;
        uniqueSlug = `${slug}-${counter}`;
      }
    }

    return uniqueSlug;
  },

  // GET ALL CATEGORIES
  async getCategories() {
    const { isDemo } = await dbConnect();
    const defaultCategories = [
      { name: "Tutorials", slug: "tutorials" },
      { name: "Study Guides", slug: "study-guides" },
      { name: "Notifications", slug: "notifications" },
      { name: "Tips & Tricks", slug: "tips-and-tricks" },
      { name: "Rankings", slug: "rankings" }
    ];

    if (isDemo) {
      const db = readJsonDb();
      if (!db.categories || db.categories.length === 0) {
        // Seed default categories
        const seeded = defaultCategories.map((c, idx) => ({
          _id: (idx + 1).toString(),
          ...c,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }));
        db.categories = seeded;
        writeJsonDb({ categories: seeded });
        return seeded;
      }
      return db.categories;
    } else {
      let list = await BlogCategory.find().sort({ name: 1 });
      if (list.length === 0) {
        // Seed default categories in MongoDB
        await BlogCategory.insertMany(defaultCategories);
        list = await BlogCategory.find().sort({ name: 1 });
      }
      return list;
    }
  },

  // CREATE NEW CATEGORY
  async createCategory(name) {
    const { isDemo } = await dbConnect();
    const cleanName = name.trim();
    if (!cleanName) throw new Error("Category name cannot be empty.");

    const slug = cleanName
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^\w\-]+/g, "")
      .replace(/\-\-+/g, "-")
      .replace(/^-+/, "")
      .replace(/-+$/, "");

    if (isDemo) {
      const db = readJsonDb();
      if (!db.categories) db.categories = [];
      
      const exists = db.categories.some(
        (c) => c.name.toLowerCase() === cleanName.toLowerCase() || c.slug === slug
      );
      if (exists) throw new Error("Category already exists.");

      const newCategory = {
        _id: generateId(),
        name: cleanName,
        slug,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      db.categories.push(newCategory);
      writeJsonDb({ categories: db.categories });
      return newCategory;
    } else {
      const exists = await BlogCategory.findOne({
        $or: [
          { name: { $regex: new RegExp(`^${cleanName}$`, "i") } },
          { slug }
        ]
      });
      if (exists) throw new Error("Category already exists.");

      return await BlogCategory.create({ name: cleanName, slug });
    }
  },

  // DELETE CATEGORY
  async deleteCategory(id) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const list = db.categories || [];
      const filtered = list.filter((c) => c._id !== id);
      const deleted = list.length !== filtered.length;
      if (deleted) {
        writeJsonDb({ categories: filtered });
      }
      return deleted;
    } else {
      const res = await BlogCategory.findByIdAndDelete(id);
      return !!res;
    }
  },

  // GET CATEGORY BY ID OR SLUG (with populated blogs)
  async getCategoryByIdOrSlug(idOrSlug) {
    const { isDemo } = await dbConnect();
    if (isDemo) {
      const db = readJsonDb();
      const cat = db.categories?.find(
        (c) => c._id === idOrSlug || c.slug === idOrSlug
      );
      if (!cat) return null;

      const categoryBlogs = db.blogs?.filter(
        (b) => !b.isDeleted && (b.category === cat._id || b.category === cat.name || b.category?.toLowerCase() === cat.name.toLowerCase())
      ) || [];

      return {
        ...cat,
        blogs: categoryBlogs
      };
    } else {
      const query = mongoose.isValidObjectId(idOrSlug)
        ? { _id: idOrSlug }
        : { slug: idOrSlug.toLowerCase() };

      const category = await BlogCategory.findOne(query);
      if (!category) return null;

      return await BlogCategory.findOne(query).populate({
        path: "blogs",
        match: { isDeleted: { $ne: true } },
        options: { sort: { publishedAt: -1, createdAt: -1 } }
      });
    }
  },
};
