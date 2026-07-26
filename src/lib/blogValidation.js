import { z } from "zod";

// Base validation schema for blogs (permits saving incomplete fields in draft mode)
export const blogValidationSchema = z.object({
  title: z
    .string({ required_error: "Title is required" })
    .trim()
    .min(1, "Title cannot be empty"),
  slug: z
    .string({ required_error: "Slug is required" })
    .trim()
    .min(1, "Slug cannot be empty")
    .regex(/^[a-z0-9-_]+$/, "Slug can only contain lowercase letters, numbers, hyphens, and underscores"),
  excerpt: z.string().trim().optional().or(z.literal("")),
  content: z.string().optional().or(z.literal("")),
  coverImage: z.string().trim().optional().or(z.literal("")),
  coverImagePublicId: z.string().trim().optional().or(z.literal("")),
  category: z.string().trim().optional().or(z.literal("")),
  tags: z.array(z.string()).default([]),
  status: z.enum(["Draft", "Published", "Archived"]).default("Draft"),
  featured: z.boolean().default(false),
  seoTitle: z.string().trim().optional().or(z.literal("")),
  seoDescription: z.string().trim().optional().or(z.literal("")),
  keywords: z.array(z.string()).default([]),
  canonicalUrl: z.string().trim().optional().or(z.literal("")),
  author: z.string().trim().optional().or(z.literal("")),
});

// Strict validation schema required before publishing a blog post
export const publishValidationSchema = blogValidationSchema.extend({
  excerpt: z
    .string()
    .trim()
    .min(1, "Excerpt is required before publishing"),
  content: z
    .string()
    .trim()
    .min(10, "Content must have at least 10 characters before publishing"),
  coverImage: z
    .string()
    .trim()
    .min(1, "Cover Image is required before publishing"),
  category: z
    .string()
    .trim()
    .min(1, "Category is required before publishing"),
  seoDescription: z
    .string()
    .trim()
    .min(1, "SEO Description is required before publishing"),
});
