"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  Image as ImageIcon,
  Trash2,
  ChevronDown,
  ChevronUp,
  Settings,
  Save,
  CheckCircle,
  Eye,
  Loader2,
  ArrowLeft,
  X,
  Plus,
  AlertTriangle,
  Sparkles,
  Info,
  Calendar,
  Clock,
  Search,
  Check,
  FileText,
} from "lucide-react";
import BlogEditor from "./BlogEditor";
import { blogValidationSchema, publishValidationSchema } from "@/lib/blogValidation";
import { calculateReadingTimeAndWordCount } from "@/lib/blogUtils";

export default function BlogForm({ initialData = null, isEdit = false }) {
  const router = useRouter();
  const fileInputRef = useRef(null);
  
  // States
  const [contentHtml, setContentHtml] = useState(initialData?.content || "");
  const [coverImage, setCoverImage] = useState(initialData?.coverImage || "");
  const [coverImagePublicId, setCoverImagePublicId] = useState(initialData?.coverImagePublicId || "");
  const [tags, setTags] = useState(initialData?.tags || []);
  const [tagInput, setTagInput] = useState("");
  const [keywords, setKeywords] = useState(initialData?.keywords || []);
  const [keywordInput, setKeywordInput] = useState("");

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [coverDimensions, setCoverDimensions] = useState(null);
  const [seoOpen, setSeoOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [autoSlug, setAutoSlug] = useState(!initialData?.slug);
  
  const [wordCount, setWordCount] = useState(0);
  const [readingTime, setReadingTime] = useState(0);
  const [seoScore, setSeoScore] = useState(0);

  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDirtyState, setIsDirtyState] = useState(false);
  const [toast, setToast] = useState(null);

  // Zod Form Handling
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(blogValidationSchema),
    defaultValues: {
      title: initialData?.title || "",
      slug: initialData?.slug || "",
      excerpt: initialData?.excerpt || "",
      category: initialData?.category || "",
      status: initialData?.status || "Draft",
      featured: initialData?.featured || false,
      seoTitle: initialData?.seoTitle || "",
      seoDescription: initialData?.seoDescription || "",
      canonicalUrl: initialData?.canonicalUrl || "",
    },
  });

  const watchTitle = watch("title");
  const watchSlug = watch("slug");
  const watchCategory = watch("category");
  const watchFeatured = watch("featured");
  const watchStatus = watch("status");
  const watchSeoTitle = watch("seoTitle");
  const watchSeoDescription = watch("seoDescription");
  const watchCanonicalUrl = watch("canonicalUrl");

  // Track live word count & reading time
  useEffect(() => {
    const { wordCount: wc, readingTime: rt } = calculateReadingTimeAndWordCount(contentHtml);
    setWordCount(wc);
    setReadingTime(rt);
  }, [contentHtml]);

  // Load cover image dimensions on image changes
  useEffect(() => {
    if (coverImage) {
      const img = new Image();
      img.onload = () => {
        setCoverDimensions({ width: img.width, height: img.height });
      };
      img.src = coverImage;
    } else {
      setCoverDimensions(null);
    }
  }, [coverImage]);

  // Calculate live SEO health score (0 - 100)
  useEffect(() => {
    let score = 0;

    // 1. Title Length Check (Optimal: 40 - 60 chars)
    const titleLen = watchTitle?.length || 0;
    if (titleLen >= 40 && titleLen <= 60) {
      score += 25;
    } else if (titleLen > 0) {
      score += 15;
    }

    // 2. Excerpt Length Check (Optimal: 80 - 160 chars)
    const excerptLen = watch("excerpt")?.length || 0;
    if (excerptLen >= 80 && excerptLen <= 160) {
      score += 20;
    } else if (excerptLen > 0) {
      score += 10;
    }

    // 3. Content Length Check (Optimal: >= 300 words)
    if (wordCount >= 300) {
      score += 20;
    } else if (wordCount > 50) {
      score += 10;
    }

    // 4. Cover Image Presence
    if (coverImage) {
      score += 15;
    }

    // 5. Category Set
    if (watchCategory) {
      score += 10;
    }

    // 6. Keywords Presence (Optimal: at least 2 keywords)
    if (keywords.length >= 2) {
      score += 10;
    } else if (keywords.length > 0) {
      score += 5;
    }

    setSeoScore(score);
  }, [watchTitle, watch("excerpt"), wordCount, coverImage, watchCategory, keywords]);

  // Handle auto slug generation
  useEffect(() => {
    if (autoSlug && watchTitle) {
      const generated = watchTitle
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^\w\-]+/g, "")
        .replace(/\-\-+/g, "-")
        .replace(/^-+/, "")
        .replace(/-+$/, "");
      
      setValue("slug", generated);
    }
  }, [watchTitle, autoSlug, setValue]);

  // Toast Helper
  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  // Warn on unsaved changes before leaving
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirtyState) {
        e.preventDefault();
        e.returnValue = "You have unsaved changes. Leave anyway?";
        return e.returnValue;
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirtyState]);

  // Local Storage Draft Auto-Save & Recovery
  useEffect(() => {
    const backupKey = isEdit ? `topperzy_blog_backup_${initialData._id}` : "topperzy_blog_backup_new";
    const backup = localStorage.getItem(backupKey);
    
    if (backup) {
      try {
        const parsed = JSON.parse(backup);
        const initialDateStr = initialData?.updatedAt || new Date(0).toISOString();
        if (new Date(parsed.timestamp) > new Date(initialDateStr)) {
          const recover = window.confirm("We found an unsaved local draft that is newer than your saved content. Recovery?");
          if (recover) {
            setValue("title", parsed.title);
            setValue("slug", parsed.slug);
            setValue("excerpt", parsed.excerpt);
            setValue("category", parsed.category);
            setValue("seoTitle", parsed.seoTitle);
            setValue("seoDescription", parsed.seoDescription);
            setValue("canonicalUrl", parsed.canonicalUrl);
            setValue("featured", parsed.featured);
            setContentHtml(parsed.content);
            setCoverImage(parsed.coverImage);
            setCoverImagePublicId(parsed.coverImagePublicId);
            setTags(parsed.tags);
            setKeywords(parsed.keywords);
            showToast("success", "Draft content recovered successfully.");
          } else {
            localStorage.removeItem(backupKey);
          }
        }
      } catch (err) {
        console.error("Backup parsing error", err);
      }
    }

    const autoSaveInterval = setInterval(() => {
      if (isDirtyState) {
        const draftObj = {
          title: watch("title"),
          slug: watch("slug"),
          excerpt: watch("excerpt"),
          category: watch("category"),
          seoTitle: watch("seoTitle"),
          seoDescription: watch("seoDescription"),
          canonicalUrl: watch("canonicalUrl"),
          featured: watch("featured"),
          content: contentHtml,
          coverImage,
          coverImagePublicId,
          tags,
          keywords,
          timestamp: new Date().toISOString(),
        };
        localStorage.setItem(backupKey, JSON.stringify(draftObj));
      }
    }, 5000);

    return () => clearInterval(autoSaveInterval);
  }, [isDirtyState, contentHtml, coverImage, coverImagePublicId, tags, keywords, isEdit]);

  const clearLocalBackup = () => {
    const backupKey = isEdit ? `topperzy_blog_backup_${initialData._id}` : "topperzy_blog_backup_new";
    localStorage.removeItem(backupKey);
    setIsDirtyState(false);
  };

  // Upload Cover Image (with mock progress ticker)
  const handleCoverUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5MB limit.");
      return;
    }
    
    setUploadingCover(true);
    setUploadProgress(10);
    
    // Simulate upload progress interval
    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => (prev < 90 ? prev + 15 : prev));
    }, 200);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload/cover", {
        method: "POST",
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to upload cover image.");
      }

      const data = await res.json();
      setCoverImage(data.secure_url);
      setCoverImagePublicId(data.public_id);
      setIsDirtyState(true);
      showToast("success", "Cover image uploaded successfully!");
    } catch (err) {
      console.error(err);
      showToast("error", err.message || "Failed to upload cover image.");
    } finally {
      setUploadingCover(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveCover = () => {
    setCoverImage("");
    setCoverImagePublicId("");
    setIsDirtyState(true);
  };

  // Tag list helpers
  const handleAddTag = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const trimmed = tagInput.trim().toLowerCase().replace(/,/g, "");
      if (trimmed && !tags.includes(trimmed)) {
        setTags([...tags, trimmed]);
        setIsDirtyState(true);
      }
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((t) => t !== tagToRemove));
    setIsDirtyState(true);
  };

  // Keyword list helpers
  const handleAddKeyword = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const trimmed = keywordInput.trim().toLowerCase().replace(/,/g, "");
      if (trimmed && !keywords.includes(trimmed)) {
        setKeywords([...keywords, trimmed]);
        setIsDirtyState(true);
      }
      setKeywordInput("");
    }
  };

  const handleRemoveKeyword = (keywordToRemove) => {
    setKeywords(keywords.filter((k) => k !== keywordToRemove));
    setIsDirtyState(true);
  };

  // Submission handler
  const saveBlog = async (statusVal) => {
    const payload = {
      title: watch("title"),
      slug: watch("slug"),
      excerpt: watch("excerpt"),
      category: watch("category"),
      status: statusVal,
      featured: watch("featured"),
      seoTitle: watch("seoTitle"),
      seoDescription: watch("seoDescription"),
      canonicalUrl: watch("canonicalUrl"),
      content: contentHtml,
      coverImage,
      coverImagePublicId,
      tags,
      keywords,
    };

    if (statusVal === "Published") {
      setIsPublishing(true);
      const validation = publishValidationSchema.safeParse(payload);
      if (!validation.success) {
        setIsPublishing(false);
        const errs = validation.error.flatten().fieldErrors;
        
        let message = "Publish validation failed! Missing:";
        if (errs.title) message += " Title,";
        if (errs.slug) message += " Slug,";
        if (errs.excerpt) message += " Excerpt,";
        if (errs.content) message += " Content,";
        if (errs.coverImage) message += " Cover Image,";
        if (errs.category) message += " Category,";
        if (errs.seoDescription) message += " SEO Description,";
        
        showToast("error", message.replace(/,$/, ""));
        return;
      }
    } else {
      setIsSavingDraft(true);
    }

    try {
      // Slug uniqueness checks
      const slugCheckUrl = `/api/blogs/slug/${payload.slug}`;
      const slugRes = await fetch(slugCheckUrl);
      if (slugRes.ok) {
        const existingBlog = await slugRes.json();
        if (!isEdit || (isEdit && existingBlog._id !== initialData._id)) {
          let checkCounter = 2;
          let isUnique = false;
          let altSlug = `${payload.slug}-2`;
          while (!isUnique) {
            const res = await fetch(`/api/blogs/slug/${altSlug}`);
            if (res.status === 404) {
              isUnique = true;
            } else {
              checkCounter++;
              altSlug = `${payload.slug}-${checkCounter}`;
            }
          }
          payload.slug = altSlug;
          setValue("slug", altSlug);
          showToast("warning", `Slug modified to unique url: "${altSlug}"`);
        }
      }

      const method = isEdit ? "PUT" : "POST";
      const url = isEdit ? `/api/blogs/${initialData._id}` : "/api/blogs";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        clearLocalBackup();
        showToast("success", statusVal === "Published" ? "Blog published!" : "Draft auto-saved.");
        setTimeout(() => router.push("/admin/blogs"), 1000);
      } else {
        const err = await res.json();
        showToast("error", err.error || "Failed to save blog.");
      }
    } catch (err) {
      console.error(err);
      showToast("error", "Error saving blog: " + err.message);
    } finally {
      setIsPublishing(false);
      setIsSavingDraft(false);
    }
  };

  // Delete Action
  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/blogs/${initialData._id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        clearLocalBackup();
        showToast("success", "Blog soft-deleted successfully.");
        setTimeout(() => router.push("/admin/blogs"), 1000);
      } else {
        showToast("error", "Failed to delete blog.");
      }
    } catch (err) {
      showToast("error", "Error deleting blog.");
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  // Color mappings for SEO Health Score
  const getSeoColor = (score) => {
    if (score >= 80) return "text-emerald-500";
    if (score >= 50) return "text-amber-500";
    return "text-rose-500";
  };

  const getSeoBg = (score) => {
    if (score >= 80) return "bg-emerald-500/10";
    if (score >= 50) return "bg-amber-500/10";
    return "bg-rose-500/10";
  };

  return (
    <div className="container-fluid space-y-6">
      {/* Toast Alert popups */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 right-4 z-[9999] flex items-center gap-2 p-4 rounded-xl shadow-lg border text-white ${
              toast.type === "success" ? "bg-emerald-600 border-emerald-500" :
              toast.type === "warning" ? "bg-amber-600 border-amber-500 text-slate-900" :
              "bg-rose-600 border-rose-500"
            }`}
          >
            <AlertTriangle size={18} />
            <span className="text-sm font-semibold">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Title Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (isDirtyState) {
                const leave = window.confirm("You have unsaved changes. Leave page?");
                if (!leave) return;
              }
              router.push("/admin/blogs");
            }}
            className="p-2.5 border border-[var(--border-color)] rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-all bg-[var(--bg-secondary)]"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-3xl font-extrabold text-[var(--text-primary)] font-sans tracking-tight">
              {isEdit ? "Edit Blog" : "Compose Blog"}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Draft or publish detailed tutorials, study manuals, and leadership analyses.
            </p>
          </div>
        </div>

        {/* Action button triggers */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="btn btn-secondary flex items-center gap-2 py-2.5 text-xs font-semibold justify-center w-full sm:w-auto rounded-xl"
          >
            <Eye size={15} />
            <span>Preview</span>
          </button>
          
          <button
            type="button"
            onClick={() => saveBlog("Draft")}
            disabled={isSavingDraft || isPublishing}
            className="btn btn-secondary flex items-center gap-2 py-2.5 text-xs font-semibold justify-center w-full sm:w-auto rounded-xl"
          >
            {isSavingDraft ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            onClick={() => saveBlog("Published")}
            disabled={isSavingDraft || isPublishing}
            className="btn btn-primary flex items-center gap-2 py-2.5 text-xs font-bold justify-center w-full sm:w-auto rounded-xl shadow-md hover:shadow-lg"
          >
            {isPublishing ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle size={15} />}
            <span>Publish Post</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Column Area (3 Cols) */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Main Info Card */}
          <div className="card p-6 bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-sm rounded-2xl space-y-5">
            
            {/* Title Block */}
            <div className="relative">
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">Blog Title</label>
              <input
                type="text"
                {...register("title", {
                  onChange: () => setIsDirtyState(true)
                })}
                placeholder="Compose a compelling title..."
                className={`form-control w-full px-4 py-3 bg-[var(--bg-primary)] border ${
                  errors.title ? "border-rose-500 focus:border-rose-500" : "border-[var(--border-color)] focus:border-[var(--primary)]"
                } text-[var(--text-primary)] text-lg font-bold rounded-xl placeholder-[var(--text-muted)] outline-none transition-all`}
              />
              {errors.title && <p className="text-[11px] text-rose-500 font-semibold mt-1">{errors.title.message}</p>}
            </div>

            {/* Slug Block */}
            <div>
              <div className="flex items-center justify-between mb-2 select-none">
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Slug (Custom URL)</label>
                <button
                  type="button"
                  onClick={() => setAutoSlug(!autoSlug)}
                  className="text-xs text-[var(--primary)] hover:underline flex items-center gap-1 font-semibold"
                >
                  <Sparkles size={12} />
                  {autoSlug ? "Lock Slug" : "Auto Slug"}
                </button>
              </div>
              <div className="flex rounded-xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-primary)]">
                <span className="bg-[var(--bg-hover)] text-[var(--text-secondary)] text-sm px-4 flex items-center border-r border-[var(--border-color)] font-semibold select-none">
                  blogs/
                </span>
                <input
                  type="text"
                  {...register("slug", {
                    onChange: () => {
                      setAutoSlug(false);
                      setIsDirtyState(true);
                    }
                  })}
                  className="bg-transparent border-0 rounded-none w-full px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none"
                  placeholder="custom-article-url"
                />
              </div>
              {errors.slug && <p className="text-[11px] text-rose-500 font-semibold mt-1">{errors.slug.message}</p>}
            </div>

            {/* Excerpt Summary Block */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">Short Summary (Excerpt)</label>
              <textarea
                {...register("excerpt", {
                  onChange: () => setIsDirtyState(true)
                })}
                placeholder="Provide a brief summary of the article. This is used in grid lists and google previews..."
                rows={3}
                className="form-control w-full px-4 py-3 bg-[var(--bg-primary)] border border-[var(--border-color)] focus:border-[var(--primary)] text-[var(--text-primary)] rounded-xl placeholder-[var(--text-muted)] text-sm outline-none resize-none leading-relaxed transition-all"
              />
            </div>

            {/* Rich Editor Block */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">Blog Content</label>
              <BlogEditor
                value={contentHtml}
                onChange={(html) => {
                  setContentHtml(html);
                  setIsDirtyState(true);
                }}
              />
            </div>

          </div>

          {/* SEO Metadata Card */}
          <div className="card overflow-hidden bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-sm rounded-2xl p-0">
            <button
              type="button"
              onClick={() => setSeoOpen(!seoOpen)}
              className="flex items-center justify-between w-full p-5 bg-[var(--bg-hover)]/40 border-b border-[var(--border-color)] hover:bg-[var(--bg-hover)] transition-all font-bold text-[var(--text-primary)]"
            >
              <div className="flex items-center gap-2">
                <Settings size={18} className="text-[var(--text-secondary)]" />
                <span>Search Engine Optimization (SEO) & Previews</span>
              </div>
              {seoOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            <AnimatePresence>
              {seoOpen && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: "auto" }}
                  exit={{ height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-6 space-y-6">
                    
                    {/* Live Google Search Preview card */}
                    <div className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl p-5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-semibold border-b border-[var(--border-color)] pb-2 select-none">
                        <Search size={12} />
                        <span>Google Search Snippet Card Mockup</span>
                      </div>
                      
                      {/* Search Link Title */}
                      <h4 className="text-lg font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer truncate leading-tight">
                        {watchSeoTitle || watchTitle || "Draft Blog Post Title - Topperzy"}
                      </h4>
                      
                      {/* Search breadcrumb URL */}
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-500 font-semibold truncate leading-none">
                        https://topperzy.com/blogs/{watchSlug || "slug-url"}
                      </div>
                      
                      {/* Search Snippet Excerpt */}
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                        {watchSeoDescription || watch("excerpt") || "Provide an SEO Description or Excerpt summary to display Google search snippet information."}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* SEO Title */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">Meta Title Override</label>
                        <input
                          type="text"
                          {...register("seoTitle", {
                            onChange: () => setIsDirtyState(true)
                          })}
                          placeholder="Title tag default: Blog Title"
                          className="form-control w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] focus:border-[var(--primary)] text-[var(--text-primary)] rounded-xl placeholder-[var(--text-muted)] text-sm outline-none transition-all"
                        />
                      </div>

                      {/* Canonical URL */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">Canonical Link</label>
                        <input
                          type="url"
                          {...register("canonicalUrl", {
                            onChange: () => setIsDirtyState(true)
                          })}
                          placeholder="https://topperzy.com/blogs/canonical-link"
                          className="form-control w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] focus:border-[var(--primary)] text-[var(--text-primary)] rounded-xl placeholder-[var(--text-muted)] text-sm outline-none transition-all"
                        />
                      </div>
                    </div>

                    {/* SEO Description */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">Meta Description Snippet</label>
                      <textarea
                        {...register("seoDescription", {
                          onChange: () => setIsDirtyState(true)
                        })}
                        placeholder="Write a custom Google search card snippet meta description..."
                        rows={3}
                        className="form-control w-full px-4 py-3 bg-[var(--bg-primary)] border border-[var(--border-color)] focus:border-[var(--primary)] text-[var(--text-primary)] rounded-xl placeholder-[var(--text-muted)] text-sm outline-none resize-none transition-all"
                      />
                    </div>

                    {/* Keywords tags */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">SEO Keywords</label>
                      <div className="flex flex-wrap items-center gap-1.5 p-2 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl focus-within:border-[var(--primary)] min-h-11 transition-all">
                        {keywords.map((kw, i) => (
                          <span key={i} className="flex items-center gap-1 text-[11px] bg-[var(--primary-glow)] border border-[var(--primary)]/30 text-[var(--primary)] px-2.5 py-1 rounded-lg font-semibold">
                            {kw}
                            <button type="button" onClick={() => handleRemoveKeyword(kw)} className="text-[var(--primary)] hover:text-rose-500 transition-colors">
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                        <input
                          type="text"
                          placeholder="Add keyword + Enter..."
                          value={keywordInput}
                          onChange={(e) => setKeywordInput(e.target.value)}
                          onKeyDown={handleAddKeyword}
                          className="bg-transparent border-0 outline-none flex-grow text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] min-w-[150px] px-1"
                        />
                      </div>
                    </div>

                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>

        {/* Right Column Sidebar Area (1 Col) */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Status settings Card */}
          <div className="card p-6 bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-sm rounded-2xl space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] pb-2 select-none">Publish Settings</h3>
            
            {/* Status Select */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">Publish Status</label>
              <select
                {...register("status", {
                  onChange: () => setIsDirtyState(true)
                })}
                className="form-control w-full bg-[var(--bg-primary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-xl p-2.5 text-sm outline-none focus:border-[var(--primary)] cursor-pointer transition-all"
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="Archived">Archived</option>
              </select>
            </div>

            {/* Featured toggle */}
            <div className="flex items-center justify-between py-2 border-y border-[var(--border-color)] select-none">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Featured Post</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  {...register("featured", {
                    onChange: () => setIsDirtyState(true)
                  })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--primary)]"></div>
              </label>
            </div>

            {/* Category selection */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">Category</label>
              <select
                {...register("category", {
                  onChange: () => setIsDirtyState(true)
                })}
                className="form-control w-full bg-[var(--bg-primary)] border-[var(--border-color)] text-[var(--text-primary)] rounded-xl p-2.5 text-sm outline-none focus:border-[var(--primary)] cursor-pointer transition-all"
              >
                <option value="">Select Category...</option>
                <option value="Tutorials">Tutorials</option>
                <option value="Study Guides">Study Guides</option>
                <option value="Notifications">Notifications</option>
                <option value="Tips & Tricks">Tips & Tricks</option>
                <option value="Rankings">Rankings</option>
              </select>
              {errors.category && <p className="text-[11px] text-rose-500 font-semibold mt-1">{errors.category.message}</p>}
            </div>

            {/* Keyword tags */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">Pills & Tags</label>
              <div className="flex flex-wrap items-center gap-1.5 p-2 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl min-h-11 transition-all">
                {tags.map((t, i) => (
                  <span key={i} className="flex items-center gap-1 text-[11px] bg-[var(--bg-hover)] border border-[var(--border-color)] text-[var(--text-secondary)] px-2.5 py-1 rounded-lg font-semibold">
                    #{t}
                    <button type="button" onClick={() => handleRemoveTag(t)} className="text-[var(--text-muted)] hover:text-rose-500 transition-colors">
                      <X size={11} />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder="tag + enter..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  className="bg-transparent border-0 outline-none flex-grow text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] min-w-[80px] px-1"
                />
              </div>
            </div>

          </div>

          {/* Dynamic SEO health grade card */}
          <div className="card p-6 bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-sm rounded-2xl text-center space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] pb-2 select-none">SEO Health Grade</h3>
            
            <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                {/* Background Ring */}
                <path
                  className="text-[var(--border-color)]"
                  strokeWidth="2.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                {/* Animated Grade Circle */}
                <motion.path
                  initial={{ strokeDasharray: "0, 100" }}
                  animate={{ strokeDasharray: `${seoScore}, 100` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className={getSeoColor(seoScore)}
                  strokeWidth="2.5"
                  strokeDasharray={`${seoScore}, 100`}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className={`text-2xl font-black ${getSeoColor(seoScore)} font-sans`}>{seoScore}</span>
                <span className="text-[9px] uppercase tracking-wider font-bold text-[var(--text-muted)]">Score</span>
              </div>
            </div>

            <div className={`p-3 rounded-xl ${getSeoBg(seoScore)} border border-[var(--border-color)] text-xs text-left leading-relaxed text-[var(--text-secondary)] font-semibold select-none`}>
              <h4 className="font-bold text-[var(--text-primary)] mb-1 flex items-center gap-1">
                <Info size={12} /> Optimization Status
              </h4>
              {seoScore >= 80 ? "Perfect! Your meta-tags, image dimensions, and word ratios are ready to deploy." :
               seoScore >= 50 ? "Moderate. Try extending your title lengths and tagging additional keywords." :
               "Alert. Add a featured cover image, excerpt text, and category filters."}
            </div>

            {/* Reading Speed & Words stats */}
            <div className="space-y-3 pt-3 border-t border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)] flex items-center gap-1"><FileText size={12} /> Word Count:</span>
                <span className="text-[var(--text-primary)]">{wordCount} words</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)] flex items-center gap-1"><Clock size={12} /> Reading Time:</span>
                <span className="text-[var(--text-primary)]">{readingTime} min read</span>
              </div>
              {isEdit && (
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)] flex items-center gap-1"><Eye size={12} /> Total Views:</span>
                  <span className="text-[var(--text-primary)]">{initialData?.views || 0} views</span>
                </div>
              )}
            </div>
          </div>

          {/* Notion-style Cover image card */}
          <div className="card p-6 bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-sm rounded-2xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] pb-2 select-none">Cover Image</h3>
            
            {coverImage ? (
              <div className="relative rounded-xl overflow-hidden group border border-[var(--border-color)] bg-[var(--bg-primary)]">
                <img
                  src={coverImage}
                  alt="Cover Preview"
                  className="w-full h-32 object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
                
                {/* Dimensions overlay badge */}
                {coverDimensions && (
                  <div className="absolute bottom-2 left-2 bg-slate-900/70 border border-slate-700 backdrop-blur-sm text-[10px] text-white px-2 py-0.5 rounded-md font-semibold select-none">
                    {coverDimensions.width} × {coverDimensions.height} px
                  </div>
                )}

                <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 rounded-lg text-white transition-all"
                    title="Replace Image"
                  >
                    <ImageIcon size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    className="p-2 bg-rose-500/80 hover:bg-rose-500 border border-rose-400 rounded-lg text-white transition-all"
                    title="Delete Image"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[var(--border-color)] hover:border-[var(--primary)] rounded-xl h-32 flex flex-col items-center justify-center gap-2 cursor-pointer bg-[var(--bg-primary)] hover:bg-[var(--bg-hover)] transition-all select-none group"
              >
                {uploadingCover ? (
                  <div className="flex flex-col items-center gap-2 w-full px-4">
                    <Loader2 size={24} className="animate-spin text-[var(--primary)]" />
                    <div className="w-full bg-[var(--border-color)] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[var(--primary)] h-full" style={{ width: `${uploadProgress}%` }}></div>
                    </div>
                    <span className="text-[10px] font-bold text-[var(--text-secondary)]">{uploadProgress}% Uploading...</span>
                  </div>
                ) : (
                  <>
                    <ImageIcon size={24} className="text-[var(--text-muted)] group-hover:text-[var(--primary)] transition-colors" />
                    <span className="text-xs font-semibold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">Upload Cover Image</span>
                    <span className="text-[9px] text-[var(--text-muted)]">JPG, PNG, WEBP, GIF up to 5MB</span>
                  </>
                )}
              </div>
            )}

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleCoverUpload}
              accept="image/*"
              className="hidden"
            />
          </div>

          {/* Delete Danger zone for edits */}
          {isEdit && (
            <div className="card p-6 bg-rose-500/5 border border-rose-500/20 shadow-sm rounded-2xl space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-500 select-none">Danger Zone</h3>
              <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed font-semibold">
                Once soft-deleted, the blog is marked as Archived and its cover and content images are cleaned up from Cloudinary storage.
              </p>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="w-full py-2 border border-rose-500 text-rose-500 hover:bg-rose-500 hover:text-white rounded-xl text-xs font-bold transition-all"
              >
                Delete Blog Post
              </button>
            </div>
          )}

        </div>

      </div>

      {/* Delete Confirmation Modal Dialog */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 rounded-2xl w-full max-w-sm shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/30 rounded-full flex items-center justify-center mx-auto text-rose-500">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[var(--text-primary)]">Are you absolutely sure?</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed font-semibold">
                This action soft-deletes this article. It will remain in backups as Archived, but all uploaded Cloudinary media files are permanently destroyed.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="w-1/2 py-2.5 border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] rounded-xl text-xs font-bold transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="w-1/2 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md"
              >
                {isDeleting && <Loader2 size={12} className="animate-spin" />}
                <span>Delete Post</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Layout Modal Dialog */}
      {previewOpen && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/60 backdrop-blur-sm overflow-y-auto p-4 md:p-8">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] max-w-4xl mx-auto rounded-3xl overflow-hidden shadow-2xl relative">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-[var(--border-color)] bg-[var(--bg-hover)]/30 sticky top-0 backdrop-blur-md z-10">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Live Preview Simulator</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-2 border border-[var(--border-color)] hover:border-rose-500 text-[var(--text-secondary)] hover:text-rose-500 bg-[var(--bg-primary)] rounded-xl transition-all"
              >
                <X size={15} />
              </button>
            </div>

            {/* Reading simulation */}
            <div className="p-6 md:p-12 space-y-6 max-h-[80vh] overflow-y-auto">
              
              {/* Meta details */}
              <div className="space-y-3 text-center max-w-2xl mx-auto">
                {watch("category") && (
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-[var(--primary)] bg-[var(--primary-glow)] px-3 py-1 rounded-full">
                    {watch("category")}
                  </span>
                )}
                <h1 className="text-3xl md:text-5xl font-black text-[var(--text-primary)] font-sans leading-tight">
                  {watch("title") || "Untitled Article Preview"}
                </h1>
                
                {watch("excerpt") && (
                  <p className="text-base text-[var(--text-secondary)] font-medium leading-relaxed italic">
                    {watch("excerpt")}
                  </p>
                )}

                {/* Subtitle details */}
                <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-[var(--text-muted)] pt-2 border-t border-[var(--border-color)]/50 select-none">
                  <div className="flex items-center gap-1.5">
                    <Calendar size={13} />
                    <span>{new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock size={13} />
                    <span>{readingTime} min read ({wordCount} words)</span>
                  </div>
                  {watchFeatured && (
                    <div className="flex items-center gap-1.5 text-[var(--primary)]">
                      <Sparkles size={13} />
                      <span>Featured Post</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Cover Preview */}
              {coverImage && (
                <div className="rounded-2xl overflow-hidden border border-[var(--border-color)] max-w-3xl mx-auto">
                  <img
                    src={coverImage}
                    alt="Article Cover"
                    className="w-full max-h-[400px] object-cover"
                  />
                </div>
              )}

              {/* Tag pills */}
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 justify-center max-w-2xl mx-auto py-2">
                  {tags.map((t, i) => (
                    <span key={i} className="text-[10px] font-extrabold text-[var(--text-secondary)] bg-[var(--bg-hover)] border border-[var(--border-color)] px-2.5 py-1 rounded-md">
                      #{t.toUpperCase()}
                    </span>
                  ))}
                </div>
              )}

              {/* Parsed TipTap Content rendering wrapper */}
              <div
                className="prose prose-slate max-w-3xl mx-auto text-[var(--text-primary)] leading-relaxed font-sans pt-4 border-t border-[var(--border-color)]/50 editor-rich-content"
                dangerouslySetInnerHTML={{ __html: contentHtml || "<p className='text-center text-[var(--text-muted)]'>No content written yet.</p>" }}
              />

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
