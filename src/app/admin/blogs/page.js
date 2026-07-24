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

  // Bulk Actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeMenuId, setActiveMenuId] = useState(null);

  // Delete Confirm Modal
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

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
        category: blog.category,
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
    <div className="container-fluid space-y-6 select-none relative">
      
      {/* Toast Alert Dialog */}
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

      {/* Header Panel section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--border-color)] pb-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[var(--text-primary)] font-sans tracking-tight">Blog Articles</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Compose and manage study materials, rankings, and structural details.
          </p>
        </div>
        <button
          onClick={() => router.push("/admin/blogs/create")}
          className="btn btn-primary flex items-center gap-1.5 py-2.5 px-4 text-xs font-bold rounded-xl shadow-md hover:shadow-lg transition-all self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>Write Blog</span>
        </button>
      </div>

      {/* Toolbar filters bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[var(--bg-secondary)] border border-[var(--border-color)] p-4 rounded-2xl shadow-sm">
        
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
              className="form-control w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-[var(--primary)] transition-all"
            />
          </div>

          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-xs outline-none cursor-pointer focus:border-[var(--primary)]"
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
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-xs outline-none cursor-pointer focus:border-[var(--primary)]"
          >
            <option value="">All Categories</option>
            <option value="Tutorials">Tutorials</option>
            <option value="Study Guides">Study Guides</option>
            <option value="Notifications">Notifications</option>
            <option value="Tips & Tricks">Tips & Tricks</option>
            <option value="Rankings">Rankings</option>
          </select>
        </div>

        {/* Right Toolbar (View layout switches) */}
        <div className="flex items-center gap-1.5 self-end md:self-auto border-t md:border-t-0 pt-3 md:pt-0 border-[var(--border-color)]">
          <button
            onClick={() => setViewMode("table")}
            className={`p-2 rounded-xl transition-all ${
              viewMode === "table" ? "bg-[var(--primary-glow)] text-[var(--primary)]" : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
            title="Table List View"
          >
            <ListIcon size={16} />
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={`p-2 rounded-xl transition-all ${
              viewMode === "grid" ? "bg-[var(--primary-glow)] text-[var(--primary)]" : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
            title="Card Grid View"
          >
            <Grid size={16} />
          </button>
        </div>

      </div>

      {/* Main List Rendering Container */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 size={36} className="animate-spin text-[var(--primary)]" />
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Loading articles...</span>
        </div>
      ) : blogs.length === 0 ? (
        <div className="card border border-[var(--border-color)] bg-[var(--bg-secondary)] rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[var(--bg-hover)] flex items-center justify-center text-[var(--text-muted)]">
            <Folder size={20} />
          </div>
          <div>
            <h3 className="font-bold text-sm text-[var(--text-primary)]">No articles found</h3>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">Compose or edit your filters to write study guides or reviews.</p>
          </div>
          <button
            onClick={() => router.push("/admin/blogs/create")}
            className="btn btn-secondary text-[10px] py-2 px-3 rounded-lg font-bold mt-2"
          >
            Create First Blog
          </button>
        </div>
      ) : viewMode === "table" ? (
        
        // --- TABLE VIEW LAYOUT ---
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-hover)]/40 border-b border-[var(--border-color)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] select-none">
                  <th className="p-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === blogs.length && blogs.length > 0}
                      onChange={handleSelectAllToggle}
                      className="cursor-pointer rounded"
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
                        className="cursor-pointer rounded"
                      />
                    </td>
                    <td className="p-4">
                      {blog.coverImage ? (
                        <img
                          src={blog.coverImage}
                          alt="Cover"
                          className="w-12 h-8 rounded object-cover border border-[var(--border-color)] bg-[var(--bg-primary)]"
                        />
                      ) : (
                        <div className="w-12 h-8 rounded border border-dashed border-[var(--border-color)] bg-[var(--bg-primary)] flex items-center justify-center text-[var(--text-muted)]">
                          <ImageIcon size={12} />
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-[var(--text-primary)] hover:text-[var(--primary)] transition-colors cursor-pointer max-w-xs truncate" onClick={() => router.push(`/admin/blogs/edit/${blog._id}`)}>
                        {blog.title}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] mt-0.5 truncate max-w-xs select-text">
                        blogs/{blog.slug}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 bg-[var(--bg-hover)] border border-[var(--border-color)] rounded-md text-[10px]">
                        {blog.category || "Uncategorized"}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        blog.status === "Published" ? "bg-emerald-500/10 text-emerald-500" :
                        blog.status === "Archived" ? "bg-rose-500/10 text-rose-500" :
                        "bg-amber-500/10 text-amber-500"
                      }`}>
                        <span className="h-1 w-1 rounded-full bg-current"></span>
                        {blog.status}
                      </span>
                    </td>
                    <td className="p-4 font-mono">{blog.views || 0}</td>
                    <td className="p-4 text-[10px] text-[var(--text-muted)]">
                      {new Date(blog.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right relative">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => router.push(`/admin/blogs/edit/${blog._id}`)}
                          className="p-1.5 hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--primary)] rounded-lg transition-all"
                          title="Edit Post"
                        >
                          <Edit2 size={13} />
                        </button>
                        
                        <div className="relative">
                          <button
                            onClick={() => setActiveMenuId(activeMenuId === blog._id ? null : blog._id)}
                            className="p-1.5 hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] rounded-lg transition-all"
                          >
                            <MoreVertical size={13} />
                          </button>
                          
                          {activeMenuId === blog._id && (
                            <div className="absolute right-0 top-full mt-1 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl shadow-lg py-1 z-30 min-w-[120px] text-left">
                              <button
                                onClick={() => handleDuplicate(blog)}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-hover)] flex items-center gap-1.5 text-xs text-[var(--text-primary)]"
                              >
                                <Copy size={12} />
                                <span>Duplicate</span>
                              </button>
                              <button
                                onClick={() => handleDeleteTrigger(blog._id)}
                                className="w-full text-left px-3 py-2 hover:bg-rose-500/10 flex items-center gap-1.5 text-xs text-rose-500"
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
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {blogs.map((blog) => (
            <div
              key={blog._id}
              className="card bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl overflow-hidden flex flex-col group relative hover:border-[var(--primary)] transition-all shadow-sm"
            >
              
              {/* Checkbox Selector overlay */}
              <div className="absolute top-2 left-2 z-10">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(blog._id)}
                  onChange={() => handleSelectToggle(blog._id)}
                  className="cursor-pointer rounded"
                />
              </div>

              {/* Featured post badge */}
              {blog.featured && (
                <div className="absolute top-2 right-2 z-10 bg-[var(--primary)]/90 text-white px-2 py-0.5 rounded-md text-[9px] font-bold flex items-center gap-1 shadow-sm select-none">
                  <Sparkles size={9} />
                  <span>Featured</span>
                </div>
              )}

              {/* Cover Card zone */}
              <div className="relative h-32 overflow-hidden bg-[var(--bg-primary)] border-b border-[var(--border-color)]">
                {blog.coverImage ? (
                  <img
                    src={blog.coverImage}
                    alt={blog.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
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
                    <span className="px-2 py-0.5 bg-[var(--bg-hover)] border border-[var(--border-color)] rounded text-[9px] font-extrabold text-[var(--text-secondary)] uppercase">
                      {blog.category || "General"}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                      blog.status === "Published" ? "bg-emerald-500/10 text-emerald-500" :
                      blog.status === "Archived" ? "bg-rose-500/10 text-rose-500" :
                      "bg-amber-500/10 text-amber-500"
                    }`}>
                      {blog.status}
                    </span>
                  </div>

                  <h3
                    onClick={() => router.push(`/admin/blogs/edit/${blog._id}`)}
                    className="font-bold text-sm text-[var(--text-primary)] hover:text-[var(--primary)] transition-colors line-clamp-2 leading-tight cursor-pointer"
                  >
                    {blog.title}
                  </h3>
                  
                  {blog.excerpt && (
                    <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 leading-relaxed font-semibold">
                      {blog.excerpt}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-color)]/60 text-[10px] text-[var(--text-muted)] font-bold">
                  <div className="flex items-center gap-1">
                    <Eye size={11} />
                    <span>{blog.views || 0}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar size={11} />
                    <span>{new Date(blog.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

              </div>

              {/* Hover actions panel */}
              <div className="absolute right-2 top-32 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl flex shadow-md overflow-hidden">
                  <button
                    onClick={() => router.push(`/admin/blogs/edit/${blog._id}`)}
                    className="p-2 hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors border-r border-[var(--border-color)]"
                    title="Edit Post"
                  >
                    <Edit2 size={12} />
                  </button>
                  <button
                    onClick={() => handleDuplicate(blog)}
                    className="p-2 hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors border-r border-[var(--border-color)]"
                    title="Duplicate Post"
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    onClick={() => handleDeleteTrigger(blog._id)}
                    className="p-2 hover:bg-rose-500/10 text-rose-500 transition-colors"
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
        <div className="flex items-center justify-between bg-[var(--bg-secondary)] border border-[var(--border-color)] px-4 py-3 rounded-2xl shadow-sm text-xs font-bold text-[var(--text-secondary)]">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="flex items-center gap-1.5 py-1.5 px-3 border border-[var(--border-color)] rounded-xl hover:bg-[var(--bg-hover)] transition-all disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronLeft size={14} />
            <span>Prev</span>
          </button>
          
          <span>Page {page} of {pages} ({total} articles)</span>
          
          <button
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
            disabled={page === pages}
            className="flex items-center gap-1.5 py-1.5 px-3 border border-[var(--border-color)] rounded-xl hover:bg-[var(--bg-hover)] transition-all disabled:opacity-30 disabled:pointer-events-none"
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
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl px-5 py-3 shadow-2xl z-[99] flex items-center gap-4 text-xs font-bold text-[var(--text-primary)] max-w-lg w-[90%]"
          >
            <span>{selectedIds.length} selected</span>
            <div className="h-5 w-[1px] bg-[var(--border-color)] mx-1" />
            <div className="flex items-center gap-1.5 flex-grow justify-end">
              <button
                onClick={handleBulkPublish}
                className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-all flex items-center gap-1 shadow-sm"
              >
                <CheckCircle size={13} />
                <span>Publish</span>
              </button>
              <button
                onClick={handleBulkDelete}
                className="py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-all flex items-center gap-1 shadow-sm"
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="py-1.5 px-3 border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] rounded-lg transition-all"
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
                onClick={() => setDeleteTargetId(null)}
                className="w-1/2 py-2.5 border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] rounded-xl text-xs font-bold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={executeDelete}
                disabled={deleting}
                className="w-1/2 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md"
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
