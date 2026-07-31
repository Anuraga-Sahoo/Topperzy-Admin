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
  const [sessionUploadedImages, setSessionUploadedImages] = useState([]);
  const [tags, setTags] = useState(initialData?.tags || []);
  const [tagInput, setTagInput] = useState("");
  const [keywords, setKeywords] = useState(initialData?.keywords || []);
  const [keywordInput, setKeywordInput] = useState("");

  // Helper: Extract Cloudinary public IDs of content images in TipTap editor HTML
  const extractContentImagePublicIds = (html) => {
    if (!html) return [];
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
  };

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

  // Category management states
  const [categories, setCategories] = useState([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);

  // Fetch active categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/blogs/categories");
        if (res.ok) {
          const data = await res.json();
          const fetchedCategories = data.categories || [];
          setCategories(fetchedCategories);
          if (initialData?.category) {
            setValue("category", initialData.category._id || initialData.category);
          }
        }
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };
    fetchCategories();
  }, [initialData, setValue]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setIsCreatingCategory(true);
    try {
      const res = await fetch("/api/blogs/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (res.ok) {
        const data = await res.json();
        setCategories((prev) => [...prev, data.category].sort((a, b) => a.name.localeCompare(b.name)));
        setValue("category", data.category._id);
        setIsDirtyState(true);
        setNewCategoryName("");
        showToast("success", `Category "${data.category.name}" added successfully!`);
      } else {
        const err = await res.json();
        showToast("error", err.error || "Failed to add category.");
      }
    } catch (err) {
      console.error(err);
      showToast("error", "Error creating category.");
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleDeleteCategory = async (id, catName) => {
    const confirmDelete = window.confirm(`Are you sure you want to delete category "${catName}"?`);
    if (!confirmDelete) return;
    setDeletingCategoryId(id);
    try {
      const res = await fetch(`/api/blogs/categories/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCategories((prev) => prev.filter((c) => c._id !== id));
        if (watch("category") === id) {
          setValue("category", "");
        }
        setIsDirtyState(true);
        showToast("success", `Category "${catName}" deleted.`);
      } else {
        const err = await res.json();
        showToast("error", err.error || "Failed to delete category.");
      }
    } catch (err) {
      console.error(err);
      showToast("error", "Error deleting category.");
    } finally {
      setDeletingCategoryId(null);
    }
  };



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
    
    const oldTempPublicId = coverImagePublicId;
    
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

      // Clean up previous unsaved cover image from Cloudinary
      if (oldTempPublicId && oldTempPublicId !== initialData?.coverImagePublicId) {
        try {
          await fetch(`/api/upload?publicId=${encodeURIComponent(oldTempPublicId)}`, {
            method: "DELETE",
          });
        } catch (err) {
          console.error("Failed to clean up replaced cover image:", err);
        }
      }

      setCoverImage(data.secure_url);
      setCoverImagePublicId(data.public_id);
      setSessionUploadedImages((prev) => [...prev, data.public_id]);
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

  const handleRemoveCover = async () => {
    if (coverImagePublicId && coverImagePublicId !== initialData?.coverImagePublicId) {
      try {
        await fetch(`/api/upload?publicId=${encodeURIComponent(coverImagePublicId)}`, {
          method: "DELETE",
        });
      } catch (err) {
        console.error("Failed to delete temp cover image:", err);
      }
    }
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
    // 1. Clean up any unused images uploaded during this session
    const activeContentIds = extractContentImagePublicIds(contentHtml);
    const unusedImages = sessionUploadedImages.filter(
      (publicId) => publicId !== coverImagePublicId && !activeContentIds.includes(publicId)
    );

    if (unusedImages.length > 0) {
      try {
        await Promise.all(
          unusedImages.map((publicId) =>
            fetch(`/api/upload?publicId=${encodeURIComponent(publicId)}`, {
              method: "DELETE",
            })
          )
        );
      } catch (err) {
        console.error("Error cleaning up unused session images:", err);
      }
    }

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
    <div className="cms-form-page w-full min-h-screen bg-[var(--bg-primary)] py-6 px-4 sm:px-6 lg:px-8 font-sans">
      {/* Toast Alert popups */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`cms-toast ${toast.type || "error"} fixed top-6 right-6 z-50 flex items-center gap-2 p-4 rounded-xl shadow-xl text-white font-semibold text-sm ${
              toast.type === "success" ? "bg-emerald-600 border border-emerald-500" : toast.type === "warning" ? "bg-amber-500 border border-amber-400" : "bg-red-600 border border-red-500"
            }`}
          >
            <AlertTriangle size={18} />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Title Header bar */}
      <div className="cms-form-header-bar sticky top-0 z-40 bg-[var(--bg-primary)]/80 backdrop-blur-md border-b border-[var(--border-color)] py-4 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-all duration-300">
        <div className="cms-form-header-title-wrap flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              if (isDirtyState) {
                const leave = window.confirm("You have unsaved changes. Leave page?");
                if (!leave) return;
              }
              router.push("/admin/blogs");
            }}
            className="cms-form-back-btn w-9 h-9 flex items-center justify-center text-[var(--text-secondary)] border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-[var(--bg-hover)] rounded-xl transition-all duration-200 shadow-sm cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="cms-form-header-title text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {isEdit ? "Edit Blog" : "Compose Blog"}
            </h1>
            <p className="cms-form-header-subtitle text-xs text-[var(--text-secondary)] mt-0.5">
              Draft or publish detailed tutorials, study manuals, and leadership analyses.
            </p>
          </div>
        </div>

        {/* Action button triggers */}
        <div className="cms-form-actions flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="px-4 py-2.5 text-xs font-bold rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] active:scale-95 transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <Eye size={14} />
            <span>Preview</span>
          </button>
          
          <button
            type="button"
            onClick={() => saveBlog("Draft")}
            disabled={isSavingDraft || isPublishing}
            className="px-4 py-2.5 text-xs font-bold rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            {isSavingDraft ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            onClick={() => saveBlog("Published")}
            disabled={isSavingDraft || isPublishing}
            className="px-5 py-2.5 text-xs font-bold rounded-xl bg-blue-600 text-white hover:bg-blue-700 active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all flex items-center justify-center gap-2 shadow-md shadow-blue-500/10 cursor-pointer"
          >
            {isPublishing ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
            <span>Publish Post</span>
          </button>
        </div>
      </div>

      <div className="cms-form-grid grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column Area (3 Cols) */}
        <div className="cms-form-main-col lg:col-span-8 flex flex-col gap-8">
          
          {/* Main Info Card */}
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-xs p-6 sm:p-8 flex flex-col gap-6 transition-all duration-300">
            
            {/* Title Block */}
            <div className="relative">
              <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 block">Blog Title</label>
              <input
                type="text"
                {...register("title", {
                  onChange: () => setIsDirtyState(true)
                })}
                placeholder="Compose a compelling title..."
                className={`w-full h-12 px-4 bg-[var(--bg-primary)] border text-[var(--text-primary)] rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-base font-bold transition-all duration-200 placeholder-[var(--text-muted)] ${
                  errors.title ? "border-red-500 focus:ring-red-500/20 focus:border-red-500" : "border-[var(--border-color)]"
                }`}
              />
              {errors.title && <p className="cms-field-error text-xs font-semibold text-red-500 mt-1.5 flex items-center gap-1"><AlertTriangle size={12} /> {errors.title.message}</p>}
            </div>

            {/* Slug Block */}
            <div>
              <div className="flex items-center justify-between mb-2 user-select-none">
                <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-0">Slug (Custom URL)</label>
                <button
                  type="button"
                  onClick={() => setAutoSlug(!autoSlug)}
                  className="cms-slug-lock-btn inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border border-blue-100/50 dark:border-blue-900/30 rounded-lg transition-all cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/40"
                >
                  <Sparkles size={12} />
                  {autoSlug ? "Lock Slug" : "Auto Slug"}
                </button>
              </div>
              <div className="cms-slug-input-group flex items-center h-12 border border-[var(--border-color)] rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-600 transition-all duration-200 bg-[var(--bg-primary)]">
                <span className="cms-slug-prefix px-3.5 bg-[var(--bg-hover)] text-[var(--text-secondary)] text-sm font-semibold border-r border-[var(--border-color)] h-full flex items-center select-none">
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
                  className="cms-slug-input w-full px-3.5 text-sm bg-transparent text-[var(--text-primary)] outline-none placeholder-[var(--text-muted)] border-none"
                  placeholder="custom-article-url"
                />
              </div>
              {errors.slug && <p className="cms-field-error text-xs font-semibold text-red-500 mt-1.5 flex items-center gap-1"><AlertTriangle size={12} /> {errors.slug.message}</p>}
            </div>

            {/* Excerpt Summary Block */}
            <div>
              <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 block">Short Summary (Excerpt)</label>
              <textarea
                {...register("excerpt", {
                  onChange: () => setIsDirtyState(true)
                })}
                placeholder="Provide a brief summary of the article. This is used in grid lists and google previews..."
                rows={3}
                className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm transition-all duration-200 placeholder-[var(--text-muted)] resize-none"
              />
            </div>

            {/* Rich Editor Block */}
            <div>
              <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-3 block">Blog Content</label>
              <BlogEditor
                value={contentHtml}
                onChange={(html) => {
                  setContentHtml(html);
                  setIsDirtyState(true);
                }}
                onImageUpload={(publicId) => {
                  setSessionUploadedImages((prev) => [...prev, publicId]);
                }}
              />
            </div>

          </div>

          {/* SEO Metadata Card */}
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-xs overflow-hidden flex flex-col">
            <button
              type="button"
              onClick={() => setSeoOpen(!seoOpen)}
              className="cms-seo-toggle-btn w-full flex items-center justify-between p-5 sm:p-6 text-left font-bold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors border-b border-[var(--border-color)] cursor-pointer select-none"
            >
              <div className="label-wrap flex items-center gap-2.5 text-sm sm:text-base font-extrabold">
                <Settings size={18} />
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
                  style={{ overflow: "hidden" }}
                >
                  <div className="cms-seo-panel p-6 flex flex-col gap-6">
                    
                    {/* Live Google Search Preview card */}
                    <div className="border border-[var(--border-color)] rounded-xl p-5 bg-[var(--bg-primary)]/50 flex flex-col gap-2">
                      <div className="cms-seo-snippet-header flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] pb-2 mb-1">
                        <Search size={12} />
                        <span>Google Search Snippet Card Mockup</span>
                      </div>
                      
                      {/* Search Link Title */}
                      <h4 className="cms-seo-snippet-title text-base sm:text-lg font-bold text-blue-600 dark:text-blue-400 leading-snug line-clamp-1">
                        {watchSeoTitle || watchTitle || "Draft Blog Post Title - Topperzy"}
                      </h4>
                      
                      {/* Search breadcrumb URL */}
                      <div className="cms-seo-snippet-url text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                        https://topperzy.com/blogs/{watchSlug || "slug-url"}
                      </div>
                      
                      {/* Search Snippet Excerpt */}
                      <p className="cms-seo-snippet-desc text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                        {watchSeoDescription || watch("excerpt") || "Provide an SEO Description or Excerpt summary to display Google search snippet information."}
                      </p>
                    </div>

                    <div className="cms-grid-cols-2-responsive grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* SEO Title */}
                      <div>
                        <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 block">Meta Title Override</label>
                        <input
                          type="text"
                          {...register("seoTitle", {
                            onChange: () => setIsDirtyState(true)
                          })}
                          placeholder="Title tag default: Blog Title"
                          className="w-full h-12 px-4 bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm transition-all duration-200 placeholder-[var(--text-muted)]"
                        />
                      </div>

                      {/* Canonical URL */}
                      <div>
                        <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 block">Canonical Link</label>
                        <input
                          type="url"
                          {...register("canonicalUrl", {
                            onChange: () => setIsDirtyState(true)
                          })}
                          placeholder="https://topperzy.com/blogs/canonical-link"
                          className="w-full h-12 px-4 bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm transition-all duration-200 placeholder-[var(--text-muted)]"
                        />
                      </div>
                    </div>

                    {/* SEO Description */}
                    <div>
                      <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 block">Meta Description Snippet</label>
                      <textarea
                        {...register("seoDescription", {
                          onChange: () => setIsDirtyState(true)
                        })}
                        placeholder="Write a custom Google search card snippet meta description..."
                        rows={3}
                        className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm transition-all duration-200 placeholder-[var(--text-muted)] resize-none"
                      />
                    </div>

                    {/* Keywords tags */}
                    <div>
                      <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 block">SEO Keywords</label>
                      <div className="cms-tag-pills-wrap flex flex-wrap items-center gap-2 p-2 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl min-h-[48px] focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-600 transition-all duration-200">
                        {keywords.map((kw, i) => (
                          <span key={i} className="cms-tag-pill seo-keyword inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-amber-50 dark:bg-amber-955/30 text-amber-600 dark:text-amber-400 border border-amber-100/50 dark:border-amber-900/30">
                            {kw}
                            <button type="button" onClick={() => handleRemoveKeyword(kw)} className="hover:text-red-500 p-0.5 rounded transition-colors flex items-center justify-center cursor-pointer">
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
                          className="flex-grow min-w-[120px] px-2 py-1 bg-transparent text-xs text-[var(--text-primary)] outline-none border-none placeholder-[var(--text-muted)]"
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
        <div className="cms-form-side-col lg:col-span-4 lg:sticky lg:top-[90px] h-fit flex flex-col gap-6">
          
          {/* Status settings Card */}
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-xs p-6 flex flex-col gap-5 transition-all duration-300">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] border-b border-[var(--border-color)] pb-3 select-none">Publish Settings</h3>
            
            {/* Status Select */}
            <div>
              <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 block">Publish Status</label>
              <select
                {...register("status", {
                  onChange: () => setIsDirtyState(true)
                })}
                className="w-full h-12 px-4 bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm transition-all duration-200 cursor-pointer bg-[var(--bg-primary)]"
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="Archived">Archived</option>
              </select>
            </div>

            {/* Featured toggle */}
            <div className="cms-switch-container flex items-center justify-between py-3 border-y border-[var(--border-color)]">
              <span className="cms-switch-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Featured Post</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  {...register("featured", {
                    onChange: () => setIsDirtyState(true)
                  })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Category selection */}
            <div>
              <div className="flex items-center justify-between mb-2 select-none">
                <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-0">Category</label>
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer bg-transparent border-none outline-none"
                >
                  <Plus size={12} />
                  <span>Manage</span>
                </button>
              </div>
              <select
                {...register("category", {
                  onChange: () => setIsDirtyState(true)
                })}
                className="w-full h-12 px-4 bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm transition-all duration-200 cursor-pointer bg-[var(--bg-primary)]"
              >
                <option value="">Select Category...</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category && <p className="cms-field-error text-xs font-semibold text-red-500 mt-1.5 flex items-center gap-1"><AlertTriangle size={12} /> {errors.category.message}</p>}
            </div>

            {/* Keyword tags */}
            <div>
              <label className="cms-field-label text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 block">Pills & Tags</label>
              <div className="cms-tag-pills-wrap flex flex-wrap items-center gap-2 p-2 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl min-h-[48px] focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-600 transition-all duration-200">
                {tags.map((t, i) => (
                  <span key={i} className="cms-tag-pill inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border border-blue-100/50 dark:border-blue-900/30">
                    #{t}
                    <button type="button" onClick={() => handleRemoveTag(t)} className="hover:text-red-500 p-0.5 rounded transition-colors flex items-center justify-center cursor-pointer">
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
                  className="flex-grow min-w-[80px] px-2 py-1 bg-transparent text-xs text-[var(--text-primary)] outline-none border-none placeholder-[var(--text-muted)]"
                />
              </div>
            </div>

          </div>

          {/* Dynamic SEO health grade card */}
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-xs p-6 text-center flex flex-col items-center gap-4 transition-all duration-300">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] border-b border-[var(--border-color)] pb-3 select-none w-full">SEO Health Grade</h3>
            
            <div className="cms-seo-score-circle-wrap relative w-32 h-32 flex items-center justify-center mt-2">
              <svg className="cms-seo-score-circle-svg w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                {/* Background Ring */}
                <path
                  className="cms-seo-score-circle-bg stroke-[2.5] fill-none"
                  stroke="var(--border-color)"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                {/* Animated Grade Circle */}
                <motion.path
                  initial={{ strokeDasharray: "0, 100" }}
                  animate={{ strokeDasharray: `${seoScore}, 100` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="cms-seo-score-circle-fill stroke-[2.5] fill-none transition-all duration-800 ease-out"
                  stroke={seoScore >= 80 ? "var(--success)" : seoScore >= 50 ? "var(--warning)" : "var(--danger)"}
                  strokeWidth="2.5"
                  strokeDasharray={`${seoScore}, 100`}
                  strokeLinecap="round"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="cms-seo-score-text-wrap absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className="cms-seo-score-num text-3xl font-black tracking-tight leading-none mb-1"
                  style={{
                    color: seoScore >= 80 ? "var(--success)" : seoScore >= 50 ? "var(--warning)" : "var(--danger)"
                  }}
                >{seoScore}</span>
                <span className="text-[9px] text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)]">Score</span>
              </div>
            </div>

            <div className={`cms-seo-feedback-box text-xs leading-relaxed p-4 rounded-xl text-left border w-full ${
              seoScore >= 80
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                : seoScore >= 50
                ? "bg-amber-500/10 border-amber-500/20 text-amber-500"
                : "bg-rose-500/10 border-rose-500/20 text-rose-500"
            }`}>
              <h4 className="font-bold flex items-center gap-1.5  text-sm text-[var(--text-primary)]">
                <Info size={12} /> Optimization Status
              </h4>
              {seoScore >= 80 ? "Perfect! Your meta-tags, image dimensions, and word ratios are ready to deploy." :
               seoScore >= 50 ? "Moderate. Try extending your title lengths and tagging additional keywords." :
               "Alert. Add a featured cover image, excerpt text, and category filters."}
            </div>

            {/* Reading Speed & Words stats */}
            <div className="cms-form-sidebar-stats w-full flex flex-col gap-2.5  p-2 border-t border-[var(--border-color)] ">
              <div className="cms-form-sidebar-stats-row flex items-center justify-between text-xs text-[var(--text-secondary)] font-medium">
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]"><FileText size={12} /> Word Count:</span>
                <span className="font-bold text-[var(--text-primary)]">{wordCount} words</span>
              </div>
              <div className="cms-form-sidebar-stats-row flex items-center justify-between text-xs text-[var(--text-secondary)] font-medium">
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]"><Clock size={12} /> Reading Time:</span>
                <span className="font-bold text-[var(--text-primary)]">{readingTime} min read</span>
              </div>
              {isEdit && (
                <div className="cms-form-sidebar-stats-row flex items-center justify-between text-xs text-[var(--text-secondary)] font-medium">
                  <span className="flex items-center gap-1.5 text-[var(--text-secondary)]"><Eye size={12} /> Total Views:</span>
                  <span className="font-bold text-[var(--text-primary)]">{initialData?.views || 0} views</span>
                </div>
              )}
            </div>
          </div>

          {/* Cover Image Card */}
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-xs p-6 flex flex-col gap-4 transition-all duration-300">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] border-b border-[var(--border-color)] pb-3 select-none w-full">Cover Image</h3>
            
            {coverImage ? (
              <div className="cms-cover-preview-card group relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-primary)]">
                <img
                  src={coverImage}
                  alt="Cover Preview"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-102"
                />
                
                {/* Dimensions overlay badge */}
                {coverDimensions && (
                  <div className="cms-cover-dims-badge absolute bottom-2 left-2 bg-slate-900/80 text-white text-[9px] font-bold px-2 py-0.5 rounded backdrop-blur-xs select-none border border-white/10">
                    {coverDimensions.width} × {coverDimensions.height} px
                  </div>
                )}

                <div className="cms-cover-hover-overlay absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-3 transition-opacity duration-200">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="cms-cover-overlay-btn replace w-10 h-10 flex items-center justify-center rounded-full bg-white text-slate-900 hover:bg-blue-50 hover:text-blue-600 transition-colors shadow-lg cursor-pointer"
                    title="Replace Image"
                  >
                    <ImageIcon size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    className="cms-cover-overlay-btn remove w-10 h-10 flex items-center justify-center rounded-full bg-white text-slate-900 hover:bg-red-50 hover:text-red-600 transition-colors shadow-lg cursor-pointer"
                    title="Delete Image"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cms-cover-placeholder-btn aspect-[16/10] w-full border-2 border-dashed border-[var(--border-color)] hover:border-blue-500 rounded-xl flex flex-col items-center justify-center gap-2 p-4 cursor-pointer text-center bg-[var(--bg-primary)] hover:bg-[var(--bg-hover)] transition-all duration-200"
              >
                {uploadingCover ? (
                  <div className="cms-cover-upload-progress flex flex-col items-center justify-center w-full gap-3">
                    <Loader2 size={24} className="animate-spin text-blue-600" />
                    <div className="cms-progress-track w-full max-w-[160px] h-1.5 bg-[var(--bg-hover)] rounded-full overflow-hidden">
                      <div className="cms-progress-bar h-full bg-blue-600 rounded-full transition-all duration-200" style={{ width: `${uploadProgress}%` }}></div>
                    </div>
                    <span className="cms-progress-text text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">{uploadProgress}% Uploading...</span>
                  </div>
                ) : (
                  <>
                    <ImageIcon size={24} className="text-[var(--text-muted)]" />
                    <span className="text-sm font-bold text-[var(--text-primary)]">Upload Cover Image</span>
                    <span className="text-xs text-[var(--text-muted)]">JPG, PNG, WEBP, GIF up to 5MB</span>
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
            <div className="cms-danger-zone border border-red-500/20 bg-red-500/5 rounded-2xl p-6 flex flex-col gap-3 mt-4 transition-all duration-300">
              <h3 className="text-sm font-bold uppercase tracking-wider text-red-500 select-none border-b border-red-500/10 pb-3 w-full text-left">Danger Zone</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed text-left">
                Once soft-deleted, the blog is marked as Archived and its cover and content images are cleaned up from Cloudinary storage.
              </p>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="w-full py-2.5 px-4 rounded-xl border border-red-500 text-xs font-bold text-red-500 bg-transparent hover:bg-red-500 hover:text-white transition-all duration-200 cursor-pointer text-center shadow-xs active:scale-95"
              >
                Delete Blog Post
              </button>
            </div>
          )}

        </div>

      </div>
      {/* Delete Confirmation Modal Dialog */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-xl p-6 w-full max-w-sm flex flex-col items-center text-center gap-4 transition-all duration-300">
            <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center shadow-inner relative">
              <div className="absolute inset-0 rounded-full bg-red-500/5 animate-ping animate-pulse"></div>
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)] mb-1">Are you absolutely sure?</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed px-2">
                This action soft-deletes this article. It will remain in backups as Archived, but all uploaded Cloudinary media files are permanently destroyed.
              </p>
            </div>
            <div className="flex items-center gap-2.5 w-full mt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-color)] text-[var(--text-secondary)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer active:scale-95 shadow-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 text-xs font-bold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-red-500/10 cursor-pointer active:scale-95"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 md:p-8">
          <div className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl overflow-hidden transition-all duration-300">
            
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between bg-[var(--bg-secondary)] border-b border-[var(--border-color)] p-4 select-none">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-xs font-bold text-[var(--text-secondary)]">Live Preview Simulator</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="text-[var(--text-secondary)] hover:text-red-500 hover:bg-[var(--bg-hover)] p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Reading simulation */}
            <div className="p-6 sm:p-10 flex flex-col gap-8">
              
              {/* Meta details */}
              <div className="flex flex-col gap-4 text-center max-w-3xl mx-auto">
                {watch("category") && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-955/30 border border-blue-100/50 dark:border-blue-900/30 w-fit mx-auto shadow-sm">
                    {categories.find(c => c._id === watch("category"))?.name || watch("category")}
                  </span>
                )}
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight">
                  {watch("title") || "Untitled Article Preview"}
                </h1>
                
                {watch("excerpt") && (
                  <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto italic">
                    {watch("excerpt")}
                  </p>
                )}

                {/* Subtitle details */}
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-[var(--text-secondary)] border-t border-[var(--border-color)] pt-4 mt-2">
                  <div className="flex items-center gap-1.5">
                    <Calendar size={13} />
                    <span>{new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock size={13} />
                    <span>{readingTime} min read ({wordCount} words)</span>
                  </div>
                  {watchFeatured && (
                    <div className="flex items-center gap-1.5 text-amber-500 font-bold">
                      <Sparkles size={13} />
                      <span>Featured Post</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Cover Preview */}
              {coverImage && (
                <div className="w-full rounded-2xl overflow-hidden shadow-sm border border-[var(--border-color)] bg-[var(--bg-primary)]">
                  <img
                    src={coverImage}
                    alt="Article Cover"
                    className="w-full max-h-[380px] object-cover"
                  />
                </div>
              )}

              {/* Tag pills */}
              {tags.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {tags.map((t, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold tracking-wider bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                      #{t.toUpperCase()}
                    </span>
                  ))}
                </div>
              )}

              {/* Parsed TipTap Content rendering wrapper */}
              <div
                className="editor-rich-content prose max-w-none text-base text-[var(--text-primary)] leading-relaxed pt-8 border-t border-[var(--border-color)]"
                dangerouslySetInnerHTML={{ __html: contentHtml || "<p style='text-align: center; color: var(--text-muted);'>No content written yet.</p>" }}
              />

            </div>
          </div>
        </div>
      )}

      {/* Category Management Modal Dialog */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-955/60 dark:bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-6 w-full max-w-md flex flex-col gap-4 transition-all duration-300">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">Manage Blog Categories</h3>
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                className="text-[var(--text-secondary)] hover:text-red-500 hover:bg-[var(--bg-hover)] p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Existing Categories List */}
            <div className="max-h-48 overflow-y-auto flex flex-col gap-2 p-1.5 border border-[var(--border-color)] bg-[var(--bg-primary)] rounded-xl">
              {categories.length === 0 ? (
                <span className="text-xs text-[var(--text-muted)] text-center py-4">No categories added yet.</span>
              ) : (
                categories.map((cat) => (
                  <div key={cat._id} className="flex items-center justify-between px-3 py-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg text-xs font-semibold text-[var(--text-primary)] shadow-xs">
                    <span>{cat.name}</span>
                    <button
                      type="button"
                      disabled={deletingCategoryId === cat._id}
                      onClick={() => handleDeleteCategory(cat._id, cat.name)}
                      className="text-[var(--text-secondary)] hover:text-red-500 hover:bg-red-500/10 p-1 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                      title="Delete Category"
                    >
                      {deletingCategoryId === cat._id ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Trash2 size={12} />
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add New Category Form */}
            <form onSubmit={handleAddCategory} className="flex flex-col gap-2 pt-2 border-t border-[var(--border-color)]">
              <label className="cms-field-label text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1 block">New Category Name</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Tutorials"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="flex-grow h-10 px-3 bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-xs transition-all duration-200 placeholder-[var(--text-muted)]"
                />
                <button
                  type="submit"
                  disabled={isCreatingCategory || !newCategoryName.trim()}
                  className="h-10 px-4 rounded-xl bg-blue-600 text-white hover:bg-blue-700 active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all flex items-center justify-center gap-1.5 text-xs font-bold shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  {isCreatingCategory ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
                  <span>Add</span>
                </button>
              </div>
            </form>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-color)] text-[var(--text-secondary)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-hover)] transition-all cursor-pointer active:scale-95 shadow-xs"
              >
                Close Manager
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
