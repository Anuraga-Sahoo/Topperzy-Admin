"use client";

export default function Header({ user, dbMode, theme, toggleTheme, onToggleSidebar, pageTitle }) {
  // Get initials for profile avatar fallback
  const getInitials = (name) => {
    if (!name) return "A";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  const isDemo = dbMode && dbMode.includes("Demo");

  return (
    <header className="dashboard-header">
      <div className="header-left">
        <button
          className="toggle-sidebar-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle Sidebar"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <h1 className="page-title">{pageTitle || "Dashboard"}</h1>
      </div>

      <div className="header-right">
        {/* Database Status Badge */}
        {dbMode && (
          <span className={`db-badge ${isDemo ? "demo" : "mongo"}`} title={isDemo ? "Running using local JSON file" : "Successfully connected to MongoDB"}>
            <span className="db-badge-dot" style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor: "currentColor"
            }}></span>
            {isDemo ? "Demo Mode" : "MongoDB"}
          </span>
        )}

        {/* Quick Write Blog Button */}
        <a
          href="/admin/blogs/create"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "36px",
            height: "36px",
            borderRadius: "10px",
            border: "1px solid var(--border-color)",
            backgroundColor: "var(--bg-secondary)",
            color: "var(--text-secondary)",
            cursor: "pointer",
            transition: "all 0.2s ease",
            marginRight: "4px"
          }}
          className="quick-write-btn hover:text-[var(--primary)] hover:border-[var(--primary)]"
          title="Quick Compose Blog"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
        </a>

        {/* Theme Toggle Button */}
        <button
          className={`theme-toggle-btn ${theme === "dark" ? "dark" : ""}`}
          onClick={toggleTheme}
          aria-label="Toggle Theme"
        >
          <div className="theme-icon-container">
            {theme === "dark" ? (
              // Sun Icon
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
            ) : (
              // Moon Icon
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            )}
          </div>
        </button>

        {/* Profile Card Summary */}
        {user && (
          <div className="profile-trigger">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="profile-avatar"
              />
            ) : (
              <div className="profile-avatar">
                {getInitials(user.name)}
              </div>
            )}
            <div className="profile-info">
              <span className="profile-name">{user.name}</span>
              <span className="profile-role">Administrator</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
