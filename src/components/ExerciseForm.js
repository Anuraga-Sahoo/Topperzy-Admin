"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Plus,
  Trash2,
  Copy,
  ChevronDown,
  ChevronUp,
  Eye,
  Settings,
  Sparkles,
  Loader2,
  ArrowLeft,
  CheckCircle,
  FileText,
  Clock,
  Award,
  Tag,
  AlertTriangle,
  Move,
  BookOpen,
  Image as ImageIcon,
} from "lucide-react";
import QuestionEditor from "./QuestionEditor";
import LatexRenderer from "./LatexRenderer";

export default function ExerciseForm({ isEdit = false, exerciseId = null }) {
  const router = useRouter();

  // Loaders
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [autosavingStatus, setAutosavingStatus] = useState("Saved"); // 'Saving...', 'Saved', 'Draft Updated'
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Academic Catalog Data
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [filteredSubjects, setFilteredSubjects] = useState([]);
  const [filteredChapters, setFilteredChapters] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    classId: "",
    subjectId: "",
    chapterId: "",
    board: "CBSE",
    book: "NCERT",
    exerciseNumber: "",
    title: "",
    description: "",
    status: "Draft",
    featured: false,
    seoSlug: "",
    questions: [],
  });

  // UI States
  const [expandedQuestions, setExpandedQuestions] = useState({}); // questionId -> boolean
  const [previewMode, setPreviewMode] = useState(false); // Student Preview Drawer
  const [isDirty, setIsDirty] = useState(false); // Track unsaved changes for autosave
  const [draggedIndex, setDraggedIndex] = useState(null);

  // Load structure details on mount
  useEffect(() => {
    fetchStructure();
    if (isEdit && exerciseId) {
      fetchExerciseDetails();
    }
  }, [isEdit, exerciseId]);

  // Fetch classes, subjects, chapters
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
      console.error("Structure API load failed:", err);
    }
  };

  // Fetch exercise data
  const fetchExerciseDetails = async () => {
    try {
      const res = await fetch(`/api/exercises/${exerciseId}`);
      if (res.ok) {
        const data = await res.json();
        setFormData(data);
        // Expand first question if any
        if (data.questions && data.questions.length > 0) {
          setExpandedQuestions({ [data.questions[0].id]: true });
        }
      } else {
        setError("Failed to fetch exercise details.");
      }
    } catch (err) {
      console.error(err);
      setError("Server error fetching details.");
    } finally {
      setLoading(false);
    }
  };

  // Cascade triggers
  useEffect(() => {
    if (formData.classId && classes.length > 0) {
      const selectedClass = classes.find((c) => c._id === formData.classId);
      if (selectedClass) {
        const classSubjectIds = selectedClass.associatedSubjectIds || [];
        const filtered = subjects.filter((s) => classSubjectIds.includes(s._id));
        setFilteredSubjects(filtered);
        
        // Reset sub fields if not in current list
        if (!classSubjectIds.includes(formData.subjectId)) {
          setFormData((prev) => ({ ...prev, subjectId: "", chapterId: "" }));
          setFilteredChapters([]);
        }
      }
    } else {
      setFilteredSubjects([]);
      setFilteredChapters([]);
    }
  }, [formData.classId, classes, subjects]);

  useEffect(() => {
    if (formData.subjectId && subjects.length > 0) {
      const selectedSubject = subjects.find((s) => s._id === formData.subjectId);
      if (selectedSubject) {
        const subjectChapterIds = selectedSubject.associatedChapterIds || [];
        const filtered = chapters.filter((c) => subjectChapterIds.includes(c._id));
        setFilteredChapters(filtered);
        
        // Reset sub field if not in list
        if (!subjectChapterIds.includes(formData.chapterId)) {
          setFormData((prev) => ({ ...prev, chapterId: "" }));
        }
      }
    } else {
      setFilteredChapters([]);
    }
  }, [formData.subjectId, subjects, chapters]);

  // Handle standard field changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    setIsDirty(true);
  };

  // Helper to generate slug dynamically on blur of Title/Exercise
  const handleTitleBlur = () => {
    if (!formData.seoSlug && formData.title) {
      const suggested = `${formData.book}-${formData.title}-${formData.exerciseNumber}`
        .toString()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^\w\-]+/g, "")
        .replace(/\-\-+/g, "-")
        .replace(/^-+/, "")
        .replace(/-+$/, "");
      setFormData((prev) => ({ ...prev, seoSlug: suggested }));
    }
  };

  // ================= QUESTIONS CRUD =================
  const addQuestion = () => {
    const newId = "q_" + Date.now();
    const newQuestion = {
      id: newId,
      questionNumber: `Q${formData.questions.length + 1}`,
      questionType: "MCQ",
      questionText: "",
      answerText: "",
      explanationText: "",
      difficulty: "Medium",
      marks: 1,
      estimatedTime: 3,
      tags: [],
      options: [
        { id: "opt_1", text: "Option A", isCorrect: true },
        { id: "opt_2", text: "Option B", isCorrect: false },
        { id: "opt_3", text: "Option C", isCorrect: false },
        { id: "opt_4", text: "Option D", isCorrect: false },
      ],
      images: [],
    };

    setFormData((prev) => ({
      ...prev,
      questions: [...prev.questions, newQuestion],
    }));
    setExpandedQuestions((prev) => ({ ...prev, [newId]: true }));
    setIsDirty(true);
  };

  const updateQuestion = (qId, fields) => {
    setFormData((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === qId ? { ...q, ...fields } : q)),
    }));
    setIsDirty(true);
  };

  const deleteQuestion = (qId) => {
    if (!window.confirm("Are you sure you want to remove this question?")) return;
    setFormData((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== qId),
    }));
    setIsDirty(true);
  };

  const duplicateQuestion = (question) => {
    const newId = "q_" + Date.now();
    const duplicated = {
      ...question,
      id: newId,
      questionNumber: `${question.questionNumber} (Copy)`,
      options: question.options.map((opt) => ({ ...opt, id: "opt_" + Math.random().toString(36).substr(2, 9) })),
    };
    setFormData((prev) => ({
      ...prev,
      questions: [...prev.questions, duplicated],
    }));
    setExpandedQuestions((prev) => ({ ...prev, [newId]: true }));
    setIsDirty(true);
  };

  const toggleExpand = (qId) => {
    setExpandedQuestions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  // ================= DRAG AND DROP QUESTIONS =================
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    // Perform swaps in state
    const newQuestions = [...formData.questions];
    const draggedItem = newQuestions[draggedIndex];
    newQuestions.splice(draggedIndex, 1);
    newQuestions.splice(index, 0, draggedItem);
    
    setDraggedIndex(index);
    setFormData((prev) => ({ ...prev, questions: newQuestions }));
    setIsDirty(true);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  // ================= MCQ OPTIONS HANDLING =================
  const addOption = (qId) => {
    const q = formData.questions.find((x) => x.id === qId);
    if (!q) return;
    const optNum = q.options.length + 1;
    const newOption = {
      id: "opt_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4),
      text: `Option ${optNum}`,
      isCorrect: false,
    };
    updateQuestion(qId, { options: [...q.options, newOption] });
  };

  const updateOption = (qId, optId, fields) => {
    const q = formData.questions.find((x) => x.id === qId);
    if (!q) return;
    const updatedOptions = q.options.map((opt) => {
      if (opt.id === optId) {
        return { ...opt, ...fields };
      }
      // If marking as correct and isCorrect is true, reset other options
      if (fields.isCorrect) {
        return { ...opt, isCorrect: false };
      }
      return opt;
    });
    // Double check correct answer is marked
    if (fields.isCorrect) {
      const idx = updatedOptions.findIndex((opt) => opt.id === optId);
      if (idx !== -1) updatedOptions[idx].isCorrect = true;
    }
    updateQuestion(qId, { options: updatedOptions });
  };

  const deleteOption = (qId, optId) => {
    const q = formData.questions.find((x) => x.id === qId);
    if (!q) return;
    updateQuestion(qId, { options: q.options.filter((opt) => opt.id !== optId) });
  };

  // ================= IMAGE ATTACHMENTS =================
  const handleImageAttachmentUpload = async (qId, files) => {
    if (!files || files.length === 0) return;
    const q = formData.questions.find((x) => x.id === qId);
    if (!q) return;

    setSaving(true);
    try {
      const file = files[0];
      const form = new FormData();
      form.append("file", file);
      
      const res = await fetch("/api/upload", {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to upload image.");
      }

      const data = await res.json();
      updateQuestion(qId, { images: [...q.images, data.url] });
      setSuccess("Attachment uploaded successfully.");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error(err);
      setError("Attachment upload failed: " + err.message);
      setTimeout(() => setError(""), 4000);
    } finally {
      setSaving(false);
    }
  };

  const removeAttachment = (qId, imgUrl) => {
    const q = formData.questions.find((x) => x.id === qId);
    if (!q) return;
    updateQuestion(qId, { images: q.images.filter((img) => img !== imgUrl) });
  };

  // ================= FORM SUBMISSION & AUTOSAVE =================
  const saveExercise = async (statusOverride = null) => {
    setError("");
    setSuccess("");
    setSaving(true);

    const finalStatus = statusOverride || formData.status;
    const submissionData = {
      ...formData,
      status: finalStatus,
    };

    try {
      const endpoint = isEdit ? `/api/exercises/${exerciseId}` : "/api/exercises";
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submissionData),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess(`Exercise ${isEdit ? "updated" : "created"} successfully.`);
        setIsDirty(false);
        setAutosavingStatus("Saved");
        
        if (!isEdit) {
          // Redirect to edit page
          router.push(`/admin/exercises/edit/${result.data._id}`);
        } else {
          setFormData(result.data || submissionData);
          setTimeout(() => setSuccess(""), 3000);
        }
      } else {
        setError(result.error || "Failed to save exercise.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error occurred while saving.");
    } finally {
      setSaving(false);
    }
  };

  // Autosave engine trigger
  useEffect(() => {
    if (!isDirty || saving) return;

    setAutosavingStatus("Saving...");
    const timer = setTimeout(async () => {
      // Trigger autosave only for existing drafts or new forms (saves draft to DB)
      if (isEdit && exerciseId) {
        try {
          const res = await fetch(`/api/exercises/${exerciseId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...formData, status: "Draft" }), // Autosave always saves as draft
          });
          if (res.ok) {
            setAutosavingStatus("Draft Updated");
            setIsDirty(false);
            setTimeout(() => setAutosavingStatus("Saved"), 3000);
          }
        } catch (e) {
          console.warn("Autosave failed:", e);
          setAutosavingStatus("Saved");
        }
      }
    }, 10000); // 10 seconds debounce

    return () => clearTimeout(timer);
  }, [formData, isDirty, isEdit, exerciseId, saving]);

  if (loading) {
    return (
      <div className="flex height-[400px] flex-col items-center justify-center gap-4 text-[var(--text-muted)] py-12">
        <Loader2 size={32} className="animate-spin text-blue-600" />
        <span className="text-sm font-semibold">Loading exercise details...</span>
      </div>
    );
  }

  return (
    <div className="w-full font-sans select-none relative transition-colors duration-300">
      {/* Top Banner Alert System */}
      {success && (
        <div className="fixed top-4 right-4 z-[9999] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400 backdrop-blur-md">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="fixed top-4 right-4 z-[9999] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 backdrop-blur-md">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Editor Main Header Panel */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[var(--border-color)] pb-6 mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/admin/exercises")}
            className="p-2 border border-[var(--border-color)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] rounded-xl cursor-pointer transition-all"
            title="Go Back"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
              {isEdit ? "Modify Exercise Solutions" : "Create Exercise Solutions"}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5 flex items-center gap-1.5">
              <span className={`inline-block w-2 h-2 rounded-full ${isDirty ? "bg-amber-500" : "bg-emerald-500 animate-pulse"}`}></span>
              {autosavingStatus === "Saving..." ? "Autosaving to drafts..." :
               autosavingStatus === "Draft Updated" ? "Draft autosaved successfully." :
               isDirty ? "Unsaved edits in CMS..." : "All changes fully saved"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Toggle Student Preview */}
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className={`px-4 py-2 text-xs font-bold border rounded-xl flex items-center gap-1.5 cursor-pointer transition-all ${
              previewMode
                ? "bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-950/40 dark:border-blue-900/40 dark:text-blue-400"
                : "border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            <Eye size={15} />
            <span>{previewMode ? "Editor Mode" : "Student Preview"}</span>
          </button>

          {/* Quick Save Draft button */}
          <button
            onClick={() => saveExercise("Draft")}
            disabled={saving}
            className="px-4 py-2 border border-[var(--border-color)] hover:bg-[var(--bg-hover)] disabled:opacity-40 text-[var(--text-primary)] text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>Save Draft</span>
          </button>

          {/* Main Publish solution button */}
          <button
            onClick={() => saveExercise("Published")}
            disabled={saving}
            className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 hover:shadow-md hover:shadow-blue-500/20 active:scale-95 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
            <span>Publish Solution</span>
          </button>
        </div>
      </div>

      {previewMode ? (
        // ================= STUDENT PREVIEW DRAWER =================
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 md:p-8 rounded-3xl shadow-sm space-y-8 select-text">
          <div className="border-b border-[var(--border-color)] pb-6">
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="px-2.5 py-0.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-100/50 text-blue-600 dark:text-blue-400 rounded-md text-[10px] font-extrabold uppercase tracking-wider">{formData.board}</span>
              <span className="px-2.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100/50 text-indigo-600 dark:text-indigo-400 rounded-md text-[10px] font-extrabold uppercase tracking-wider">{formData.book}</span>
              <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 border border-[var(--border-color)] text-[var(--text-secondary)] rounded-md text-[10px] font-extrabold uppercase tracking-wider">Exercise {formData.exerciseNumber}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] leading-tight">{formData.title}</h2>
            {formData.description && (
              <p className="text-xs text-[var(--text-secondary)] mt-2 font-semibold italic">{formData.description}</p>
            )}
          </div>

          {formData.questions.length === 0 ? (
            <div className="text-center py-12 text-[var(--text-muted)]">
              <BookOpen size={48} className="mx-auto text-[var(--border-color)] mb-3" />
              <p className="text-xs">No questions built in this exercise yet.</p>
            </div>
          ) : (
            <div className="space-y-10 divide-y divide-[var(--border-color)]">
              {formData.questions.map((q, idx) => (
                <div key={q.id} className={`${idx > 0 ? "pt-10" : ""} space-y-6`}>
                  
                  {/* Question Title banner */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white text-xs font-black select-none">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-black text-[var(--text-primary)]">
                        Question {q.questionNumber || (idx + 1)}
                      </span>
                      <span className={`px-2 py-0.5 border text-[9px] font-extrabold uppercase rounded-full ${
                        q.difficulty === "Easy" ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-100/50" :
                        q.difficulty === "Hard" ? "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border-red-100/50" :
                        "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-100/50"
                      }`}>
                        {q.difficulty}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-[var(--text-secondary)] font-extrabold uppercase tracking-wide">
                      <span className="flex items-center gap-1"><FileText size={11} /> {q.marks} Marks</span>
                      <span className="flex items-center gap-1"><Clock size={11} /> {q.estimatedTime} Mins</span>
                    </div>
                  </div>

                  {/* Question Text block */}
                  <div className="space-y-4">
                    <div className="bg-slate-50/50 dark:bg-slate-900/10 p-5 rounded-2xl border border-[var(--border-color)]">
                      <div className="text-xs text-[var(--text-muted)] font-extrabold uppercase mb-2 select-none tracking-wider">Question Body</div>
                      <LatexRenderer html={q.questionText || "<p className='text-red-500 font-semibold'>Question body is empty...</p>"} />
                    </div>

                    {/* Question image attachments */}
                    {q.images && q.images.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {q.images.map((imgUrl, i) => (
                          <div key={i} className="aspect-video relative rounded-xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-primary)]">
                            <img src={imgUrl} className="w-full h-full object-contain" alt="Question attachment" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* MCQ Options Display */}
                  {q.questionType === "MCQ" && q.options && q.options.length > 0 && (
                    <div className="space-y-2 max-w-xl pl-2">
                      <div className="text-[10px] text-[var(--text-muted)] font-extrabold uppercase tracking-wider mb-2 select-none">Options</div>
                      <div className="grid grid-cols-1 gap-2.5">
                        {q.options.map((opt, oIdx) => (
                          <div
                            key={opt.id}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border font-bold text-xs select-none transition-all ${
                              opt.isCorrect
                                ? "bg-emerald-50/40 border-emerald-200 text-emerald-600 dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-400"
                                : "border-[var(--border-color)] text-[var(--text-primary)]"
                            }`}
                          >
                            <span className={`w-5 h-5 flex items-center justify-center rounded-full text-[9px] font-black border uppercase ${
                              opt.isCorrect ? "bg-emerald-500 border-emerald-400 text-white" : "border-[var(--border-color)] bg-[var(--bg-primary)]"
                            }`}>
                              {String.fromCharCode(65 + oIdx)}
                            </span>
                            <div className="flex-grow select-text">
                              <LatexRenderer html={opt.text} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Answer Text block */}
                  <div className="bg-emerald-50/20 dark:bg-emerald-950/10 p-5 rounded-2xl border border-emerald-100/50 dark:border-emerald-900/10 space-y-3">
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-extrabold uppercase tracking-wider select-none">Solution Answer</div>
                    <LatexRenderer html={q.answerText || "<p className='text-red-500 font-semibold'>Answer details are empty...</p>"} />
                  </div>

                  {/* Explanation Text block */}
                  {q.explanationText && (
                    <div className="bg-blue-50/20 dark:bg-blue-950/10 p-5 rounded-2xl border border-blue-100/50 dark:border-blue-900/10 space-y-3">
                      <div className="text-xs text-blue-600 dark:text-blue-400 font-extrabold uppercase tracking-wider select-none">Explanation / Notes</div>
                      <LatexRenderer html={q.explanationText} />
                    </div>
                  )}

                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        // ================= EDITOR CONTENT MODE =================
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          
          {/* Left Core forms pane */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* 1. BASIC INFORMATION SECTION */}
            <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 md:p-6 rounded-2xl shadow-sm space-y-4">
              <h3 className="font-extrabold text-sm text-[var(--text-primary)] border-b border-[var(--border-color)] pb-3 mb-2 flex items-center gap-1.5 uppercase tracking-wider">
                <FileText size={16} className="text-blue-500" />
                <span>Basic Information</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="form-group flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Class/Grade</label>
                  <select
                    name="classId"
                    value={formData.classId}
                    onChange={handleInputChange}
                    className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all cursor-pointer"
                  >
                    <option value="">Select Grade...</option>
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Subject</label>
                  <select
                    name="subjectId"
                    value={formData.subjectId}
                    onChange={handleInputChange}
                    disabled={!formData.classId}
                    className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all cursor-pointer disabled:opacity-40"
                  >
                    <option value="">Select Subject...</option>
                    {filteredSubjects.map((s) => (
                      <option key={s._id} value={s._id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Chapter</label>
                  <select
                    name="chapterId"
                    value={formData.chapterId}
                    onChange={handleInputChange}
                    disabled={!formData.subjectId}
                    className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all cursor-pointer disabled:opacity-40"
                  >
                    <option value="">Select Chapter...</option>
                    {filteredChapters.map((ch) => (
                      <option key={ch._id} value={ch._id}>{ch.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="form-group flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Academic Board</label>
                  <input
                    type="text"
                    name="board"
                    value={formData.board}
                    onChange={handleInputChange}
                    placeholder="e.g. CBSE, ICSE"
                    className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder-[var(--text-muted)]"
                  />
                </div>

                <div className="form-group flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Textbook/Publisher</label>
                  <input
                    type="text"
                    name="book"
                    value={formData.book}
                    onChange={handleInputChange}
                    placeholder="e.g. NCERT, RD Sharma"
                    className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder-[var(--text-muted)]"
                  />
                </div>

                <div className="form-group flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Exercise Number</label>
                  <input
                    type="text"
                    name="exerciseNumber"
                    value={formData.exerciseNumber}
                    onChange={handleInputChange}
                    onBlur={handleTitleBlur}
                    placeholder="e.g. 1.2, Chapter Test"
                    className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder-[var(--text-muted)]"
                  />
                </div>
              </div>

              <div className="form-group flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[var(--text-secondary)]">Exercise Title</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  onBlur={handleTitleBlur}
                  placeholder="e.g. NCERT Solutions for Chapter 1 Exercise 1.2"
                  className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder-[var(--text-muted)]"
                />
              </div>

              <div className="form-group flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[var(--text-secondary)]">Brief Description (Optional)</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={2}
                  placeholder="Provide an overview of the exercise concept, topics covered, or test weights..."
                  className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all placeholder-[var(--text-muted)]"
                />
              </div>
            </div>

            {/* 2. QUESTION BUILDER SECTION */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[var(--text-primary)]">Question Cards ({formData.questions.length})</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Drag handles on cards to rearrange order or duplicate for speed.</p>
                </div>
                <button
                  type="button"
                  onClick={addQuestion}
                  className="px-3.5 py-2 bg-blue-600 text-white hover:bg-blue-700 hover:shadow-sm hover:shadow-blue-500/10 active:scale-95 transition-all text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus size={14} />
                  <span>Add Question</span>
                </button>
              </div>

              {formData.questions.length === 0 ? (
                // Empty Questions State
                <div className="bg-[var(--bg-secondary)] border-2 border-dashed border-[var(--border-color)] p-12 text-center rounded-2xl flex flex-col items-center justify-center gap-4 max-w-sm mx-auto shadow-inner">
                  <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-900/60 border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)]">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xs text-[var(--text-primary)] uppercase tracking-wider">No Questions Added</h4>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">Click 'Add Question' above to create MCQs, short answers, or numerical exercise cards.</p>
                  </div>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="px-3.5 py-1.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-100 text-blue-600 dark:text-blue-400 font-bold rounded-xl text-xs cursor-pointer hover:bg-blue-100/50"
                  >
                    Add First Question
                  </button>
                </div>
              ) : (
                // Reorderable Question List cards
                <div className="space-y-4">
                  {formData.questions.map((q, index) => {
                    const isExpanded = !!expandedQuestions[q.id];
                    return (
                      <div
                        key={q.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, index)}
                        onDragOver={(e) => handleDragOver(e, index)}
                        onDragEnd={handleDragEnd}
                        className={`bg-[var(--bg-secondary)] border rounded-2xl overflow-hidden shadow-xs group transition-all duration-300 ${
                          isExpanded ? "border-blue-500/20 shadow-md ring-2 ring-blue-500/5" : "border-[var(--border-color)] hover:border-slate-300 dark:hover:border-slate-800"
                        }`}
                      >
                        {/* CARD HEADER ROW (collapsible toggling & drag handle) */}
                        <div className="flex items-center justify-between px-4 py-3 bg-slate-50/50 dark:bg-slate-900/10 border-b border-[var(--border-color)] select-none">
                          <div className="flex items-center gap-3">
                            {/* Drag handle */}
                            <div className="text-[var(--text-muted)] cursor-move p-1 hover:text-[var(--text-primary)] transition-all">
                              <Move size={14} />
                            </div>
                            
                            <button
                              type="button"
                              onClick={() => toggleExpand(q.id)}
                              className="flex items-center gap-1.5 cursor-pointer text-left focus:outline-none"
                            >
                              <span className="w-5.5 h-5.5 flex items-center justify-center rounded-lg bg-blue-50 border border-blue-100 dark:bg-blue-950/40 dark:border-blue-900/30 text-blue-600 dark:text-blue-400 font-black text-[10px]">
                                {index + 1}
                              </span>
                              <span className="font-bold text-xs text-[var(--text-primary)]">
                                Question {q.questionNumber || (index + 1)}
                              </span>
                              <span className="px-2 py-0.5 border text-[9px] font-extrabold uppercase rounded-full bg-slate-100 dark:bg-slate-800 text-[var(--text-secondary)] border-[var(--border-color)]">
                                {q.questionType}
                              </span>
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Quick Stats Summary badges when collapsed */}
                            {!isExpanded && (
                              <div className="hidden sm:flex items-center gap-2.5 text-[10px] text-[var(--text-muted)] font-extrabold uppercase tracking-wide mr-2">
                                <span className="flex items-center gap-1"><Award size={11} /> {q.marks} Marks</span>
                                <span className={`px-2 py-0.5 rounded text-[8px] ${
                                  q.difficulty === "Easy" ? "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20" :
                                  q.difficulty === "Hard" ? "text-red-500 bg-red-50 dark:bg-red-950/20" :
                                  "text-amber-500 bg-amber-50 dark:bg-amber-950/20"
                                }`}>{q.difficulty}</span>
                              </div>
                            )}

                            {/* Actions */}
                            <button
                              type="button"
                              onClick={() => duplicateQuestion(q)}
                              className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-[var(--text-secondary)] hover:text-blue-600 rounded-lg cursor-pointer"
                              title="Duplicate Question"
                            >
                              <Copy size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteQuestion(q.id)}
                              className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 text-[var(--text-secondary)] hover:text-red-500 rounded-lg cursor-pointer"
                              title="Delete Question"
                            >
                              <Trash2 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleExpand(q.id)}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-[var(--text-secondary)] rounded-lg cursor-pointer"
                            >
                              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>
                          </div>
                        </div>

                        {/* CARD EXPANDED BODY PANEL */}
                        {isExpanded && (
                          <div className="p-4 md:p-6 space-y-6">
                            
                            {/* Question details top controls row */}
                            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 border-b border-[var(--border-color)] pb-5 select-none">
                              <div className="form-group flex flex-col gap-1">
                                <label className="text-[10px] font-extrabold uppercase text-[var(--text-secondary)] tracking-wider">Number</label>
                                <input
                                  type="text"
                                  value={q.questionNumber}
                                  onChange={(e) => updateQuestion(q.id, { questionNumber: e.target.value })}
                                  placeholder="e.g. Q1"
                                  className="w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg px-2.5 py-1.5 text-xs outline-none font-semibold focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600"
                                />
                              </div>

                              <div className="form-group flex flex-col gap-1 sm:col-span-2">
                                <label className="text-[10px] font-extrabold uppercase text-[var(--text-secondary)] tracking-wider">Question Type</label>
                                <select
                                  value={q.questionType}
                                  onChange={(e) => updateQuestion(q.id, { questionType: e.target.value })}
                                  className="w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg px-2.5 py-1.5 text-xs outline-none cursor-pointer focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600"
                                >
                                  <option value="MCQ">MCQ (Single Correct)</option>
                                  <option value="Short Answer">Short Answer</option>
                                  <option value="Long Answer">Long Answer</option>
                                  <option value="Numerical">Numerical/Numeric Answer</option>
                                  <option value="Assertion Reason">Assertion Reason</option>
                                  <option value="Fill in Blank">Fill in the Blank</option>
                                  <option value="True False">True / False</option>
                                </select>
                              </div>

                              <div className="form-group flex flex-col gap-1">
                                <label className="text-[10px] font-extrabold uppercase text-[var(--text-secondary)] tracking-wider">Marks/Weight</label>
                                <input
                                  type="number"
                                  value={q.marks}
                                  onChange={(e) => updateQuestion(q.id, { marks: parseInt(e.target.value, 10) })}
                                  className="w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600"
                                />
                              </div>

                              <div className="form-group flex flex-col gap-1">
                                <label className="text-[10px] font-extrabold uppercase text-[var(--text-secondary)] tracking-wider">Est. Time (Mins)</label>
                                <input
                                  type="number"
                                  value={q.estimatedTime}
                                  onChange={(e) => updateQuestion(q.id, { estimatedTime: parseInt(e.target.value, 10) })}
                                  className="w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600"
                                />
                              </div>
                            </div>

                            {/* SECTION A: QUESTION TEXT */}
                            <div className="space-y-3">
                              <label className="text-xs font-bold text-[var(--text-primary)] block">Question Content (Text / Equations)</label>
                              <QuestionEditor
                                value={q.questionText}
                                onChange={(val) => updateQuestion(q.id, { questionText: val })}
                                placeholder="State the question formula, mathematical theorem, or biology concept..."
                              />
                              
                              {/* Inline Latex Preview */}
                              {q.questionText && (
                                <div className="mt-2.5 bg-slate-50/50 dark:bg-slate-900/10 p-4 rounded-xl border border-[var(--border-color)] shadow-inner">
                                  <div className="text-[9px] text-[var(--text-muted)] font-extrabold uppercase select-none mb-1.5 tracking-wider">Question LaTeX Render Preview</div>
                                  <LatexRenderer html={q.questionText} />
                                </div>
                              )}
                            </div>

                            {/* SECTION B: MCQ OPTIONS EDITOR (IF MCQ) */}
                            {q.questionType === "MCQ" && (
                              <div className="space-y-4 border-t border-[var(--border-color)] pt-5">
                                <div className="flex items-center justify-between select-none">
                                  <label className="text-xs font-bold text-[var(--text-primary)] block">Multiple Choice Options</label>
                                  <button
                                    type="button"
                                    onClick={() => addOption(q.id)}
                                    className="px-2.5 py-1 border border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400 hover:bg-blue-50/30 text-[10px] font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                                  >
                                    <Plus size={11} />
                                    <span>Add Option</span>
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 gap-3">
                                  {q.options && q.options.map((opt, oIdx) => (
                                    <div
                                      key={opt.id}
                                      className={`flex items-start gap-2.5 p-3 rounded-xl border transition-all ${
                                        opt.isCorrect
                                          ? "bg-emerald-50/20 border-emerald-200"
                                          : "border-[var(--border-color)] bg-[var(--bg-primary)]/50"
                                      }`}
                                    >
                                      {/* Correct indicator checkbox */}
                                      <input
                                        type="checkbox"
                                        checked={opt.isCorrect}
                                        onChange={(e) => updateOption(q.id, opt.id, { isCorrect: e.target.checked })}
                                        className="mt-1 cursor-pointer rounded border-[var(--border-color)] text-emerald-600 focus:ring-emerald-500/30 w-4 h-4"
                                        title="Mark as correct answer"
                                      />
                                      
                                      <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-color)] text-[10px] font-bold select-none shrink-0 mt-0.5">
                                        {String.fromCharCode(65 + oIdx)}
                                      </div>

                                      {/* Rich Text Editor for option text */}
                                      <div className="flex-grow">
                                        <input
                                          type="text"
                                          value={opt.text}
                                          onChange={(e) => updateOption(q.id, opt.id, { text: e.target.value })}
                                          placeholder="Type option details or formulas like $x=y$..."
                                          className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg px-2.5 py-1 text-xs outline-none focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600 font-semibold"
                                        />
                                        {opt.text && (
                                          <div className="mt-1.5 px-2 py-1 bg-[var(--bg-secondary)] rounded border border-dashed border-[var(--border-color)] text-[10px]">
                                            <LatexRenderer html={opt.text} />
                                          </div>
                                        )}
                                      </div>

                                      {/* Delete option */}
                                      <button
                                        type="button"
                                        onClick={() => deleteOption(q.id, opt.id)}
                                        className="p-1 hover:bg-red-50 text-[var(--text-secondary)] hover:text-red-500 rounded cursor-pointer mt-0.5"
                                        title="Delete Option"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* SECTION C: ANSWER SOLUTION */}
                            <div className="space-y-3 border-t border-[var(--border-color)] pt-5">
                              <label className="text-xs font-bold text-[var(--text-primary)] block">Step-by-Step Answer / Highlighted Final Answer</label>
                              <QuestionEditor
                                value={q.answerText}
                                onChange={(val) => updateQuestion(q.id, { answerText: val })}
                                placeholder="Explain the calculation sequence, step-by-step logic, or correct final solution..."
                              />
                              {q.answerText && (
                                <div className="mt-2.5 bg-emerald-50/10 dark:bg-emerald-950/10 p-4 rounded-xl border border-emerald-100/50 dark:border-emerald-900/10 shadow-inner">
                                  <div className="text-[9px] text-[var(--text-muted)] font-extrabold uppercase select-none mb-1.5 tracking-wider">Answer Render Preview</div>
                                  <LatexRenderer html={q.answerText} />
                                </div>
                              )}
                            </div>

                            {/* SECTION D: EXPLANATION NOTES */}
                            <div className="space-y-3 border-t border-[var(--border-color)] pt-5">
                              <label className="text-xs font-bold text-[var(--text-primary)] block">Explanation & Student Tips (Concept notes, exam alerts)</label>
                              <QuestionEditor
                                value={q.explanationText}
                                onChange={(val) => updateQuestion(q.id, { explanationText: val })}
                                placeholder="State common mistakes, formulas to remember, or key scoring tips..."
                              />
                              {q.explanationText && (
                                <div className="mt-2.5 bg-blue-50/10 dark:bg-blue-950/10 p-4 rounded-xl border border-blue-100/50 dark:border-blue-900/10 shadow-inner">
                                  <div className="text-[9px] text-[var(--text-muted)] font-extrabold uppercase select-none mb-1.5 tracking-wider">Explanation Render Preview</div>
                                  <LatexRenderer html={q.explanationText} />
                                </div>
                              )}
                            </div>

                            {/* SECTION E: ATTACHMENTS (IMAGE FILE DROPS) */}
                            <div className="space-y-3 border-t border-[var(--border-color)] pt-5">
                              <label className="text-xs font-bold text-[var(--text-primary)] block select-none">Attachments & Cloudinary Asset Previews</label>
                              
                              {/* Drag & Drop uploader area */}
                              <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  handleImageAttachmentUpload(q.id, e.dataTransfer.files);
                                }}
                                onClick={() => {
                                  const fileInput = document.createElement("input");
                                  fileInput.type = "file";
                                  fileInput.accept = "image/*";
                                  fileInput.onchange = (e) => handleImageAttachmentUpload(q.id, e.target.files);
                                  fileInput.click();
                                }}
                                className="border-2 border-dashed border-[var(--border-color)] hover:border-blue-500/50 bg-[var(--bg-primary)]/40 p-6 text-center rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/10 transition-all select-none"
                              >
                                <ImageIcon size={20} className="mx-auto text-[var(--text-muted)] mb-2" />
                                <span className="text-[11px] text-[var(--text-secondary)] font-bold block">Drag & Drop image files here or click to browse</span>
                                <span className="text-[9px] text-[var(--text-muted)] mt-1 block">Supported: PNG, JPEG, GIF. Saved straight to Cloudinary.</span>
                              </div>

                              {/* Uploaded attachments list */}
                              {q.images && q.images.length > 0 && (
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                                  {q.images.map((imgUrl, iIdx) => (
                                    <div key={iIdx} className="aspect-video border border-[var(--border-color)] bg-[var(--bg-primary)] rounded-lg relative overflow-hidden group">
                                      <img src={imgUrl} className="w-full h-full object-contain" alt="" />
                                      {/* Remove overlay */}
                                      <button
                                        type="button"
                                        onClick={() => removeAttachment(q.id, imgUrl)}
                                        className="absolute top-1.5 right-1.5 bg-red-600 text-white rounded-md p-1 opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow-sm hover:bg-red-700"
                                        title="Remove Image"
                                      >
                                        <Trash2 size={11} />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Sticky Settings Sidebar */}
          <div className="sticky top-6 space-y-6">
            
            {/* Settings Card */}
            <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 rounded-2xl shadow-sm space-y-4">
              <h3 className="font-extrabold text-sm text-[var(--text-primary)] border-b border-[var(--border-color)] pb-3 mb-2 flex items-center gap-1.5 uppercase tracking-wider select-none">
                <Settings size={15} className="text-blue-500" />
                <span>Publish Settings</span>
              </h3>

              <div className="form-group flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold uppercase text-[var(--text-secondary)] tracking-wider">Exercise Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-xs outline-none cursor-pointer focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600 font-bold"
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>
              </div>

              <div className="form-group flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold uppercase text-[var(--text-secondary)] tracking-wider">SEO URL Slug</label>
                <input
                  type="text"
                  name="seoSlug"
                  value={formData.seoSlug}
                  onChange={handleInputChange}
                  placeholder="e.g. ncert-math-class10-ex1-2"
                  className="w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-blue-600/20 focus:border-blue-600 font-mono"
                />
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-color)] pt-3.5 select-none">
                <div className="space-y-0.5">
                  <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1">
                    <Sparkles size={13} className="text-amber-500" />
                    <span>Featured</span>
                  </label>
                  <p className="text-[9px] text-[var(--text-muted)] font-semibold">Highlight on student dashboards</p>
                </div>
                <input
                  type="checkbox"
                  name="featured"
                  checked={formData.featured}
                  onChange={handleInputChange}
                  className="cursor-pointer rounded border-[var(--border-color)] text-blue-600 focus:ring-blue-500/30 w-4.5 h-4.5 bg-[var(--bg-secondary)]"
                />
              </div>

              <div className="border-t border-[var(--border-color)] pt-4 select-none">
                <button
                  type="button"
                  onClick={() => saveExercise()}
                  disabled={saving}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/10 cursor-pointer active:scale-95 transition-all"
                >
                  {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                  <span>Save CMS Changes</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics Guide Box */}
            <div className="bg-slate-50/50 dark:bg-slate-900/10 border border-[var(--border-color)] p-4 rounded-2xl select-none">
              <h4 className="font-extrabold text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2.5">Exercise Statistics</h4>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-2 rounded-xl">
                  <span className="text-[10px] text-[var(--text-muted)] block font-extrabold uppercase">Questions</span>
                  <span className="text-lg font-black text-[var(--text-primary)] block mt-0.5">{formData.questions.length}</span>
                </div>
                <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-2 rounded-xl">
                  <span className="text-[10px] text-[var(--text-muted)] block font-extrabold uppercase">Total Marks</span>
                  <span className="text-lg font-black text-[var(--text-primary)] block mt-0.5">
                    {formData.questions.reduce((sum, q) => sum + (q.marks || 0), 0)}
                  </span>
                </div>
              </div>
              <div className="mt-3 bg-[var(--bg-secondary)] border border-[var(--border-color)] p-2 rounded-xl text-center">
                <span className="text-[10px] text-[var(--text-muted)] block font-extrabold uppercase">Est. Completion Time</span>
                <span className="text-xs font-black text-[var(--text-primary)] block mt-0.5">
                  {formData.questions.reduce((sum, q) => sum + (q.estimatedTime || 0), 0)} Minutes
                </span>
              </div>
            </div>

          </div>

        </div>
      )}
    </div>
  );
}
