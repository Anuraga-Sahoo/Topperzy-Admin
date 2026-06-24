"use client";

import { useState, useEffect } from "react";

export default function ContactsPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedMessage, setSelectedMessage] = useState(null);
  const [inboxTab, setInboxTab] = useState("all"); // 'all', 'unread', 'read', 'archived'
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/contacts");
      if (res.ok) {
        const result = await res.json();
        const msgList = result.data || [];
        setMessages(msgList);
        if (msgList.length > 0 && !selectedMessage) {
          setSelectedMessage(msgList[0]);
        }
      } else {
        setError("Failed to fetch messages.");
      }
    } catch (err) {
      console.error(err);
      setError("Network or database connection issue.");
    } finally {
      setLoading(false);
    }
  };

  const updateMessageStatus = async (id, newStatus) => {
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/contacts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });

      if (res.ok) {
        const result = await res.json();
        // Update local list
        setMessages((prev) =>
          prev.map((msg) => (msg._id === id ? { ...msg, status: newStatus } : msg))
        );
        // Update selected message view
        if (selectedMessage && selectedMessage._id === id) {
          setSelectedMessage({ ...selectedMessage, status: newStatus });
        }
        setSuccess(`Message marked as ${newStatus}.`);
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError("Failed to update message status.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to connect to status API.");
    }
  };

  const filteredMessages = messages.filter((msg) => {
    if (!msg) return false;
    const name = (msg.name || "").toLowerCase();
    const email = (msg.email || "").toLowerCase();
    const subject = (msg.subject || "").toLowerCase();
    const messageText = (msg.message || "").toLowerCase();
    const status = msg.status || "unread";

    const matchesSearch =
      name.includes(searchTerm.toLowerCase()) ||
      email.includes(searchTerm.toLowerCase()) ||
      subject.includes(searchTerm.toLowerCase()) ||
      messageText.includes(searchTerm.toLowerCase());

    const matchesTab =
      inboxTab === "all" ||
      (inboxTab === "unread" && status === "unread") ||
      (inboxTab === "read" && status === "read") ||
      (inboxTab === "archived" && status === "archived");

    return matchesSearch && matchesTab;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case "unread":
        return { text: "Unread", bg: "var(--primary-bg)", color: "var(--primary)" };
      case "read":
        return { text: "Read", bg: "var(--border-color)", color: "var(--text-secondary)" };
      case "archived":
        return { text: "Archived", bg: "var(--warning-bg)", color: "var(--warning)" };
      default:
        return { text: "Unknown", bg: "var(--border-color)", color: "var(--text-muted)" };
    }
  };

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

      {/* Inbox view split container */}
      <div style={{ display: "flex", gap: "20px", height: "calc(100vh - 160px)", overflow: "hidden" }}>
        
        {/* Left Column: Inbox List */}
        <div style={{
          width: "400px",
          display: "flex",
          flexDirection: "column",
          border: "1px solid var(--border-color)",
          borderRadius: "12px",
          backgroundColor: "var(--bg-primary)",
          overflow: "hidden"
        }}>
          {/* Inbox Search & Tabs */}
          <div style={{ padding: "16px", borderBottom: "1px solid var(--border-color)", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div className="search-input-wrapper">
              <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              <input
                type="text"
                placeholder="Search feedback inbox..."
                className="search-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: "4px", backgroundColor: "var(--bg-secondary)", borderRadius: "8px", padding: "4px" }}>
              {["all", "unread", "read", "archived"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setInboxTab(tab)}
                  style={{
                    flex: 1,
                    padding: "6px 2px",
                    borderRadius: "6px",
                    fontSize: "0.75rem",
                    fontWeight: "600",
                    border: "none",
                    cursor: "pointer",
                    textTransform: "capitalize",
                    backgroundColor: inboxTab === tab ? "var(--bg-primary)" : "transparent",
                    color: inboxTab === tab ? "var(--primary)" : "var(--text-secondary)",
                    boxShadow: inboxTab === tab ? "0 2px 4px rgba(0,0,0,0.05)" : "none"
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Messages Scroll List */}
          <div style={{ flex: 1, overflowY: "auto" }}>
            {loading ? (
              <div style={{ display: "flex", height: "100%", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", color: "var(--text-muted)" }}>
                <div className="spinner" style={{ width: "20px", height: "20px" }}></div>
                <span style={{ fontSize: "0.8rem" }}>Loading feedback items...</span>
              </div>
            ) : filteredMessages.length === 0 ? (
              <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-muted)" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: "10px" }}><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>Inbox is Empty</div>
                <div style={{ fontSize: "0.75rem", marginTop: "4px" }}>No feedback matches your filter.</div>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const badge = getStatusBadge(msg.status);
                const isSelected = selectedMessage && selectedMessage._id === msg._id;
                
                return (
                  <div
                    key={msg._id}
                    onClick={() => {
                      setSelectedMessage(msg);
                      // If clicking an unread message, mark it as read automatically
                      if (msg.status === "unread") {
                        updateMessageStatus(msg._id, "read");
                      }
                    }}
                    style={{
                      padding: "16px",
                      cursor: "pointer",
                      borderBottom: "1px solid var(--border-color)",
                      backgroundColor: isSelected ? "var(--bg-secondary)" : "transparent",
                      borderLeft: msg.status === "unread" ? "3px solid var(--primary)" : "none",
                      transition: "background-color 0.2s"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{ fontWeight: msg.status === "unread" ? "700" : "500", fontSize: "0.85rem", color: "var(--text-primary)" }}>
                        {msg.name || "Anonymous"}
                      </span>
                      <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                        {msg.createdAt
                          ? new Date(msg.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })
                          : ""}
                      </span>
                    </div>
                    <div style={{ fontWeight: msg.status === "unread" ? "600" : "400", fontSize: "0.8rem", color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: "4px" }}>
                      {msg.subject || "No Subject"}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "250px" }}>
                        {msg.message}
                      </div>
                      <span style={{
                        fontSize: "0.65rem",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontWeight: "600",
                        backgroundColor: badge.bg,
                        color: badge.color
                      }}>
                        {badge.text}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Message Detail Panel */}
        <div style={{
          flex: 1,
          border: "1px solid var(--border-color)",
          borderRadius: "12px",
          backgroundColor: "var(--bg-primary)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden"
        }}>
          {selectedMessage ? (
            <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
              {/* Header Action Row */}
              <div style={{ padding: "16px 24px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "var(--bg-secondary)" }}>
                <div style={{ display: "flex", gap: "10px" }}>
                  {selectedMessage.status !== "read" && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateMessageStatus(selectedMessage._id, "read")}
                      style={{ display: "flex", alignItems: "center", gap: "4px" }}
                    >
                      Mark Read
                    </button>
                  )}
                  {selectedMessage.status !== "unread" && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateMessageStatus(selectedMessage._id, "unread")}
                      style={{ display: "flex", alignItems: "center", gap: "4px" }}
                    >
                      Mark Unread
                    </button>
                  )}
                  {selectedMessage.status !== "archived" ? (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateMessageStatus(selectedMessage._id, "archived")}
                      style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--warning)" }}
                    >
                      Archive
                    </button>
                  ) : (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateMessageStatus(selectedMessage._id, "read")}
                      style={{ display: "flex", alignItems: "center", gap: "4px" }}
                    >
                      Restore to Read
                    </button>
                  )}
                </div>

                <a
                  href={`mailto:${selectedMessage.email}?subject=Re: ${encodeURIComponent(selectedMessage.subject || "")}&body=Hello ${encodeURIComponent(selectedMessage.name || "")},%0A%0A`}
                  className="btn btn-primary btn-sm"
                  style={{ display: "flex", alignItems: "center", gap: "6px", textDecoration: "none" }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 7 12 13 21 7"/><rect x="2" y="4" width="20" height="16" rx="2"/></svg>
                  Reply Email
                </a>
              </div>

              {/* Message Details */}
              <div style={{ flex: 1, padding: "24px", overflowY: "auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
                  <div>
                    <h3 style={{ fontSize: "1.2rem", fontWeight: "700", color: "var(--text-primary)" }}>{selectedMessage.subject || "No Subject"}</h3>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "8px", fontSize: "0.85rem" }}>
                      <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>{selectedMessage.name}</span>
                      <span style={{ color: "var(--text-muted)" }}>&lt;{selectedMessage.email}&gt;</span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {selectedMessage.createdAt ? new Date(selectedMessage.createdAt).toLocaleString() : ""}
                    </div>
                    {selectedMessage.ipAddress && (
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "4px" }}>
                        IP: <code>{selectedMessage.ipAddress}</code>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{
                  backgroundColor: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                  padding: "20px",
                  fontSize: "0.92rem",
                  lineHeight: "1.6",
                  color: "var(--text-primary)",
                  whiteSpace: "pre-wrap"
                }}>
                  {selectedMessage.message}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center", alignItems: "center", color: "var(--text-muted)" }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
              <span style={{ marginTop: "16px", fontSize: "0.95rem" }}>Select a feedback message to read its contents.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
