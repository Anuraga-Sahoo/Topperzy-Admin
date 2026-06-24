"use client";

import { useState, useEffect } from "react";

export default function StructurePage() {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // UI state: maps node ID to boolean to toggle collapsible visibility
  const [expandedNodes, setExpandedNodes] = useState({});

  // CRUD dialog / Inline input states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalType, setModalType] = useState("class"); // 'class', 'subject', 'chapter'
  const [modalParentId, setModalParentId] = useState(""); // Parent ID if adding sub-node
  const [modalTitle, setModalTitle] = useState("Add Class");
  const [formName, setFormName] = useState("");

  // Rename states
  const [renamingNodeId, setRenamingNodeId] = useState(null);
  const [renameValue, setRenameValue] = useState("");

  useEffect(() => {
    fetchStructure();
  }, []);

  const fetchStructure = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/structure");
      if (res.ok) {
        const data = await res.json();
        setClasses(data.classes || []);
        setSubjects(data.subjects || []);
        setChapters(data.chapters || []);
        
        // Auto-expand all classes initially
        const expansions = {};
        (data.classes || []).forEach((c) => {
          expansions[c._id] = true;
        });
        setExpandedNodes((prev) => ({ ...prev, ...expansions }));
      } else {
        setError("Failed to fetch academic course structure.");
      }
    } catch (err) {
      console.error(err);
      setError("Database connection error.");
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedNodes((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Node Add Handlers
  const openAddClassModal = () => {
    setModalType("class");
    setModalParentId("");
    setModalTitle("Create New Grade/Class");
    setFormName("");
    setIsAddModalOpen(true);
  };

  const openAddSubjectModal = (classId, className) => {
    setModalType("subject");
    setModalParentId(classId);
    setModalTitle(`Add Subject inside Class: "${className}"`);
    setFormName("");
    setIsAddModalOpen(true);
  };

  const openAddChapterModal = (subjectId, subjectName) => {
    setModalType("chapter");
    setModalParentId(subjectId);
    setModalTitle(`Add Chapter inside Subject: "${subjectName}"`);
    setFormName("");
    setIsAddModalOpen(true);
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    setFormName("");
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formName.trim()) {
      setError("Name cannot be empty.");
      return;
    }

    try {
      const res = await fetch("/api/structure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: modalType,
          name: formName.trim(),
          parentId: modalParentId,
        }),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess(`Successfully added ${modalType}!`);
        fetchStructure();
        closeAddModal();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to create node.");
      }
    } catch (err) {
      console.error(err);
      setError("Server connection failure.");
    }
  };

  // Node Rename Handlers
  const startRenaming = (node) => {
    setRenamingNodeId(node._id);
    setRenameValue(node.name || "");
  };

  const cancelRenaming = () => {
    setRenamingNodeId(null);
    setRenameValue("");
  };

  const submitRename = async (type, id) => {
    if (!renameValue.trim()) return;
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/structure", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          id,
          name: renameValue.trim(),
        }),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess(`Renamed successfully.`);
        fetchStructure();
        cancelRenaming();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to rename.");
      }
    } catch (err) {
      console.error(err);
      setError("Network rename failed.");
    }
  };

  // Node Delete Handler
  const handleDelete = async (type, id, parentId = "") => {
    const confirmationMsg =
      type === "class"
        ? "Deleting this Class will detach all sub-subjects. Are you sure?"
        : type === "subject"
        ? "Deleting this Subject will detach all chapters. Are you sure?"
        : "Delete this Chapter?";

    if (!confirm(confirmationMsg)) return;

    setError("");
    setSuccess("");

    try {
      const url = `/api/structure?type=${type}&id=${id}${parentId ? `&parentId=${parentId}` : ""}`;
      const res = await fetch(url, {
        method: "DELETE",
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess("Node deleted successfully.");
        fetchStructure();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to delete node.");
      }
    } catch (err) {
      console.error(err);
      setError("Network delete error.");
    }
  };

  // Create lookups
  const subjectMap = new Map(subjects.map((s) => [s._id, s]));
  const chapterMap = new Map(chapters.map((c) => [c._id, c]));

  return (
    <div>
      {/* Alert Banners */}
      {success && (
        <div className="alert alert-success" style={{ marginBottom: "20px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: "20px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{error}</span>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h2 style={{ fontSize: "1.3rem", fontWeight: "600", color: "var(--text-primary)" }}>Academic Catalog</h2>
          <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "4px" }}>Organize curriculum categories into nested Classes, Subjects, and Chapters.</p>
        </div>
        <button className="btn btn-primary" onClick={openAddClassModal}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Class
        </button>
      </div>

      {loading ? (
        <div style={{ display: "flex", height: "300px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
          <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
          <span>Building hierarchy tree...</span>
        </div>
      ) : classes.length === 0 ? (
        <div className="empty-state">
          <svg className="empty-state-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          <span className="empty-state-title">Structure is Empty</span>
          <p className="empty-state-desc">Create a Class node first, then populate subjects and chapters inside it.</p>
          <button className="btn btn-secondary btn-sm" onClick={openAddClassModal}>Add Grade/Class</button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {classes.map((classNode) => {
            const classExpanded = !!expandedNodes[classNode._id];
            
            return (
              <div
                key={classNode._id}
                style={{
                  border: "1px solid var(--border-color)",
                  borderRadius: "10px",
                  backgroundColor: "var(--bg-primary)",
                  overflow: "hidden"
                }}
              >
                {/* 1. CLASS ROW */}
                <div
                  style={{
                    padding: "16px 20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    backgroundColor: "var(--bg-secondary)",
                    borderBottom: classExpanded ? "1px solid var(--border-color)" : "none"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
                    {/* Expand Collapse icon */}
                    <button
                      onClick={() => toggleExpand(classNode._id)}
                      style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", display: "flex", alignItems: "center", padding: "4px" }}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        style={{
                          transform: classExpanded ? "rotate(90deg)" : "rotate(0deg)",
                          transition: "transform 0.2s ease"
                        }}
                      >
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </button>

                    {/* Class Icon */}
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/></svg>

                    {renamingNodeId === classNode._id ? (
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <input
                          type="text"
                          className="form-control"
                          style={{ padding: "4px 8px", width: "200px", height: "30px" }}
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                        />
                        <button className="btn btn-primary" style={{ padding: "4px 8px", fontSize: "0.75rem", height: "30px" }} onClick={() => submitRename("class", classNode._id)}>Save</button>
                        <button className="btn btn-secondary" style={{ padding: "4px 8px", fontSize: "0.75rem", height: "30px" }} onClick={cancelRenaming}>Cancel</button>
                      </div>
                    ) : (
                      <span style={{ fontWeight: "600", fontSize: "1.05rem", color: "var(--text-primary)" }}>{classNode.name}</span>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                      onClick={() => openAddSubjectModal(classNode._id, classNode.name)}
                    >
                      + Add Subject
                    </button>
                    <button
                      className="btn-icon-action edit"
                      onClick={() => startRenaming(classNode)}
                      title="Rename Class"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    </button>
                    <button
                      className="btn-icon-action delete"
                      onClick={() => handleDelete("class", classNode._id)}
                      title="Delete Class"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                    </button>
                  </div>
                </div>

                {/* 2. SUBJECTS LISTING */}
                {classExpanded && (
                  <div style={{ padding: "8px 0px 16px 40px", display: "flex", flexDirection: "column", gap: "10px" }}>
                    {(classNode.associatedSubjectIds || []).length === 0 ? (
                      <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", padding: "10px 0" }}>No subjects added to this class yet.</span>
                    ) : (
                      classNode.associatedSubjectIds.map((subjectId) => {
                        const subjectNode = subjectMap.get(subjectId);
                        if (!subjectNode) return null;
                        const subjectExpanded = !!expandedNodes[subjectNode._id];

                        return (
                          <div
                            key={subjectNode._id}
                            style={{
                              borderLeft: "2px solid var(--border-color)",
                              paddingLeft: "16px",
                              marginTop: "8px"
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1 }}>
                                <button
                                  onClick={() => toggleExpand(subjectNode._id)}
                                  style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", display: "flex", alignItems: "center" }}
                                >
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    style={{
                                      transform: subjectExpanded ? "rotate(90deg)" : "rotate(0deg)",
                                      transition: "transform 0.15s ease"
                                    }}
                                  >
                                    <polyline points="9 18 15 12 9 6" />
                                  </svg>
                                </button>
                                
                                {/* Subject icon */}
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>

                                {renamingNodeId === subjectNode._id ? (
                                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                    <input
                                      type="text"
                                      className="form-control"
                                      style={{ padding: "4px 8px", width: "180px", height: "28px" }}
                                      value={renameValue}
                                      onChange={(e) => setRenameValue(e.target.value)}
                                    />
                                    <button className="btn btn-primary" style={{ padding: "4px 6px", fontSize: "0.7rem", height: "28px" }} onClick={() => submitRename("subject", subjectNode._id)}>Save</button>
                                    <button className="btn btn-secondary" style={{ padding: "4px 6px", fontSize: "0.7rem", height: "28px" }} onClick={cancelRenaming}>Cancel</button>
                                  </div>
                                ) : (
                                  <span style={{ fontWeight: "500", fontSize: "0.95rem", color: "var(--text-primary)" }}>{subjectNode.name}</span>
                                )}
                              </div>

                              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: "2px 8px", fontSize: "0.75rem" }}
                                  onClick={() => openAddChapterModal(subjectNode._id, subjectNode.name)}
                                >
                                  + Add Chapter
                                </button>
                                <button
                                  className="btn-icon-action edit"
                                  style={{ width: "24px", height: "24px" }}
                                  onClick={() => startRenaming(subjectNode)}
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                                </button>
                                <button
                                  className="btn-icon-action delete"
                                  style={{ width: "24px", height: "24px" }}
                                  onClick={() => handleDelete("subject", subjectNode._id, classNode._id)}
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                                </button>
                              </div>
                            </div>

                            {/* 3. CHAPTERS LISTING */}
                            {subjectExpanded && (
                              <div style={{ padding: "6px 0px 8px 30px", display: "flex", flexDirection: "column", gap: "8px" }}>
                                {(subjectNode.associatedChapterIds || []).length === 0 ? (
                                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>No chapters listed under this subject.</span>
                                ) : (
                                  subjectNode.associatedChapterIds.map((chapterId) => {
                                    const chapterNode = chapterMap.get(chapterId);
                                    if (!chapterNode) return null;

                                    return (
                                      <div
                                        key={chapterNode._id}
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          justifyContent: "space-between",
                                          padding: "4px 8px",
                                          borderBottom: "1px dashed var(--border-color)",
                                          maxWidth: "600px"
                                        }}
                                      >
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1 }}>
                                          {/* Chapter Bullet Dot */}
                                          <div style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "var(--primary)" }} />

                                          {renamingNodeId === chapterNode._id ? (
                                            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                              <input
                                                type="text"
                                                className="form-control"
                                                style={{ padding: "2px 6px", width: "160px", height: "26px", fontSize: "0.8rem" }}
                                                value={renameValue}
                                                onChange={(e) => setRenameValue(e.target.value)}
                                              />
                                              <button className="btn btn-primary" style={{ padding: "2px 6px", fontSize: "0.65rem", height: "26px" }} onClick={() => submitRename("chapter", chapterNode._id)}>Save</button>
                                              <button className="btn btn-secondary" style={{ padding: "2px 6px", fontSize: "0.65rem", height: "26px" }} onClick={cancelRenaming}>Cancel</button>
                                            </div>
                                          ) : (
                                            <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>{chapterNode.name}</span>
                                          )}
                                        </div>

                                        <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                                          <button
                                            className="btn-icon-action edit"
                                            style={{ width: "20px", height: "20px" }}
                                            onClick={() => startRenaming(chapterNode)}
                                          >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                                          </button>
                                          <button
                                            className="btn-icon-action delete"
                                            style={{ width: "20px", height: "20px" }}
                                            onClick={() => handleDelete("chapter", chapterNode._id, subjectNode._id)}
                                          >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3 className="modal-title">{modalTitle}</h3>
              <button className="modal-close" onClick={closeAddModal}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label" htmlFor="node-name">Name</label>
                  <input
                    id="node-name"
                    type="text"
                    className="form-control"
                    placeholder={`Enter ${modalType} title/label...`}
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeAddModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Node
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
