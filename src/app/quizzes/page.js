"use client";

import { useState, useEffect } from "react";

export default function QuizzesPage() {
  // Tabs: 'mock', 'quiz', 'pyp'
  const [activeTab, setActiveTab] = useState("mock");
  const [allPapers, setAllPapers] = useState({ mock: [], quiz: [], pyp: [] });
  const [selectedExamId, setSelectedExamId] = useState("All");
  const [exams, setExams] = useState([]);
  const [structure, setStructure] = useState({ classes: [], subjects: [], chapters: [] });
  
  // Academic Explorer states
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [selectedChapterId, setSelectedChapterId] = useState(null);
  const [viewMode, setViewMode] = useState("explorer"); // "explorer" or "flat"
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // General Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPaper, setEditingPaper] = useState(null); // null = add
  const [formTitle, setFormTitle] = useState("");
  const [formTimer, setFormTimer] = useState(60);
  const [formExamId, setFormExamId] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formStatus, setFormStatus] = useState("Draft");
  const [formPremium, setFormPremium] = useState(false);
  const [formClassId, setFormClassId] = useState("");
  const [formSubjectId, setFormSubjectId] = useState("");
  const [formChapterId, setFormChapterId] = useState("");

  // Questions Modal State
  const [isQuestionsModalOpen, setIsQuestionsModalOpen] = useState(false);
  const [managingPaper, setManagingPaper] = useState(null);
  const [sections, setSections] = useState([]);
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [editorMode, setEditorMode] = useState("visual"); // "visual" or "json"
  const [jsonString, setJsonString] = useState("");

  useEffect(() => {
    fetchExamsAndStructure();
    fetchAllPapers();
  }, []);

  const fetchExamsAndStructure = async () => {
    try {
      const examRes = await fetch("/api/exams");
      if (examRes.ok) {
        const result = await examRes.json();
        setExams(result.data || []);
      }

      const structRes = await fetch("/api/structure");
      if (structRes.ok) {
        const result = await structRes.json();
        setStructure({
          classes: result.classes || [],
          subjects: result.subjects || [],
          chapters: result.chapters || [],
        });
      }
    } catch (err) {
      console.error("Failed to load setup filters:", err);
    }
  };

  const fetchAllPapers = async () => {
    setLoading(true);
    setError("");
    try {
      const [mockRes, quizRes, pypRes] = await Promise.all([
        fetch("/api/quizzes?type=mock"),
        fetch("/api/quizzes?type=quiz"),
        fetch("/api/quizzes?type=pyp"),
      ]);

      if (mockRes.ok && quizRes.ok && pypRes.ok) {
        const mockData = await mockRes.json();
        const quizData = await quizRes.json();
        const pypData = await pypRes.json();

        setAllPapers({
          mock: mockData.data || [],
          quiz: quizData.data || [],
          pyp: pypData.data || [],
        });
      } else {
        setError("Failed to fetch test papers.");
      }
    } catch (err) {
      console.error(err);
      setError("Database connection error.");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingPaper(null);
    setFormTitle("");
    setFormTimer(60);
    setFormExamId(selectedExamId !== "All" ? selectedExamId : "");
    setFormDescription("");
    setFormStatus("Draft");
    setFormPremium(false);
    setFormClassId("");
    setFormSubjectId("");
    setFormChapterId("");
    setIsEditModalOpen(true);
  };

  const openEditModal = (paper) => {
    setEditingPaper(paper);
    setFormTitle(paper.title || "");
    setFormTimer(paper.timerMinutes || 60);
    setFormExamId(paper.associatedExamId || "");
    setFormDescription(paper.description || "");
    setFormStatus(paper.status || "Draft");
    setFormPremium(!!paper.premium);
    setFormClassId(paper.classId || "");
    setFormSubjectId(paper.subjectId || "");
    setFormChapterId(paper.chapterId || "");
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingPaper(null);
  };

  const handleGeneralSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formTitle) {
      setError("Title is required.");
      return;
    }

    const selectedExam = exams.find((ex) => ex._id === formExamId);

    const payload = {
      title: formTitle,
      timerMinutes: Number(formTimer),
      associatedExamId: formExamId || null,
      associatedExamName: selectedExam ? selectedExam.name : "",
      status: formStatus,
    };

    payload.classId = formClassId || null;
    payload.subjectId = formSubjectId || null;
    payload.chapterId = formChapterId || null;

    if (activeTab === "quiz") {
      payload.description = formDescription;
      payload.premium = formPremium;
    }

    try {
      let res;
      if (editingPaper) {
        res = await fetch(`/api/quizzes?type=${activeTab}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingPaper._id, ...payload }),
        });
      } else {
        res = await fetch(`/api/quizzes?type=${activeTab}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess(editingPaper ? "Paper configurations saved!" : "New test paper created!");
        fetchAllPapers();
        closeEditModal();
        setTimeout(() => setSuccess(""), 4000);
      } else {
        setError(result.error || "Failed to save paper configs.");
      }
    } catch (err) {
      console.error(err);
      setError("Network request failed.");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this test paper? All questions inside will be permanently deleted!")) return;

    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/quizzes?type=${activeTab}&id=${id}`, {
        method: "DELETE",
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess("Test paper removed.");
        fetchAllPapers();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to delete test.");
      }
    } catch (err) {
      console.error(err);
      setError("Network delete request failed.");
    }
  };

  // Open Questions Editor
  const openQuestionsModal = (paper) => {
    setManagingPaper(paper);
    const initialSections = paper.sections || [];
    setSections(initialSections);
    setJsonString(JSON.stringify(initialSections, null, 2));
    setActiveSectionIndex(0);
    setActiveQuestionIndex(0);
    setEditorMode("visual");
    setIsQuestionsModalOpen(true);
  };

  const closeQuestionsModal = () => {
    setIsQuestionsModalOpen(false);
    setManagingPaper(null);
  };

  // Sections management inside Questions Modal
  const addSection = () => {
    const newSection = {
      id: "sec_" + Date.now(),
      name: `Section ${sections.length + 1}`,
      questions: [],
    };
    const updated = [...sections, newSection];
    setSections(updated);
    setJsonString(JSON.stringify(updated, null, 2));
    setActiveSectionIndex(updated.length - 1);
    setActiveQuestionIndex(0);
  };

  const deleteSection = (index) => {
    const updated = sections.filter((_, i) => i !== index);
    setSections(updated);
    setJsonString(JSON.stringify(updated, null, 2));
    setActiveSectionIndex(Math.max(0, index - 1));
    setActiveQuestionIndex(0);
  };

  const renameSection = (index, newName) => {
    const updated = [...sections];
    updated[index].name = newName;
    setSections(updated);
    setJsonString(JSON.stringify(updated, null, 2));
  };

  // Questions management inside active section
  const addQuestion = () => {
    if (sections.length === 0) return;

    const newQuestion = {
      id: "q_" + Date.now(),
      text: "New Question Text",
      marks: 4,
      negativeMarks: 1,
      explanation: "",
      imageUrl: "",
      options: [
        { id: "opt_1_" + Date.now(), text: "Option A", isCorrect: true },
        { id: "opt_2_" + Date.now(), text: "Option B", isCorrect: false },
        { id: "opt_3_" + Date.now(), text: "Option C", isCorrect: false },
        { id: "opt_4_" + Date.now(), text: "Option D", isCorrect: false },
      ],
    };

    const updated = [...sections];
    updated[activeSectionIndex].questions = [...updated[activeSectionIndex].questions, newQuestion];
    setSections(updated);
    setJsonString(JSON.stringify(updated, null, 2));
    setActiveQuestionIndex(updated[activeSectionIndex].questions.length - 1);
  };

  const deleteQuestion = (qIndex) => {
    const updated = [...sections];
    updated[activeSectionIndex].questions = updated[activeSectionIndex].questions.filter((_, i) => i !== qIndex);
    setSections(updated);
    setJsonString(JSON.stringify(updated, null, 2));
    setActiveQuestionIndex(Math.max(0, qIndex - 1));
  };

  const updateActiveQuestion = (fields) => {
    const updated = [...sections];
    const q = updated[activeSectionIndex].questions[activeQuestionIndex];
    if (!q) return;

    updated[activeSectionIndex].questions[activeQuestionIndex] = { ...q, ...fields };
    setSections(updated);
    setJsonString(JSON.stringify(updated, null, 2));
  };

  const updateOptionText = (optIndex, text) => {
    const updated = [...sections];
    const q = updated[activeSectionIndex].questions[activeQuestionIndex];
    if (!q) return;

    q.options[optIndex].text = text;
    setSections(updated);
    setJsonString(JSON.stringify(updated, null, 2));
  };

  const selectCorrectOption = (optIndex) => {
    const updated = [...sections];
    const q = updated[activeSectionIndex].questions[activeQuestionIndex];
    if (!q) return;

    q.options.forEach((opt, idx) => {
      opt.isCorrect = idx === optIndex;
    });
    setSections(updated);
    setJsonString(JSON.stringify(updated, null, 2));
  };

  // Sync editor mode toggle
  const handleEditorModeChange = (mode) => {
    if (mode === "visual") {
      try {
        const parsed = JSON.parse(jsonString);
        setSections(parsed);
        setEditorMode("visual");
        setActiveSectionIndex(0);
        setActiveQuestionIndex(0);
      } catch (err) {
        alert("Invalid JSON format! Please resolve compilation errors before returning to Visual Mode.");
      }
    } else {
      setJsonString(JSON.stringify(sections, null, 2));
      setEditorMode("json");
    }
  };

  const handleSaveQuestions = async () => {
    let finalSections = sections;

    if (editorMode === "json") {
      try {
        finalSections = JSON.parse(jsonString);
      } catch (err) {
        alert("Invalid JSON! Please verify matching brackets and quotes before saving.");
        return;
      }
    }

    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/quizzes?type=${activeTab}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: managingPaper._id, sections: finalSections }),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess(`Successfully updated questions for "${managingPaper.title}"!`);
        fetchAllPapers();
        closeQuestionsModal();
        setTimeout(() => setSuccess(""), 4500);
      } else {
        setError(result.error || "Failed to update questions database.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to save questions due to connection error.");
    }
  };

  // Filter lists
  const filteredPapers = (allPapers[activeTab] || []).filter((paper) => {
    if (!paper) return false;
    const title = (paper.title || "").toLowerCase();
    const examId = paper.associatedExamId || "";
    const status = paper.status || "Draft";

    const matchesSearch = title.includes(searchTerm.toLowerCase());
    const matchesExam = selectedExamId === "All" || examId === selectedExamId;
    const matchesStatus = statusFilter === "All" || status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesExam && matchesStatus;
  });

  const getAcademicText = (paper) => {
    const classNode = structure.classes.find((c) => c._id === paper.classId);
    const subNode = structure.subjects.find((s) => s._id === paper.subjectId);
    const chNode = structure.chapters.find((ch) => ch._id === paper.chapterId);

    const parts = [];
    if (classNode) parts.push(classNode.name);
    if (subNode) parts.push(subNode.name);
    if (chNode) parts.push(chNode.name);

    return parts.join(" > ") || "—";
  };

  const countTotalQuestions = (paper) => {
    let count = 0;
    (paper.sections || []).forEach((sec) => {
      count += (sec.questions || []).length;
    });
    return count;
  };

  // Calculate total questions pool dynamically
  const totalQuestionsCount = ["mock", "quiz", "pyp"].reduce((total, type) => {
    return total + (allPapers[type] || []).reduce((paperTotal, paper) => {
      return paperTotal + (paper.sections || []).reduce((secTotal, sec) => {
        return secTotal + (sec.questions || []).length;
      }, 0);
    }, 0);
  }, 0);

  const totalPapersCount = allPapers.mock.length + allPapers.quiz.length + allPapers.pyp.length;

  return (
    <div>
      {/* Alert Banners */}
      {success && (
        <div className="alert alert-success" style={{ marginBottom: "20px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: "20px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{error}</span>
        </div>
      )}

      {/* Overview Metrics Cards */}
      <div className="stats-grid" style={{ marginBottom: "24px" }}>
        <div className="stat-card primary">
          <div className="stat-info">
            <span className="stat-label">Total Coaching Exams</span>
            <span className="stat-value">{exams.length}</span>
            <span className="stat-trend primary">Active Exam Categories</span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5v-15z"/></svg>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-info">
            <span className="stat-label">Total Test Papers</span>
            <span className="stat-value">{totalPapersCount}</span>
            <span className="stat-trend up">
              {allPapers.mock.length} Mocks • {allPapers.quiz.length} Quizzes • {allPapers.pyp.length} PYPs
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-info">
            <span className="stat-label">Total Questions Pool</span>
            <span className="stat-value">{totalQuestionsCount}</span>
            <span className="stat-trend warning">Across all papers & sections</span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
        </div>
      </div>

      {/* Exams Grid */}
      <h3 style={{ fontSize: "1.1rem", fontWeight: "600", marginBottom: "16px", color: "var(--text-primary)" }}>
        Select Coaching Exam Category
      </h3>
      <div className="stats-grid" style={{ marginBottom: "30px" }}>
        {/* All Exams Card */}
        <div 
          className={`stat-card ${selectedExamId === "All" ? "primary" : ""}`} 
          style={{ 
            cursor: "pointer", 
            border: selectedExamId === "All" ? "2px solid var(--primary)" : "1px solid var(--border-color)",
            boxShadow: selectedExamId === "All" ? "var(--shadow-md)" : "var(--shadow-sm)",
            transform: selectedExamId === "All" ? "translateY(-2px)" : "none"
          }}
          onClick={() => setSelectedExamId("All")}
        >
          <div className="stat-info">
            <span className="stat-label">Show All</span>
            <span className="stat-value">{totalPapersCount} Papers</span>
            <span className="stat-trend primary">Across all categories</span>
          </div>
          <div className="stat-icon-wrapper" style={{ backgroundColor: "var(--primary-glow)", color: "var(--primary)" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M8 12h8m-4-4v8"/></svg>
          </div>
        </div>

        {/* Dynamic Exam Cards */}
        {exams.map((ex) => {
          const mockCount = (allPapers.mock || []).filter((p) => p.associatedExamId === ex._id).length;
          const quizCount = (allPapers.quiz || []).filter((p) => p.associatedExamId === ex._id).length;
          const pypCount = (allPapers.pyp || []).filter((p) => p.associatedExamId === ex._id).length;
          const totalExamPapers = mockCount + quizCount + pypCount;

          const isSelected = selectedExamId === ex._id;
          
          let cardColor = "primary";
          if (ex.name.toLowerCase().includes("neet")) cardColor = "success";
          else if (ex.name.toLowerCase().includes("jee")) cardColor = "warning";
          else if (ex.name.toLowerCase().includes("board") || ex.name.toLowerCase().includes("class")) cardColor = "danger";

          return (
            <div 
              key={ex._id}
              className={`stat-card ${cardColor}`}
              style={{ 
                cursor: "pointer", 
                border: isSelected ? `2px solid var(--${cardColor === "success" ? "success" : cardColor === "warning" ? "warning" : cardColor === "danger" ? "danger" : "primary"})` : "1px solid var(--border-color)",
                boxShadow: isSelected ? "var(--shadow-md)" : "var(--shadow-sm)",
                transform: isSelected ? "translateY(-2px)" : "none"
              }}
              onClick={() => setSelectedExamId(ex._id)}
            >
              <div className="stat-info">
                <span className="stat-label">{ex.category || "Coaching Exam"}</span>
                <span className="stat-value" style={{ fontSize: "1.35rem" }}>{ex.name}</span>
                <span className={`stat-trend ${cardColor === "success" ? "up" : cardColor === "warning" ? "warning" : cardColor === "danger" ? "down" : "primary"}`}>
                  {mockCount} Mocks • {quizCount} Quizzes • {pypCount} PYPs
                </span>
              </div>
              <div className="stat-icon-wrapper">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tab Cards Selection */}
      <h3 style={{ fontSize: "1.1rem", fontWeight: "600", marginBottom: "16px", color: "var(--text-primary)" }}>
        Select Paper Type
      </h3>
      <div className="stats-grid" style={{ marginBottom: "24px" }}>
        {/* Mock Tests Card */}
        <div 
          className={`stat-card ${activeTab === "mock" ? "success" : ""}`}
          style={{ 
            cursor: "pointer", 
            border: activeTab === "mock" ? "2px solid var(--success)" : "1px solid var(--border-color)",
            backgroundColor: activeTab === "mock" ? "var(--bg-hover)" : "var(--bg-secondary)",
            transform: activeTab === "mock" ? "translateY(-2px)" : "none",
            boxShadow: activeTab === "mock" ? "var(--shadow-md)" : "var(--shadow-sm)"
          }}
          onClick={() => { setActiveTab("mock"); setSelectedClassId(null); setSelectedSubjectId(null); setSelectedChapterId(null); }}
        >
          <div className="stat-info">
            <span className="stat-label">Full Length Template</span>
            <span className="stat-value">{allPapers.mock.length} Mock Tests</span>
            <span className="stat-trend up">Timed exam practice</span>
          </div>
          <div className="stat-icon-wrapper" style={{ color: "var(--success)", backgroundColor: "var(--success-bg)" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
        </div>

        {/* Practice Tests Card */}
        <div 
          className={`stat-card ${activeTab === "quiz" ? "primary" : ""}`}
          style={{ 
            cursor: "pointer", 
            border: activeTab === "quiz" ? "2px solid var(--primary)" : "1px solid var(--border-color)",
            backgroundColor: activeTab === "quiz" ? "var(--bg-hover)" : "var(--bg-secondary)",
            transform: activeTab === "quiz" ? "translateY(-2px)" : "none",
            boxShadow: activeTab === "quiz" ? "var(--shadow-md)" : "var(--shadow-sm)"
          }}
          onClick={() => { setActiveTab("quiz"); setSelectedClassId(null); setSelectedSubjectId(null); setSelectedChapterId(null); }}
        >
          <div className="stat-info">
            <span className="stat-label">Topic Wise Test</span>
            <span className="stat-value">{allPapers.quiz.length} Practice Tests</span>
            <span className="stat-trend primary">Class & Chapter wise explorer</span>
          </div>
          <div className="stat-icon-wrapper" style={{ color: "var(--primary)", backgroundColor: "var(--primary-glow)" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          </div>
        </div>

        {/* PYP Card */}
        <div 
          className={`stat-card ${activeTab === "pyp" ? "warning" : ""}`}
          style={{ 
            cursor: "pointer", 
            border: activeTab === "pyp" ? "2px solid var(--warning)" : "1px solid var(--border-color)",
            backgroundColor: activeTab === "pyp" ? "var(--bg-hover)" : "var(--bg-secondary)",
            transform: activeTab === "pyp" ? "translateY(-2px)" : "none",
            boxShadow: activeTab === "pyp" ? "var(--shadow-md)" : "var(--shadow-sm)"
          }}
          onClick={() => { setActiveTab("pyp"); setSelectedClassId(null); setSelectedSubjectId(null); setSelectedChapterId(null); }}
        >
          <div className="stat-info">
            <span className="stat-label">Previous Year Paper</span>
            <span className="stat-value">{allPapers.pyp.length} PYP Papers</span>
            <span className="stat-trend warning">Actual board & competition papers</span>
          </div>
          <div className="stat-icon-wrapper" style={{ color: "var(--warning)", backgroundColor: "var(--warning-bg)" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
        </div>
      </div>

      {/* Explorer or Table View */}
      {viewMode === "explorer" && activeTab === "quiz" && (!selectedClassId || (selectedClassId !== "unassigned" && (!selectedSubjectId || !selectedChapterId))) ? (
        // Explorer drill down view
        <div style={{ padding: "24px", backgroundColor: "var(--bg-secondary)", borderRadius: "var(--border-radius-md)", border: "1px solid var(--border-color)", boxShadow: "var(--shadow-sm)", marginTop: "16px" }}>
          
          {/* Explorer Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-color)", paddingBottom: "16px", marginBottom: "20px" }}>
            <div>
              <h4 style={{ fontSize: "1.1rem", fontWeight: "600", color: "var(--text-primary)", margin: 0 }}>
                Practice Tests Academic Directory
              </h4>
              <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "4px" }}>
                Drill down by class, subject, and chapter to manage targeted questions.
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button 
                type="button" 
                className="btn btn-primary btn-sm"
                onClick={() => setViewMode("explorer")}
                style={{ padding: "6px 12px" }}
              >
                📂 Explorer View
              </button>
              <button 
                type="button" 
                className="btn btn-secondary btn-sm"
                onClick={() => setViewMode("flat")}
                style={{ padding: "6px 12px" }}
              >
                📋 List View
              </button>
            </div>
          </div>

          {/* Breadcrumbs Path */}
          <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "24px", fontSize: "0.95rem", color: "var(--text-secondary)", flexWrap: "wrap", backgroundColor: "var(--bg-primary)", padding: "10px 16px", borderRadius: "6px", border: "1px solid var(--border-color)" }}>
            <span 
              style={{ cursor: "pointer", fontWeight: !selectedClassId ? "600" : "normal", color: !selectedClassId ? "var(--primary)" : "inherit" }}
              onClick={() => { setSelectedClassId(null); setSelectedSubjectId(null); setSelectedChapterId(null); }}
            >
              📁 Classes
            </span>
            {selectedClassId && (
              <>
                <span>&gt;</span>
                <span 
                  style={{ cursor: "pointer", fontWeight: selectedClassId && !selectedSubjectId ? "600" : "normal", color: selectedClassId && !selectedSubjectId ? "var(--primary)" : "inherit" }}
                  onClick={() => { setSelectedSubjectId(null); setSelectedChapterId(null); }}
                >
                  {selectedClassId === "unassigned" ? "Unassigned Class" : structure.classes.find(c => c._id === selectedClassId)?.name || "Class"}
                </span>
              </>
            )}
            {selectedSubjectId && (
              <>
                <span>&gt;</span>
                <span 
                  style={{ cursor: "pointer", fontWeight: selectedSubjectId && !selectedChapterId ? "600" : "normal", color: selectedSubjectId && !selectedChapterId ? "var(--primary)" : "inherit" }}
                  onClick={() => { setSelectedChapterId(null); }}
                >
                  {structure.subjects.find(s => s._id === selectedSubjectId)?.name || "Subject"}
                </span>
              </>
            )}
          </div>

          {/* Explorer Drill-down Cards */}
          {!selectedClassId && (
            <div>
              <h5 style={{ fontSize: "0.95rem", fontWeight: "600", marginBottom: "16px", color: "var(--text-secondary)" }}>
                Select Target Class Level
              </h5>
              <div className="stats-grid">
                {structure.classes.map(c => {
                  const count = allPapers.quiz.filter(p => p.classId === c._id).length;
                  return (
                    <div 
                      key={c._id} 
                      className="stat-card primary" 
                      style={{ cursor: "pointer", transition: "transform 0.2s, box-shadow 0.2s" }}
                      onClick={() => setSelectedClassId(c._id)}
                    >
                      <div className="stat-info">
                        <span className="stat-label">Class Folder</span>
                        <span className="stat-value" style={{ fontSize: "1.3rem" }}>{c.name}</span>
                        <span className="stat-trend primary">{count} Practice Tests</span>
                      </div>
                      <div className="stat-icon-wrapper" style={{ color: "var(--primary)", backgroundColor: "var(--primary-glow)" }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                      </div>
                    </div>
                  );
                })}
                {/* Unassigned Card */}
                {(() => {
                  const unassignedCount = allPapers.quiz.filter(p => !p.classId).length;
                  if (unassignedCount === 0) return null;
                  return (
                    <div 
                      className="stat-card danger" 
                      style={{ cursor: "pointer", transition: "transform 0.2s, box-shadow 0.2s" }}
                      onClick={() => setSelectedClassId("unassigned")}
                    >
                      <div className="stat-info">
                        <span className="stat-label">Loose Quizzes</span>
                        <span className="stat-value" style={{ fontSize: "1.3rem" }}>Unassigned Class</span>
                        <span className="stat-trend down">{unassignedCount} Practice Tests</span>
                      </div>
                      <div className="stat-icon-wrapper" style={{ color: "var(--danger)", backgroundColor: "var(--danger-bg)" }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {selectedClassId && !selectedSubjectId && (() => {
            const selectedClass = structure.classes.find(c => c._id === selectedClassId);
            let classSubjects = [];
            if (selectedClass && selectedClass.associatedSubjectIds && selectedClass.associatedSubjectIds.length > 0) {
              classSubjects = structure.subjects.filter(s => selectedClass.associatedSubjectIds.includes(s._id));
            } else {
              classSubjects = structure.subjects;
            }

            return (
              <div>
                <h5 style={{ fontSize: "0.95rem", fontWeight: "600", marginBottom: "16px", color: "var(--text-secondary)" }}>
                  Select Subject inside {selectedClass?.name}
                </h5>
                {classSubjects.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-state-title">No Subjects Linked</span>
                    <p className="empty-state-desc">There are no subjects configured for this class level.</p>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedClassId(null)}>Back to Classes</button>
                  </div>
                ) : (
                  <div className="stats-grid">
                    {classSubjects.map(s => {
                      const count = allPapers.quiz.filter(p => p.classId === selectedClassId && p.subjectId === s._id).length;
                      return (
                        <div 
                          key={s._id} 
                          className="stat-card success" 
                          style={{ cursor: "pointer" }}
                          onClick={() => setSelectedSubjectId(s._id)}
                        >
                          <div className="stat-info">
                            <span className="stat-label">Subject Folder</span>
                            <span className="stat-value" style={{ fontSize: "1.3rem" }}>{s.name}</span>
                            <span className="stat-trend up">{count} Practice Tests</span>
                          </div>
                          <div className="stat-icon-wrapper" style={{ color: "var(--success)", backgroundColor: "var(--success-bg)" }}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5v-15z"/></svg>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {selectedClassId && selectedSubjectId && !selectedChapterId && (() => {
            const selectedClass = structure.classes.find(c => c._id === selectedClassId);
            const selectedSubject = structure.subjects.find(s => s._id === selectedSubjectId);
            let subjectChapters = [];
            if (selectedSubject && selectedSubject.associatedChapterIds && selectedSubject.associatedChapterIds.length > 0) {
              subjectChapters = structure.chapters.filter(ch => selectedSubject.associatedChapterIds.includes(ch._id));
            } else {
              subjectChapters = structure.chapters;
            }

            return (
              <div>
                <h5 style={{ fontSize: "0.95rem", fontWeight: "600", marginBottom: "16px", color: "var(--text-secondary)" }}>
                  Select Chapter inside {selectedClass?.name} &gt; {selectedSubject?.name}
                </h5>
                {subjectChapters.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-state-title">No Chapters Linked</span>
                    <p className="empty-state-desc">There are no chapters configured for this subject folder.</p>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedSubjectId(null)}>Back to Subjects</button>
                  </div>
                ) : (
                  <div className="stats-grid">
                    {subjectChapters.map(ch => {
                      const count = allPapers.quiz.filter(p => p.classId === selectedClassId && p.subjectId === selectedSubjectId && p.chapterId === ch._id).length;
                      return (
                        <div 
                          key={ch._id} 
                          className="stat-card warning" 
                          style={{ cursor: "pointer" }}
                          onClick={() => setSelectedChapterId(ch._id)}
                        >
                          <div className="stat-info">
                            <span className="stat-label">Chapter File</span>
                            <span className="stat-value" style={{ fontSize: "1.2rem" }}>{ch.name}</span>
                            <span className="stat-trend warning">{count} Practice Tests</span>
                          </div>
                          <div className="stat-icon-wrapper" style={{ color: "var(--warning)", backgroundColor: "var(--warning-bg)" }}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

        </div>
      ) : (
        // Standard flat listing view
        <div className="table-wrapper">
          
          {/* Dynamic Breadcrumbs Path if explorer mode and quiz active */}
          {viewMode === "explorer" && activeTab === "quiz" && selectedClassId && (
            <div style={{ padding: "16px 20px 0 20px", display: "flex", gap: "8px", alignItems: "center", fontSize: "0.9rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px" }}>
              <span style={{ cursor: "pointer", color: "var(--primary)", fontWeight: "500" }} onClick={() => { setSelectedClassId(null); setSelectedSubjectId(null); setSelectedChapterId(null); }}>📁 Classes</span>
              <span>&gt;</span>
              <span 
                style={{ cursor: "pointer", color: selectedClassId === "unassigned" ? "inherit" : "var(--primary)", fontWeight: selectedClassId && !selectedSubjectId ? "600" : "500" }} 
                onClick={() => { if (selectedClassId !== "unassigned") { setSelectedSubjectId(null); setSelectedChapterId(null); } }}
              >
                {selectedClassId === "unassigned" ? "Unassigned Class" : structure.classes.find(c => c._id === selectedClassId)?.name}
              </span>
              {selectedSubjectId && (
                <>
                  <span>&gt;</span>
                  <span style={{ cursor: "pointer", color: "var(--primary)", fontWeight: selectedSubjectId && !selectedChapterId ? "600" : "500" }} onClick={() => setSelectedChapterId(null)}>
                    {structure.subjects.find(s => s._id === selectedSubjectId)?.name}
                  </span>
                </>
              )}
              {selectedChapterId && (
                <>
                  <span>&gt;</span>
                  <strong style={{ color: "var(--text-primary)" }}>
                    {structure.chapters.find(ch => ch._id === selectedChapterId)?.name}
                  </strong>
                </>
              )}
            </div>
          )}

          {/* Controls */}
          <div className="table-controls">
            <div className="search-input-wrapper">
              <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              <input
                type="text"
                placeholder={`Search ${activeTab === "mock" ? "mock tests" : activeTab === "quiz" ? "quizzes" : "PYPs"}...`}
                className="search-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <select
                className="form-control"
                style={{ width: "160px", padding: "8px 12px" }}
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
              >
                <option value="All">All Exams Category</option>
                {exams.map((ex) => (
                  <option key={ex._id} value={ex._id}>{ex.name}</option>
                ))}
              </select>

              <select
                className="form-control"
                style={{ width: "130px", padding: "8px 12px" }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </select>

              {activeTab === "quiz" && (
                <div style={{ display: "flex", gap: "4px", backgroundColor: "var(--bg-primary)", padding: "4px", borderRadius: "var(--border-radius-sm)", border: "1px solid var(--border-color)" }}>
                  <button 
                    type="button" 
                    className={`btn btn-sm ${viewMode === "explorer" ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => setViewMode("explorer")}
                    style={{ padding: "4px 8px", fontSize: "0.75rem", borderRadius: "4px" }}
                    title="Switch to Folder View"
                  >
                    📂 Explorer
                  </button>
                  <button 
                    type="button" 
                    className={`btn btn-sm ${viewMode === "flat" ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => setViewMode("flat")}
                    style={{ padding: "4px 8px", fontSize: "0.75rem", borderRadius: "4px" }}
                    title="Switch to Flat List View"
                  >
                    📋 List
                  </button>
                </div>
              )}

              <button className="btn btn-primary" onClick={openAddModal}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Add Paper
              </button>
            </div>
          </div>

        {/* Dynamic Filter Header */}
        <div style={{ padding: "16px 20px 0 20px", fontSize: "0.88rem", color: "var(--text-secondary)", fontWeight: "500", display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "var(--primary)" }}></span>
          Showing {filteredPapers.length} {activeTab === "mock" ? "Mock Tests" : activeTab === "quiz" ? "Quizzes" : "Previous Year Papers"} 
          {selectedExamId !== "All" ? (
            <> for <strong style={{ color: "var(--text-primary)" }}>{exams.find(e => e._id === selectedExamId)?.name}</strong></>
          ) : " across all exams"}
        </div>
        {loading ? (
          <div style={{ display: "flex", height: "300px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
            <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
            <span>Fetching test templates...</span>
          </div>
        ) : filteredPapers.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <span className="empty-state-title">No Papers Found</span>
            <p className="empty-state-desc">Create your first test questionnaire to start enrolling questions.</p>
            <button className="btn btn-secondary btn-sm" onClick={openAddModal}>Add New Paper</button>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Test Title</th>
                  <th>Associated Exam</th>
                  {activeTab !== "quiz" && <th>Academic Path</th>}
                  {activeTab === "quiz" && <th>Access Type</th>}
                  <th>Timer</th>
                  <th>Questions Count</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right", width: "160px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPapers.map((paper) => (
                  <tr key={paper._id}>
                    <td>
                      <div style={{ fontWeight: "600", color: "var(--text-primary)" }}>{paper.title}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "4px" }}>
                        ID: <code>{paper._id}</code>
                      </div>
                    </td>
                    <td>{paper.associatedExamName || "—"}</td>
                    {activeTab !== "quiz" && (
                      <td style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                        {getAcademicText(paper)}
                      </td>
                    )}
                    {activeTab === "quiz" && (
                      <td>
                        <span style={{
                          padding: "2px 6px",
                          borderRadius: "4px",
                          fontSize: "0.75rem",
                          fontWeight: "500",
                          backgroundColor: paper.premium ? "var(--warning-bg)" : "var(--border-color)",
                          color: paper.premium ? "var(--warning)" : "var(--text-secondary)"
                        }}>
                          {paper.premium ? "Premium (Paid)" : "Free Access"}
                        </span>
                      </td>
                    )}
                    <td><code>{paper.timerMinutes || 60} mins</code></td>
                    <td><code>{countTotalQuestions(paper)} questions</code></td>
                    <td>
                      <span style={{
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontSize: "0.75rem",
                        fontWeight: "600",
                        backgroundColor: (paper.status || "Draft") === "Published" ? "var(--success-bg)" : "var(--border-color)",
                        color: (paper.status || "Draft") === "Published" ? "var(--success)" : "var(--text-muted)"
                      }}>
                        {paper.status || "Draft"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className="actions-cell" style={{ justifyContent: "flex-end", gap: "8px" }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: "4px 8px", fontSize: "0.8rem" }}
                          onClick={() => openQuestionsModal(paper)}
                          title="Manage Questions"
                        >
                          Questions
                        </button>
                        <button
                          className="btn-icon-action edit"
                          onClick={() => openEditModal(paper)}
                          title="Settings"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        </button>
                        <button
                          className="btn-icon-action delete"
                          onClick={() => handleDelete(paper._id)}
                          title="Delete"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}

      {/* 1. General Config Add / Edit Modal */}
      {isEditModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingPaper ? `Edit ${activeTab === "mock" ? "Mock Test" : activeTab === "quiz" ? "Quiz" : "PYP"}` : `Add New ${activeTab === "mock" ? "Mock Test" : activeTab === "quiz" ? "Quiz" : "PYP"}`}
              </h3>
              <button className="modal-close" onClick={closeEditModal}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleGeneralSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label" htmlFor="paper-title">Test Title</label>
                  <input
                    id="paper-title"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Physics Sectional - Laws of Motion"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="paper-timer">Duration (Minutes)</label>
                    <input
                      id="paper-timer"
                      type="number"
                      className="form-control"
                      value={formTimer}
                      onChange={(e) => setFormTimer(e.target.value)}
                      min={1}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="paper-status">Status</label>
                    <select
                      id="paper-status"
                      className="form-control"
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value)}
                    >
                      <option value="Draft">Draft</option>
                      <option value="Published">Published</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="paper-exam">Associate Coaching Exam</label>
                    <select
                      id="paper-exam"
                      className="form-control"
                      value={formExamId}
                      onChange={(e) => setFormExamId(e.target.value)}
                    >
                      <option value="">-- None --</option>
                      {exams.map((ex) => (
                        <option key={ex._id} value={ex._id}>{ex.name}</option>
                      ))}
                    </select>
                  </div>

                  {activeTab === "quiz" && (
                    <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "30px" }}>
                      <input
                        id="paper-premium"
                        type="checkbox"
                        checked={formPremium}
                        onChange={(e) => setFormPremium(e.target.checked)}
                        style={{ width: "20px", height: "20px", cursor: "pointer" }}
                      />
                      <label htmlFor="paper-premium" className="form-label" style={{ marginBottom: 0, cursor: "pointer" }}>Requires Paid Subscription</label>
                    </div>
                  )}
                </div>

                {activeTab === "quiz" && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="paper-desc">Description</label>
                    <textarea
                      id="paper-desc"
                      className="form-control"
                      placeholder="Brief note about the quiz target topics..."
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      rows={3}
                    />
                  </div>
                )}

                {/* Academic Linkings (Class, Subject, Chapter) */}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="paper-class">Target Class</label>
                    <select
                      id="paper-class"
                      className="form-control"
                      value={formClassId}
                      onChange={(e) => setFormClassId(e.target.value)}
                    >
                      <option value="">-- None --</option>
                      {structure.classes.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="paper-sub">Subject</label>
                    <select
                      id="paper-sub"
                      className="form-control"
                      value={formSubjectId}
                      onChange={(e) => setFormSubjectId(e.target.value)}
                    >
                      <option value="">-- None --</option>
                      {structure.subjects.map((s) => (
                        <option key={s._id} value={s._id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="paper-chap">Chapter</label>
                    <select
                      id="paper-chap"
                      className="form-control"
                      value={formChapterId}
                      onChange={(e) => setFormChapterId(e.target.value)}
                    >
                      <option value="">-- None --</option>
                      {structure.chapters.map((ch) => (
                        <option key={ch._id} value={ch._id}>{ch.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeEditModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPaper ? "Save Configs" : "Create Paper"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Questions Database Editor Modal */}
      {isQuestionsModalOpen && (
        <div className="modal-overlay" style={{ zIndex: 1050 }}>
          <div className="modal-container" style={{ maxWidth: "1200px", width: "95%", height: "90vh", display: "flex", flexDirection: "column" }}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Edit Questions: {managingPaper?.title}</h3>
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "4px" }}>
                  Add sections, structure question lists, assign marks and identify correct answers.
                </p>
              </div>
              
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <div className="tab-container" style={{ borderBottom: 0, paddingBottom: 0, marginBottom: 0 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${editorMode === "visual" ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => handleEditorModeChange("visual")}
                  >
                    Visual Editor
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${editorMode === "json" ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => handleEditorModeChange("json")}
                  >
                    JSON Code Tab
                  </button>
                </div>

                <button className="modal-close" onClick={closeQuestionsModal}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
            </div>

            <div className="modal-body" style={{ flex: 1, display: "flex", overflow: "hidden", padding: 0 }}>
              {editorMode === "json" ? (
                <div style={{ width: "100%", height: "100%", padding: "16px", display: "flex", flexDirection: "column" }}>
                  <label className="form-label" style={{ marginBottom: "8px" }}>Raw JSON Input (Sections List Array):</label>
                  <textarea
                    value={jsonString}
                    onChange={(e) => setJsonString(e.target.value)}
                    style={{
                      flex: 1,
                      fontFamily: "monospace",
                      fontSize: "0.85rem",
                      backgroundColor: "var(--bg-secondary)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "6px",
                      padding: "12px",
                      resize: "none"
                    }}
                  />
                </div>
              ) : (
                // Visual Dual-pane layout
                <div style={{ display: "flex", width: "100%", height: "100%", overflow: "hidden" }}>
                  {/* Left Column: Sections & Questions Navigation */}
                  <div style={{ width: "300px", borderRight: "1px solid var(--border-color)", display: "flex", flexDirection: "column", height: "100%", backgroundColor: "var(--bg-secondary)" }}>
                    {/* Sections subheader */}
                    <div style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: "600", fontSize: "0.9rem" }}>Sections</span>
                      <button className="btn btn-secondary" style={{ padding: "2px 8px", fontSize: "0.75rem" }} onClick={addSection}>+ Add</button>
                    </div>

                    <div style={{ overflowY: "auto", maxHeight: "160px", borderBottom: "1px solid var(--border-color)" }}>
                      {sections.length === 0 ? (
                        <div style={{ padding: "12px", color: "var(--text-muted)", fontSize: "0.8rem", textAlign: "center" }}>No sections added yet.</div>
                      ) : (
                        sections.map((sec, idx) => (
                          <div
                            key={sec.id || idx}
                            onClick={() => { setActiveSectionIndex(idx); setActiveQuestionIndex(0); }}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              padding: "10px 12px",
                              cursor: "pointer",
                              fontSize: "0.85rem",
                              backgroundColor: idx === activeSectionIndex ? "var(--primary-bg)" : "transparent",
                              color: idx === activeSectionIndex ? "var(--primary)" : "var(--text-primary)"
                            }}
                          >
                            <input
                              type="text"
                              value={sec.name}
                              onChange={(e) => renameSection(idx, e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                border: "none",
                                background: "transparent",
                                width: "160px",
                                color: "inherit",
                                fontWeight: idx === activeSectionIndex ? "600" : "400"
                              }}
                            />
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); deleteSection(idx); }}
                              style={{ background: "transparent", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: "1.1rem" }}
                              title="Delete Section"
                            >
                              &times;
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Questions navigation */}
                    <div style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: "600", fontSize: "0.9rem" }}>Questions List</span>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: "2px 8px", fontSize: "0.75rem" }}
                        onClick={addQuestion}
                        disabled={sections.length === 0}
                      >
                        + Add Q
                      </button>
                    </div>

                    <div style={{ flex: 1, overflowY: "auto" }}>
                      {sections.length === 0 ? (
                        <div style={{ padding: "20px", color: "var(--text-muted)", fontSize: "0.8rem", textAlign: "center" }}>Add a Section first.</div>
                      ) : !sections[activeSectionIndex]?.questions || sections[activeSectionIndex].questions.length === 0 ? (
                        <div style={{ padding: "20px", color: "var(--text-muted)", fontSize: "0.8rem", textAlign: "center" }}>No questions in this section.</div>
                      ) : (
                        sections[activeSectionIndex].questions.map((q, idx) => (
                          <div
                            key={q.id || idx}
                            onClick={() => setActiveQuestionIndex(idx)}
                            style={{
                              padding: "10px 12px",
                              cursor: "pointer",
                              fontSize: "0.8rem",
                              borderBottom: "1px solid var(--border-color)",
                              backgroundColor: idx === activeQuestionIndex ? "var(--border-color)" : "transparent",
                              color: "var(--text-primary)",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center"
                            }}
                          >
                            <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", width: "180px" }}>
                              <strong>Q{idx + 1}:</strong> {q.text || "New Question"}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); deleteQuestion(idx); }}
                              style={{ border: "none", background: "transparent", color: "var(--danger)", cursor: "pointer", fontSize: "1.1rem" }}
                              title="Delete Question"
                            >
                              &times;
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Right Column: Question Content Editor */}
                  <div style={{ flex: 1, padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" }}>
                    {sections.length === 0 || !sections[activeSectionIndex]?.questions || sections[activeSectionIndex].questions.length === 0 ? (
                      <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center", alignItems: "center", color: "var(--text-muted)" }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: "12px" }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                        <span>Select or create a question to edit its contents.</span>
                      </div>
                    ) : (
                      <>
                        <div className="form-group">
                          <label className="form-label">Question Text (HTML supported)</label>
                          <textarea
                            className="form-control"
                            rows={3}
                            value={sections[activeSectionIndex].questions[activeQuestionIndex]?.text || ""}
                            onChange={(e) => updateActiveQuestion({ text: e.target.value })}
                            placeholder="Enter the problem statement..."
                          />
                        </div>

                        <div className="form-row">
                          <div className="form-group">
                            <label className="form-label">Marks</label>
                            <input
                              type="number"
                              className="form-control"
                              value={sections[activeSectionIndex].questions[activeQuestionIndex]?.marks || 4}
                              onChange={(e) => updateActiveQuestion({ marks: Number(e.target.value) })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Negative Marks</label>
                            <input
                              type="number"
                              className="form-control"
                              value={sections[activeSectionIndex].questions[activeQuestionIndex]?.negativeMarks || 0}
                              onChange={(e) => updateActiveQuestion({ negativeMarks: Number(e.target.value) })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Image URL (Optional)</label>
                            <input
                              type="text"
                              className="form-control"
                              value={sections[activeSectionIndex].questions[activeQuestionIndex]?.imageUrl || ""}
                              onChange={(e) => updateActiveQuestion({ imageUrl: e.target.value })}
                              placeholder="https://cloudinary.com/..."
                            />
                          </div>
                        </div>

                        {/* Options Section */}
                        <div>
                          <label className="form-label">Answer Options (Select the correct option)</label>
                          <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "8px" }}>
                            {(sections[activeSectionIndex].questions[activeQuestionIndex]?.options || []).map((opt, idx) => (
                              <div key={opt.id || idx} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                <input
                                  type="radio"
                                  name={`correct-option-${activeSectionIndex}-${activeQuestionIndex}`}
                                  checked={!!opt.isCorrect}
                                  onChange={() => selectCorrectOption(idx)}
                                  style={{ width: "18px", height: "18px", cursor: "pointer" }}
                                />
                                <span style={{ fontWeight: "600", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                                  {String.fromCharCode(65 + idx)})
                                </span>
                                <input
                                  type="text"
                                  className="form-control"
                                  value={opt.text || ""}
                                  onChange={(e) => updateOptionText(idx, e.target.value)}
                                  placeholder={`Enter option ${String.fromCharCode(65 + idx)} text...`}
                                  style={{ flex: 1 }}
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Explanation (Solution Guide)</label>
                          <textarea
                            className="form-control"
                            rows={3}
                            value={sections[activeSectionIndex].questions[activeQuestionIndex]?.explanation || ""}
                            onChange={(e) => updateActiveQuestion({ explanation: e.target.value })}
                            placeholder="Explain the derivation/reasoning..."
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer" style={{ borderTop: "1px solid var(--border-color)", padding: "16px" }}>
              <button type="button" className="btn btn-secondary" onClick={closeQuestionsModal}>
                Discard
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSaveQuestions}>
                Save Changes to DB
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
