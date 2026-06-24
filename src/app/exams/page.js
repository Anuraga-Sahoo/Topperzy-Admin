"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";

export default function ExamsPage() {
  const searchParams = useSearchParams();
  const fileInputRef = useRef(null);

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null); // null means adding
  const [formName, setFormName] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCategory, setFormCategory] = useState("General");
  const [formImage, setFormImage] = useState("");

  // Image upload state
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    try {
      const res = await fetch("/api/exams");
      if (res.ok) {
        const result = await res.json();
        setExams(result.data || []);
      } else {
        setError("Failed to fetch exams.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to fetch exams. Database error.");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingExam(null);
    setFormName("");
    setFormTitle("");
    setFormDescription("");
    setFormCategory("General");
    setFormImage("");
    setIsModalOpen(true);
  };

  const openEditModal = (exam) => {
    setEditingExam(exam);
    setFormName(exam.name || "");
    setFormTitle(exam.title || "");
    setFormDescription(exam.description || "");
    setFormCategory(exam.category || "General");
    setFormImage(exam.image || "");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingExam(null);
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setFormImage(data.url);
        setSuccess("Exam cover image uploaded!");
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || "Failed to upload image.");
      }
    } catch (err) {
      console.error("Image upload request failed:", err);
      setError("Network error uploading image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formName) {
      setError("Exam Name is a required field.");
      return;
    }

    const payload = {
      name: formName,
      title: formTitle,
      description: formDescription,
      category: formCategory,
      image: formImage,
    };

    try {
      let res;
      if (editingExam) {
        res = await fetch("/api/exams", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingExam._id, ...payload }),
        });
      } else {
        res = await fetch("/api/exams", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const result = await res.json();

      if (res.ok && result.success) {
        setSuccess(editingExam ? "Exam program updated!" : "Exam program added!");
        fetchExams();
        closeModal();
        setTimeout(() => setSuccess(""), 4000);
      } else {
        setError(result.error || "Failed to save exam program.");
      }
    } catch (err) {
      console.error(err);
      setError("Server connection failure.");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this Exam Category? Existing test relationships will be preserved but unlinked.")) return;

    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/exams?id=${id}`, {
        method: "DELETE",
      });

      const result = await res.json();

      if (res.ok && result.success) {
        setSuccess("Exam category deleted.");
        fetchExams();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to delete exam.");
      }
    } catch (err) {
      console.error(err);
      setError("Server error during deletion.");
    }
  };

  const categories = ["All", ...new Set(exams.map((e) => e.category || "General"))];

  const filteredExams = exams.filter((exam) => {
    if (!exam) return false;
    const name = (exam.name || "").toLowerCase();
    const title = (exam.title || "").toLowerCase();
    const desc = (exam.description || "").toLowerCase();
    const category = exam.category || "General";

    const matchesSearch =
      name.includes(searchTerm.toLowerCase()) ||
      title.includes(searchTerm.toLowerCase()) ||
      desc.includes(searchTerm.toLowerCase());

    const matchesCategory =
      categoryFilter === "All" ||
      category.toLowerCase() === categoryFilter.toLowerCase();

    return matchesSearch && matchesCategory;
  });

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

      <div className="table-wrapper">
        <div className="table-controls">
          <div className="search-input-wrapper">
            <svg
              className="search-icon"
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              placeholder="Search exams by name, title, keywords..."
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <select
              className="form-control"
              style={{ width: "160px", padding: "8px 12px" }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c === "All" ? "All Categories" : c}</option>
              ))}
            </select>

            <button className="btn btn-primary" onClick={openAddModal}>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Exam
            </button>
          </div>
        </div>

        {/* Exams Grid */}
        {loading ? (
          <div style={{ display: "flex", height: "300px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
            <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
            <span>Fetching exams list...</span>
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            <span className="empty-state-title">No Exams Found</span>
            <p className="empty-state-desc">Try clearing your filters or create a new coaching exam program to manage.</p>
            <button className="btn btn-secondary btn-sm" onClick={openAddModal}>Add New Exam</button>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Cover / Icon</th>
                  <th>Exam / Category Name</th>
                  <th>Display Title</th>
                  <th>Description</th>
                  <th>Linked Resources</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExams.map((exam) => (
                  <tr key={exam._id}>
                    <td style={{ width: "80px" }}>
                      {exam.image ? (
                        <img src={exam.image} alt="" style={{ width: "50px", height: "50px", objectFit: "cover", borderRadius: "8px", border: "1px solid var(--border-color)" }} />
                      ) : (
                        <div style={{ width: "50px", height: "50px", borderRadius: "8px", backgroundColor: "var(--border-color)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", fontWeight: "600", color: "var(--text-muted)" }}>
                          {(exam.name || "EX").substring(0, 2).toUpperCase()}
                        </div>
                      )}
                    </td>
                    <td>
                      <div>
                        <div style={{ fontWeight: "600", color: "var(--text-primary)" }}>{exam.name || "Unnamed Exam"}</div>
                        <div style={{ fontSize: "0.8rem", color: "var(--primary)", marginTop: "4px" }}>
                          <span style={{ padding: "2px 6px", borderRadius: "4px", backgroundColor: "var(--primary-bg)", fontSize: "0.75rem", fontWeight: "500" }}>{exam.category || "General"}</span>
                        </div>
                      </div>
                    </td>
                    <td>{exam.title || "—"}</td>
                    <td>
                      <div style={{ maxWidth: "250px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "0.85rem", color: "var(--text-secondary)" }} title={exam.description}>
                        {exam.description || "No description provided."}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: "0.8rem", display: "flex", flexDirection: "column", gap: "2px", color: "var(--text-secondary)" }}>
                        <div>Mock Tests: <code>{(exam.mockExamIds || []).length}</code></div>
                        <div>Quizzes: <code>{(exam.quizIds || []).length}</code></div>
                        <div>PYPs: <code>{(exam.previousYearExamsIds || []).length}</code></div>
                      </div>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className="actions-cell" style={{ justifyContent: "flex-end" }}>
                        <button
                          className="btn-icon-action edit"
                          onClick={() => openEditModal(exam)}
                          title="Edit Exam"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        </button>
                        <button
                          className="btn-icon-action delete"
                          onClick={() => handleDelete(exam._id)}
                          title="Delete Exam"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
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

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingExam ? `Edit Exam Program: ${editingExam.name}` : "Create New Exam Program"}
              </h3>
              <button className="modal-close" onClick={closeModal}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Image Upload Box */}
                <div className="form-group">
                  <label className="form-label">Exam Cover Icon / Image</label>
                  <div
                    className="image-uploader-box"
                    onClick={() => fileInputRef.current.click()}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageChange}
                      accept="image/*"
                      style={{ display: "none" }}
                    />
                    
                    {formImage ? (
                      <div className="image-uploader-preview" style={{ height: "120px" }}>
                        <img src={formImage} alt="Cover Preview" style={{ objectFit: "contain", height: "100%", width: "100%" }} />
                      </div>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--text-muted)" }}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    )}

                    <div className="image-uploader-text">
                      {uploadingImage ? (
                        <span style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          <span className="spinner" style={{ borderTopColor: "var(--primary)", borderColor: "var(--border-color)", width: "14px", height: "14px" }} /> Uploading image...
                        </span>
                      ) : (
                        <>Click to <span>select a banner or logo</span> to upload</>
                      )}
                    </div>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="exam-name">Exam Name</label>
                    <input
                      id="exam-name"
                      type="text"
                      className="form-control"
                      placeholder="e.g. NEET-UG 2026"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="exam-category">Category / Vertical</label>
                    <input
                      id="exam-category"
                      type="text"
                      className="form-control"
                      placeholder="e.g. Medical, Engineering, UPSC"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="exam-title">Display Title</label>
                  <input
                    id="exam-title"
                    type="text"
                    className="form-control"
                    placeholder="e.g. National Eligibility cum Entrance Test"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="exam-desc">Description</label>
                  <textarea
                    id="exam-desc"
                    className="form-control"
                    placeholder="Provide exam details, duration, target classes, etc."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    rows={4}
                    style={{ resize: "vertical", fontFamily: "inherit" }}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingExam ? "Save Changes" : "Create Exam"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
