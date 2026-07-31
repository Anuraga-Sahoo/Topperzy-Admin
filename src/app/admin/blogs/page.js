"use client";

import { useEffect, useState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Search,
  Filter,
  Grid,
  List as ListIcon,
  Trash2,
  CheckCircle,
  Eye,
  MoreVertical,
  Edit2,
  Copy,
  Calendar,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  Folder,
  Image as ImageIcon,
} from "lucide-react";

export default function BlogListPage() {
  const router = useRouter();

  // Search & Filter States
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(8);

  // View States
  const [viewMode, setViewMode] = useState("table"); // 'table' | 'grid'
  const [blogs, setBlogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);

  // Bulk Actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeMenuId, setActiveMenuId] = useState(null);

  // Delete Confirm Modal
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  // Fetch categories on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/blogs/categories");
        if (res.ok) {
          const data = await res.json();
          setCategories(data.categories || []);
        }
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };
    fetchCategories();
  }, []);

  // Fetch blogs on change
  const fetchBlogs = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        search,
        status,
        category,
        page: page.toString(),
        limit: limit.toString(),
      });
      const res = await fetch(`/api/blogs?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setBlogs(data.blogs || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      } else {
        showToast("error", "Failed to fetch blogs.");
      }
    } catch (err) {
      console.error(err);
      showToast("error", "Error loading blogs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, [search, status, category, page]);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  // Toggle selection for bulk operations
  const handleSelectToggle = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllToggle = () => {
    if (selectedIds.length === blogs.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(blogs.map((b) => b._id));
    }
  };

  // Inline Actions: Duplicate
  const handleDuplicate = async (blog) => {
    try {
      const copyPayload = {
        title: `${blog.title} (Copy)`,
        slug: `${blog.slug}-copy`,
        excerpt: blog.excerpt,
        content: blog.content,
        coverImage: blog.coverImage,
        coverImagePublicId: blog.coverImagePublicId,
        category: blog.category?._id || blog.category,
        tags: blog.tags,
        status: "Draft", // Always save copies as Draft
        featured: false,
        seoTitle: blog.seoTitle,
        seoDescription: blog.seoDescription,
        keywords: blog.keywords,
        canonicalUrl: blog.canonicalUrl,
      };

      const res = await fetch("/api/blogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(copyPayload),
      });

      if (res.ok) {
        showToast("success", "Blog duplicated successfully!");
        fetchBlogs();
      } else {
        const err = await res.json();
        showToast("error", err.error || "Failed to duplicate blog.");
      }
    } catch (err) {
      showToast("error", "Duplication error.");
    } finally {
      setActiveMenuId(null);
    }
  };

  // Inline Actions: Delete
  const handleDeleteTrigger = (id) => {
    setDeleteTargetId(id);
    setActiveMenuId(null);
  };

  const executeDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/blogs/${deleteTargetId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast("success", "Blog post soft-deleted successfully.");
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTargetId));
        fetchBlogs();
      } else {
        showToast("error", "Failed to delete blog.");
      }
    } catch (err) {
      showToast("error", "Error deleting blog.");
    } finally {
      setDeleting(false);
      setDeleteTargetId(null);
    }
  };

  // Bulk Action Execution
  const handleBulkDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedIds.length} articles?`)) return;
    setLoading(true);
    let errorCount = 0;

    for (const id of selectedIds) {
      try {
        const res = await fetch(`/api/blogs/${id}`, { method: "DELETE" });
        if (!res.ok) errorCount++;
      } catch (err) {
        errorCount++;
      }
    }

    if (errorCount > 0) {
      showToast("warning", `Completed with ${errorCount} errors.`);
    } else {
      showToast("success", `Successfully deleted ${selectedIds.length} articles.`);
    }

    setSelectedIds([]);
    fetchBlogs();
  };

  const handleBulkPublish = async () => {
    if (!window.confirm(`Publish ${selectedIds.length} articles? This requires valid title, category, cover and excerpt.`)) return;
    setLoading(true);
    let successCount = 0;
    let failCount = 0;

    for (const id of selectedIds) {
      try {
        // Fetch full detail for validation check
        const detailRes = await fetch(`/api/blogs/${id}`);
        if (detailRes.ok) {
          const blog = await detailRes.json();
          // Attempt publish update
          const updateRes = await fetch(`/api/blogs/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...blog, status: "Published" }),
          });
          if (updateRes.ok) {
            successCount++;
          } else {
            failCount++;
          }
        } else {
          failCount++;
        }
      } catch (err) {
        failCount++;
      }
    }

    if (failCount > 0) {
      showToast("warning", `Published ${successCount} posts. ${failCount} failed validation requirements.`);
    } else {
      showToast("success", `Successfully published all ${selectedIds.length} articles.`);
    }

    setSelectedIds([]);
    fetchBlogs();
  };

  return (
    <div className="w-full font-sans select-none relative transition-colors duration-300">
      
      {/* Toast Alert Dialog */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 right-4 z-[9999] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold backdrop-blur-md transition-all duration-300 ${
              toast.type === "success" ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400" :
              toast.type === "warning" ? "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/40 text-amber-600 dark:text-amber-400" :
              "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400"
            }`}
          >
            <AlertTriangle size={18} />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Panel section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--border-color)] pb-6 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] font-sans tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">Blog Articles</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Compose and manage study materials, rankings, and structural details.
          </p>
        </div>
        <button
          onClick={() => router.push("/admin/blogs/create")}
          className="px-4 py-2.5 bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md hover:shadow-blue-500/20 active:scale-95 transition-all text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 self-start sm:self-auto shadow-sm cursor-pointer"
        >
          <Plus size={16} />
          <span>Write Blog</span>
        </button>
      </div>

      {/* Toolbar filters bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--bg-secondary)] border border-[var(--border-color)] p-4 rounded-2xl shadow-sm mb-6">
        
        {/* Left Toolbar filters */}
        <div className="flex flex-wrap items-center gap-2 flex-grow">
          {/* Search Input */}
          <div className="relative flex-grow md:max-w-xs">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[var(--text-muted)] pointer-events-none">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder="Search title, excerpts..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl pl-10 pr-3 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder-[var(--text-muted)]"
            />
          </div>

          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl pl-3.5 pr-10 py-2.5 text-xs outline-none cursor-pointer focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all hover:bg-slate-50 dark:hover:bg-slate-800/60"
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
            <option value="Archived">Archived</option>
          </select>

          {/* Category Filter */}
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl pl-3.5 pr-10 py-2.5 text-xs outline-none cursor-pointer focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all hover:bg-slate-50 dark:hover:bg-slate-800/60"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Right Toolbar (View layout switches) */}
        <div className="flex items-center gap-1 bg-[var(--bg-primary)] border border-[var(--border-color)] p-1 rounded-xl self-end md:self-auto">
          <button
            onClick={() => setViewMode("table")}
            className={`p-1.5 rounded-lg transition-all cursor-pointer ${
              viewMode === "table" ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold shadow-xs" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            title="Table List View"
          >
            <ListIcon size={14} />
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={`p-1.5 rounded-lg transition-all cursor-pointer ${
              viewMode === "grid" ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold shadow-xs" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            title="Card Grid View"
          >
            <Grid size={14} />
          </button>
        </div>

      </div>

      {/* Main List Rendering Container */}
      {loading ? (
        viewMode === "table" ? (
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-sm animate-pulse">
            <div className="h-10 bg-slate-200 dark:bg-slate-800/40 border-b border-[var(--border-color)]"></div>
            <div className="divide-y divide-[var(--border-color)]">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 flex items-center justify-between gap-4">
                  <div className="h-4 w-4 bg-slate-200 dark:bg-slate-800 rounded"></div>
                  <div className="h-8 w-12 bg-slate-200 dark:bg-slate-800 rounded"></div>
                  <div className="flex-grow max-w-xs space-y-2">
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                    <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
                  </div>
                  <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded-md"></div>
                  <div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded-full"></div>
                  <div className="h-4 w-10 bg-slate-200 dark:bg-slate-800 rounded"></div>
                  <div className="h-8 w-16 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl overflow-hidden flex flex-col p-4 gap-3 shadow-xs">
                <div className="h-32 bg-slate-200 dark:bg-slate-800 rounded-xl w-full"></div>
                <div className="flex gap-2">
                  <div className="h-4 w-12 bg-slate-200 dark:bg-slate-800 rounded"></div>
                  <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded-full"></div>
                </div>
                <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
                <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3 mt-2"></div>
              </div>
            ))}
          </div>
        )
      ) : blogs.length === 0 ? (
        <div className="card border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 backdrop-blur-md rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-4 max-w-md mx-auto shadow-sm">
          <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-900/60 border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] shadow-inner">
            <Folder size={24} />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-extrabold text-base text-[var(--text-primary)] tracking-tight">No articles found</h3>
            <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto leading-relaxed">Compose or edit your filter values to write study guides, tutorials, or student ranking reports.</p>
          </div>
          <button
            onClick={() => router.push("/admin/blogs/create")}
            className="px-4 py-2 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 active:scale-95 text-xs shadow-md shadow-blue-500/10 cursor-pointer transition-all mt-2"
          >
            Create First Blog
          </button>
        </div>
      ) : viewMode === "table" ? (
        
        // --- TABLE VIEW LAYOUT ---
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-sm overflow-hidden select-none mb-6 relative">
          <div className="overflow-x-auto scrollbar-none" style={{ scrollbarWidth: "none" }}>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-900/20 border-b border-[var(--border-color)] text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] select-none">
                  <th className="p-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === blogs.length && blogs.length > 0}
                      onChange={handleSelectAllToggle}
                      className="cursor-pointer rounded border-[var(--border-color)] text-blue-600 focus:ring-blue-500/30"
                    />
                  </th>
                  <th className="p-4">Cover</th>
                  <th className="p-4">Title & Slug</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Views</th>
                  <th className="p-4">Created Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-xs text-[var(--text-secondary)] font-semibold">
                {blogs.map((blog) => (
                  <tr key={blog._id} className="hover:bg-[var(--bg-hover)]/20 transition-colors">
                    <td className="p-4 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(blog._id)}
                        onChange={() => handleSelectToggle(blog._id)}
                        className="cursor-pointer rounded border-[var(--border-color)] text-blue-600 focus:ring-blue-500/30"
                      />
                    </td>
                    <td className="p-4">
                      {blog.coverImage ? (
                        <img
                          src={blog.coverImage}
                          alt="Cover"
                          className="w-12 h-8 rounded-lg object-cover border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-xs transition-transform duration-200 hover:scale-105"
                        />
                      ) : (
                        <div className="w-12 h-8 rounded-lg border border-dashed border-[var(--border-color)] bg-[var(--bg-primary)] flex items-center justify-center text-[var(--text-muted)]">
                          <ImageIcon size={12} />
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-[var(--text-primary)] hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer max-w-xs truncate" onClick={() => router.push(`/admin/blogs/edit/${blog._id}`)}>
                        {blog.title}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] mt-0.5 truncate max-w-xs select-text">
                        blogs/{blog.slug}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-0.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30 text-blue-600 dark:text-blue-400 rounded-md text-[10px] font-extrabold tracking-wider uppercase">
                        {blog.category?.name || (typeof blog.category === "string" ? blog.category : "Uncategorized")}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        blog.status === "Published" ? "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400" :
                        blog.status === "Archived" ? "bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400" :
                        "bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/30 text-amber-600 dark:text-amber-400"
                      }`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current"></span>
                        {blog.status}
                      </span>
                    </td>
                    <td className="p-4 font-mono font-bold text-[var(--text-primary)]">{blog.views || 0}</td>
                    <td className="p-4 text-[10px] text-[var(--text-muted)]">
                      {new Date(blog.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </td>
                    <td className="p-4 text-right relative">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => router.push(`/admin/blogs/edit/${blog._id}`)}
                          className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-all cursor-pointer"
                          title="Edit Post"
                        >
                          <Edit2 size={13} />
                        </button>
                        
                        <div className="relative">
                          <button
                            onClick={() => setActiveMenuId(activeMenuId === blog._id ? null : blog._id)}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition-all cursor-pointer"
                          >
                            <MoreVertical size={13} />
                          </button>
                          
                          {activeMenuId === blog._id && (
                            <div className="absolute right-0 top-full mt-1 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl shadow-xl py-1 z-30 min-w-[130px] text-left backdrop-blur-md">
                              <button
                                onClick={() => handleDuplicate(blog)}
                                className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-2 text-xs text-[var(--text-primary)] font-semibold transition-colors cursor-pointer"
                              >
                                <Copy size={12} />
                                <span>Duplicate</span>
                              </button>
                              <button
                                onClick={() => handleDeleteTrigger(blog._id)}
                                className="w-full text-left px-3.5 py-2 hover:bg-red-50 dark:hover:bg-red-950/20 flex items-center gap-2 text-xs text-red-600 dark:text-red-400 font-semibold transition-colors cursor-pointer"
                              >
                                <Trash2 size={12} />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        
        // --- GRID VIEW LAYOUT ---
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {blogs.map((blog) => (
            <div
              key={blog._id}
              className="card bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl overflow-hidden flex flex-col group relative hover:border-blue-500/30 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 shadow-sm"
            >
              
              {/* Checkbox Selector overlay */}
              <div className="absolute top-3 left-3 z-10">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(blog._id)}
                  onChange={() => handleSelectToggle(blog._id)}
                  className="cursor-pointer rounded border-[var(--border-color)] text-blue-600 focus:ring-blue-500/30 w-4 h-4 bg-[var(--bg-secondary)]"
                />
              </div>

              {/* Featured post badge */}
              {blog.featured && (
                <div className="absolute top-3 right-3 z-10 bg-amber-500 text-white px-2 py-0.5 rounded-lg text-[9px] font-bold flex items-center gap-1 shadow-sm select-none border border-amber-400">
                  <Sparkles size={9} />
                  <span>Featured</span>
                </div>
              )}

              {/* Cover Card zone */}
              <div className="relative aspect-video overflow-hidden bg-[var(--bg-primary)] border-b border-[var(--border-color)]">
                {blog.coverImage ? (
                  <img
                    src={blog.coverImage}
                    alt={blog.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                    <ImageIcon size={24} />
                  </div>
                )}
              </div>

              {/* Content Detail Card */}
              <div className="p-4 flex-grow flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30 text-blue-600 dark:text-blue-400 rounded text-[9px] font-extrabold uppercase tracking-wider">
                      {blog.category?.name || (typeof blog.category === "string" ? blog.category : "General")}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                      blog.status === "Published" ? "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400" :
                      blog.status === "Archived" ? "bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400" :
                      "bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/30 text-amber-600 dark:text-amber-400"
                    }`}>
                      {blog.status}
                    </span>
                  </div>

                  <h3
                    onClick={() => router.push(`/admin/blogs/edit/${blog._id}`)}
                    className="font-bold text-sm text-[var(--text-primary)] hover:text-blue-600 dark:hover:text-blue-400 transition-colors line-clamp-2 leading-tight cursor-pointer"
                  >
                    {blog.title}
                  </h3>
                  
                  {blog.excerpt && (
                    <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 leading-relaxed font-semibold">
                      {blog.excerpt}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-dashed border-[var(--border-color)] text-[10px] text-[var(--text-muted)] font-bold">
                  <div className="flex items-center gap-1">
                    <Eye size={11} />
                    <span>{blog.views || 0}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar size={11} />
                    <span>{new Date(blog.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                  </div>
                </div>

              </div>

              {/* Hover actions panel */}
              <div className="absolute right-3 top-28 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-2 group-hover:translate-y-0 z-10">
                <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl flex shadow-lg overflow-hidden backdrop-blur-md">
                  <button
                    onClick={() => router.push(`/admin/blogs/edit/${blog._id}`)}
                    className="p-2 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 transition-colors border-r border-[var(--border-color)] cursor-pointer"
                    title="Edit Post"
                  >
                    <Edit2 size={12} />
                  </button>
                  <button
                    onClick={() => handleDuplicate(blog)}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors border-r border-[var(--border-color)] cursor-pointer"
                    title="Duplicate Post"
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    onClick={() => handleDeleteTrigger(blog._id)}
                    className="p-2 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 dark:text-red-400 transition-colors cursor-pointer"
                    title="Delete Post"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Pagination Footer */}
      {pages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[var(--bg-secondary)] border border-[var(--border-color)] px-4 py-3 rounded-2xl shadow-sm text-xs font-bold text-[var(--text-secondary)] select-none mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="flex items-center gap-1.5 py-1.5 px-3.5 border border-[var(--border-color)] bg-[var(--bg-primary)] rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[var(--text-primary)] transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer shadow-xs active:scale-95"
          >
            <ChevronLeft size={14} />
            <span>Prev</span>
          </button>
          
          <span>Page {page} of {pages} ({total} articles)</span>
          
          <button
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
            disabled={page === pages}
            className="flex items-center gap-1.5 py-1.5 px-3.5 border border-[var(--border-color)] bg-[var(--bg-primary)] rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[var(--text-primary)] transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer shadow-xs active:scale-95"
          >
            <span>Next</span>
            <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* Floating Bulk Actions Bar (displays when selection is active) */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[var(--bg-secondary)]/90 backdrop-blur-md border border-[var(--border-color)] rounded-2xl px-5 py-3 shadow-2xl z-[99] flex flex-col sm:flex-row items-center gap-4 text-xs font-bold text-[var(--text-primary)] max-w-lg w-[90%]"
          >
            <span>{selectedIds.length} selected</span>
            <div className="hidden sm:block h-5 w-[1px] bg-[var(--border-color)] mx-1" />
            <div className="flex items-center gap-2 flex-grow justify-end w-full sm:w-auto">
              <button
                onClick={handleBulkPublish}
                className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all flex items-center gap-1 shadow-md shadow-emerald-500/10 cursor-pointer active:scale-95 flex-grow sm:flex-grow-0 justify-center"
              >
                <CheckCircle size={13} />
                <span>Publish</span>
              </button>
              <button
                onClick={handleBulkDelete}
                className="py-2 px-3 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all flex items-center gap-1 shadow-md shadow-red-500/10 cursor-pointer active:scale-95 flex-grow sm:flex-grow-0 justify-center"
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="py-2 px-3 border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer active:scale-95 flex-grow sm:flex-grow-0 justify-center"
              >
                Clear
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Delete Alert Confirmation Dialog */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 rounded-3xl w-full max-w-sm shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto shadow-inner relative">
              <div className="absolute inset-0 rounded-full bg-red-500/5 animate-ping animate-pulse"></div>
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-[var(--text-primary)] tracking-tight">Are you absolutely sure?</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed font-semibold px-2">
                This action soft-deletes this article. It will remain in backups as Archived, but all uploaded Cloudinary media files are permanently destroyed.
              </p>
            </div>
            <div className="flex gap-2 pt-2 w-full">
              <button
                onClick={() => setDeleteTargetId(null)}
                className="w-1/2 py-2.5 border border-[var(--border-color)] text-[var(--text-secondary)] bg-[var(--bg-primary)] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={executeDelete}
                disabled={deleting}
                className="w-1/2 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-red-500/10 cursor-pointer active:scale-95"
              >
                {deleting && <Loader2 size={12} className="animate-spin" />}
                <span>Delete Post</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
