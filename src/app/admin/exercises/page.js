"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Search,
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
  BookOpen,
  Award,
  Layers,
  CheckSquare,
  Bookmark,
} from "lucide-react";

export default function ExerciseListPage() {
  const router = useRouter();

  // Search & Filter States
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [board, setBoard] = useState("");
  const [book, setBook] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(8);

  // Loaded Catalog Data
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [filteredSubjects, setFilteredSubjects] = useState([]);
  const [filteredChapters, setFilteredChapters] = useState([]);

  // View States
  const [exercises, setExercises] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Stats Card state
  const [stats, setStats] = useState({
    totalClasses: 0,
    totalSubjects: 0,
    totalChapters: 0,
    totalExercises: 0,
    totalQuestions: 0,
    published: 0,
    draft: 0,
    recentUploads: [],
  });

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeMenuId, setActiveMenuId] = useState(null);

  // Modal / Confirm States
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  // Load catalog on mount
  useEffect(() => {
    fetchStructure();
    fetchStats();
  }, []);

  // Fetch exercises when filters change
  useEffect(() => {
    fetchExercises();
  }, [search, status, classId, subjectId, chapterId, board, book, difficulty, page]);

  const fetchStructure = async () => {
    try {
      const res = await fetch("/api/structure");
      if (res.ok) {
        const data = await res.json();
        setClasses(data.classes || []);
        setSubjects(data.subjects || []);
        setChapters(data.chapters || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Cascading filters filter logic
  useEffect(() => {
    if (classId && classes.length > 0) {
      const selectedClass = classes.find((c) => c._id === classId);
      if (selectedClass) {
        const classSubjectIds = selectedClass.associatedSubjectIds || [];
        setFilteredSubjects(subjects.filter((s) => classSubjectIds.includes(s._id)));
        setFilteredChapters([]);
        setSubjectId("");
        setChapterId("");
      }
    } else {
      setFilteredSubjects([]);
      setFilteredChapters([]);
      setSubjectId("");
      setChapterId("");
    }
  }, [classId, classes, subjects]);

  useEffect(() => {
    if (subjectId && subjects.length > 0) {
      const selectedSubject = subjects.find((s) => s._id === subjectId);
      if (selectedSubject) {
        const subjectChapterIds = selectedSubject.associatedChapterIds || [];
        setFilteredChapters(chapters.filter((c) => subjectChapterIds.includes(c._id)));
        setChapterId("");
      }
    } else {
      setFilteredChapters([]);
      setChapterId("");
    }
  }, [subjectId, subjects, chapters]);

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/exercises/stats");
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setStats(data.data);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchExercises = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        search,
        status,
        classId,
        subjectId,
        chapterId,
        board,
        book,
        difficulty,
        page: page.toString(),
        limit: limit.toString(),
      });
      const res = await fetch(`/api/exercises?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setExercises(data.exercises || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      }
    } catch (err) {
      console.error(err);
      showToast("error", "Error loading exercises.");
    } finally {
      setLoading(false);
    }
  };

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  // Toggle selection
  const handleSelectToggle = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllToggle = () => {
    if (selectedIds.length === exercises.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(exercises.map((e) => e._id));
    }
  };

  // Duplicate single exercise
  const handleDuplicate = async (ex) => {
    try {
      const duplicatePayload = {
        ...ex,
        title: `${ex.title} (Copy)`,
        seoSlug: `${ex.seoSlug}-copy`,
        status: "Draft", // Duplicate starts as draft
        _id: undefined,
        createdAt: undefined,
        updatedAt: undefined,
      };

      const res = await fetch("/api/exercises", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(duplicatePayload),
      });

      if (res.ok) {
        showToast("success", "Exercise duplicated successfully!");
        fetchExercises();
        fetchStats();
      } else {
        const err = await res.json();
        showToast("error", err.error || "Failed to duplicate exercise.");
      }
    } catch (err) {
      showToast("error", "Duplication error.");
    } finally {
      setActiveMenuId(null);
    }
  };

  // Single Delete
  const handleDeleteTrigger = (id) => {
    setDeleteTargetId(id);
    setActiveMenuId(null);
  };

  const executeDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/exercises/${deleteTargetId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast("success", "Exercise solutions deleted successfully.");
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTargetId));
        fetchExercises();
        fetchStats();
      } else {
        showToast("error", "Failed to delete exercise.");
      }
    } catch (err) {
      showToast("error", "Error deleting exercise.");
    } finally {
      setDeleting(false);
      setDeleteTargetId(null);
    }
  };

  // Bulk actions
  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete all ${selectedIds.length} selected exercises? This clears all Cloudinary attachments.`)) return;
    setLoading(true);
    let errs = 0;
    for (const id of selectedIds) {
      try {
        const res = await fetch(`/api/exercises/${id}`, { method: "DELETE" });
        if (!res.ok) errs++;
      } catch {
        errs++;
      }
    }
    if (errs > 0) {
      showToast("warning", `Completed with ${errs} errors.`);
    } else {
      showToast("success", `Deleted ${selectedIds.length} exercises.`);
    }
    setSelectedIds([]);
    fetchExercises();
    fetchStats();
  };

  const handleBulkStatusChange = async (targetStatus) => {
    setLoading(true);
    let successCount = 0;
    for (const id of selectedIds) {
      try {
        const detailRes = await fetch(`/api/exercises/${id}`);
        if (detailRes.ok) {
          const exercise = await detailRes.json();
          const updateRes = await fetch(`/api/exercises/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...exercise, status: targetStatus }),
          });
          if (updateRes.ok) successCount++;
        }
      } catch (e) {
        console.error(e);
      }
    }
    showToast("success", `Updated status to '${targetStatus}' for ${successCount} exercises.`);
    setSelectedIds([]);
    fetchExercises();
    fetchStats();
  };

  return (
    <div className="w-full font-sans select-none relative transition-colors duration-300">
      
      {/* Toast notifications */}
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

      {/* Main Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--border-color)] pb-6 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
            Exercise Solutions CMS
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1.5">
            Manage comprehensive school/college solutions, LaTeX equations, chemistry models, and images.
          </p>
        </div>
        <button
          onClick={() => router.push("/admin/exercises/create")}
          className="px-4 py-2.5 bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md hover:shadow-blue-500/20 active:scale-95 transition-all text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 self-start sm:self-auto shadow-sm cursor-pointer"
        >
          <Plus size={16} />
          <span>New Exercise</span>
        </button>
      </div>

      {/* ================= DASHBOARD STATISTICS GRID ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        
        {/* Classes Card */}
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-4 rounded-2xl flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-[var(--text-muted)] uppercase tracking-wider block">Academic Hierarchy</span>
            <span className="text-2xl font-black text-[var(--text-primary)] block leading-none">{stats.totalChapters}</span>
            <span className="text-[10px] text-[var(--text-secondary)] font-semibold block">{stats.totalClasses} Classes · {stats.totalSubjects} Subjects</span>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-xl">
            <Layers size={20} />
          </div>
        </div>

        {/* Exercises Card */}
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-4 rounded-2xl flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-[var(--text-muted)] uppercase tracking-wider block">Total Exercises</span>
            <span className="text-2xl font-black text-[var(--text-primary)] block leading-none">{stats.totalExercises}</span>
            <span className="text-[10px] text-[var(--text-secondary)] font-semibold block">{stats.published} Published · {stats.draft} Drafts</span>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <BookOpen size={20} />
          </div>
        </div>

        {/* Questions Card */}
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-4 rounded-2xl flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-[var(--text-muted)] uppercase tracking-wider block">Solutions Database</span>
            <span className="text-2xl font-black text-[var(--text-primary)] block leading-none">{stats.totalQuestions}</span>
            <span className="text-[10px] text-[var(--text-secondary)] font-semibold block">Parsed Questions & Answers</span>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <CheckSquare size={20} />
          </div>
        </div>

        {/* Recent Upload Info */}
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-4 rounded-2xl flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-[var(--text-muted)] uppercase tracking-wider block">Active Status</span>
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 block leading-none">
              {stats.totalExercises > 0 ? ((stats.published / stats.totalExercises) * 100).toFixed(0) : "0"}%
            </span>
            <span className="text-[10px] text-[var(--text-secondary)] font-semibold block">Live student visibility rate</span>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 rounded-xl">
            <Award size={20} />
          </div>
        </div>

      </div>

      {/* ================= SEARCH & MULTI-FILTERS BAR ================= */}
      <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-4 rounded-2xl shadow-sm space-y-4 mb-6">
        
        {/* Search Input and core filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Text Search */}
          <div className="relative md:col-span-2">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[var(--text-muted)] pointer-events-none">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder="Search exercise titles, books, or numbers..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl pl-10 pr-3 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder-[var(--text-muted)] font-semibold"
            />
          </div>

          {/* Class Select Cascaded */}
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setPage(1);
            }}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs outline-none cursor-pointer focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all hover:bg-slate-50 dark:hover:bg-slate-800/40"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>

          {/* Subject Select Cascaded */}
          <select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setPage(1);
            }}
            disabled={!classId}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs outline-none cursor-pointer focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all hover:bg-slate-50 dark:hover:bg-slate-800/40 disabled:opacity-40"
          >
            <option value="">All Subjects</option>
            {filteredSubjects.map((s) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>
        </div>

        {/* Secondary filters row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 border-t border-[var(--border-color)] pt-3.5">
          {/* Chapter select */}
          <select
            value={chapterId}
            onChange={(e) => {
              setChapterId(e.target.value);
              setPage(1);
            }}
            disabled={!subjectId}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-xs outline-none cursor-pointer focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600 transition-all disabled:opacity-40"
          >
            <option value="">All Chapters</option>
            {filteredChapters.map((ch) => (
              <option key={ch._id} value={ch._id}>{ch.name}</option>
            ))}
          </select>

          {/* Board text search filter */}
          <input
            type="text"
            placeholder="Board (e.g. CBSE)"
            value={board}
            onChange={(e) => {
              setBoard(e.target.value);
              setPage(1);
            }}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder-[var(--text-muted)] font-semibold"
          />

          {/* Book publisher text search filter */}
          <input
            type="text"
            placeholder="Book (e.g. NCERT)"
            value={book}
            onChange={(e) => {
              setBook(e.target.value);
              setPage(1);
            }}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder-[var(--text-muted)] font-semibold"
          />

          {/* Difficulty filter */}
          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setPage(1);
            }}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-xs outline-none cursor-pointer focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600 transition-all"
          >
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          {/* Status filter */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-xs outline-none cursor-pointer focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600 transition-all"
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
          </select>
        </div>

      </div>

      {/* ================= DIRECTORY LISTING TABLE ================= */}
      {loading ? (
        // Loading skeletons
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-sm animate-pulse">
          <div className="h-10 bg-slate-200 dark:bg-slate-800/40 border-b border-[var(--border-color)]"></div>
          <div className="divide-y divide-[var(--border-color)]">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 flex items-center justify-between gap-4">
                <div className="h-4 w-4 bg-slate-200 dark:bg-slate-800 rounded"></div>
                <div className="flex-grow max-w-xs space-y-2">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
                </div>
                <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded"></div>
                <div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded-full"></div>
                <div className="h-4 w-10 bg-slate-200 dark:bg-slate-800 rounded"></div>
                <div className="h-8 w-16 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
              </div>
            ))}
          </div>
        </div>
      ) : exercises.length === 0 ? (
        // Empty catalog State
        <div className="card border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 backdrop-blur-md rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-4 max-w-md mx-auto shadow-sm">
          <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-900/60 border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] shadow-inner">
            <Folder size={24} />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-extrabold text-base text-[var(--text-primary)] tracking-tight">No exercises found</h3>
            <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto leading-relaxed">
              Create an exercise solutions card, add mathematical formulas, options, step-by-step calculations and upload images.
            </p>
          </div>
          <button
            onClick={() => router.push("/admin/exercises/create")}
            className="px-4 py-2 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 active:scale-95 text-xs shadow-md shadow-blue-500/10 cursor-pointer transition-all mt-2"
          >
            Create First Exercise
          </button>
        </div>
      ) : (
        // Modern Table
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-sm overflow-hidden select-none mb-6 relative">
          <div className="overflow-x-auto scrollbar-none" style={{ scrollbarWidth: "none" }}>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-900/20 border-b border-[var(--border-color)] text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] select-none">
                  <th className="p-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === exercises.length && exercises.length > 0}
                      onChange={handleSelectAllToggle}
                      className="cursor-pointer rounded border-[var(--border-color)] text-blue-600 focus:ring-blue-500/30"
                    />
                  </th>
                  <th className="p-4">Exercise Title & Slug</th>
                  <th className="p-4">Academic Grade</th>
                  <th className="p-4">Subject & Chapter</th>
                  <th className="p-4">Questions</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Last Updated</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-xs text-[var(--text-secondary)] font-semibold">
                {exercises.map((ex) => (
                  <tr key={ex._id} className="hover:bg-[var(--bg-hover)]/20 transition-colors">
                    <td className="p-4 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(ex._id)}
                        onChange={() => handleSelectToggle(ex._id)}
                        className="cursor-pointer rounded border-[var(--border-color)] text-blue-600 focus:ring-blue-500/30"
                      />
                    </td>
                    <td className="p-4">
                      <div
                        onClick={() => router.push(`/admin/exercises/edit/${ex._id}`)}
                        className="font-bold text-[var(--text-primary)] hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer max-w-xs truncate"
                      >
                        {ex.title}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] mt-0.5 select-text font-mono truncate max-w-xs">
                        exercises/{ex.seoSlug}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-0.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30 text-blue-600 dark:text-blue-400 rounded-md text-[10px] font-extrabold uppercase select-none">
                        {ex.className || "Class N/A"}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-[var(--text-primary)] truncate max-w-[150px]">
                        {ex.subjectName || "Subject N/A"}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] truncate max-w-[150px] mt-0.5">
                        {ex.chapterName || "Chapter N/A"}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-[var(--text-secondary)] rounded-md font-bold text-xs">
                        {ex.questions?.length || 0} Questions
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        ex.status === "Published" ? "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400" :
                        "bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/30 text-amber-600 dark:text-amber-400"
                      }`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse"></span>
                        {ex.status}
                      </span>
                    </td>
                    <td className="p-4 text-[10px] text-[var(--text-muted)] font-mono">
                      {new Date(ex.updatedAt || ex.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </td>
                    <td className="p-4 text-right relative">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => router.push(`/admin/exercises/edit/${ex._id}`)}
                          className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-all cursor-pointer"
                          title="Edit Solutions"
                        >
                          <Edit2 size={13} />
                        </button>
                        
                        <div className="relative">
                          <button
                            onClick={() => setActiveMenuId(activeMenuId === ex._id ? null : ex._id)}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition-all cursor-pointer"
                          >
                            <MoreVertical size={13} />
                          </button>
                          
                          {activeMenuId === ex._id && (
                            <div className="absolute right-0 top-full mt-1 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl shadow-xl py-1 z-30 min-w-[130px] text-left backdrop-blur-md">
                              <button
                                onClick={() => handleDuplicate(ex)}
                                className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-2 text-xs text-[var(--text-primary)] font-semibold transition-colors cursor-pointer"
                              >
                                <Copy size={12} />
                                <span>Duplicate</span>
                              </button>
                              <button
                                onClick={() => handleDeleteTrigger(ex._id)}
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
      )}

      {/* Pagination Footer */}
      {pages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[var(--bg-secondary)] border border-[var(--border-color)] px-4 py-3 rounded-2xl shadow-sm text-xs font-bold text-[var(--text-secondary)] select-none">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="flex items-center gap-1.5 py-1.5 px-3.5 border border-[var(--border-color)] bg-[var(--bg-primary)] rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[var(--text-primary)] transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer shadow-xs active:scale-95"
          >
            <ChevronLeft size={14} />
            <span>Prev</span>
          </button>
          
          <span>Page {page} of {pages} ({total} exercises)</span>
          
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

      {/* ================= FLOATING BULK ACTIONS BAR ================= */}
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
                onClick={() => handleBulkStatusChange("Published")}
                className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all flex items-center gap-1 shadow-md shadow-emerald-500/10 cursor-pointer active:scale-95 flex-grow sm:flex-grow-0 justify-center"
              >
                <CheckCircle size={13} />
                <span>Publish</span>
              </button>
              <button
                onClick={() => handleBulkStatusChange("Draft")}
                className="py-2 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition-all flex items-center gap-1 shadow-md shadow-amber-500/10 cursor-pointer active:scale-95 flex-grow sm:flex-grow-0 justify-center"
              >
                <Bookmark size={13} />
                <span>Draft</span>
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

      {/* ================= SINGLE DELETE CONFIRMATION MODAL ================= */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 rounded-3xl w-full max-w-sm shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto shadow-inner relative">
              <div className="absolute inset-0 rounded-full bg-red-500/5 animate-ping animate-pulse"></div>
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-[var(--text-primary)] tracking-tight">Delete Exercise?</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed font-semibold px-2">
                This deletes all answers, explanations, and dynamic questions. Cloudinary image assets linked to these entries will be permanently removed.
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
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
