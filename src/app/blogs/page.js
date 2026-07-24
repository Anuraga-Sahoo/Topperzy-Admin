"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  BookOpen,
  Calendar,
  Clock,
  Sparkles,
  ArrowRight,
  Loader2,
  FolderOpen,
} from "lucide-react";

export default function PublicBlogCatalogPage() {
  const router = useRouter();

  // Filter states
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  
  // Blogs state
  const [blogs, setBlogs] = useState([]);
  const [featuredPost, setFeaturedPost] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch blogs (only Published ones)
  const fetchPublicBlogs = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        search,
        category,
        status: "Published",
        limit: "20", // Limit public catalog for speed
      });
      const res = await fetch(`/api/blogs?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const list = data.blogs || [];
        
        // Find featured article
        const featured = list.find((b) => b.featured) || list[0] || null;
        setFeaturedPost(featured);

        // Filter out the featured post from the rest of the list
        if (featured) {
          setBlogs(list.filter((b) => b._id !== featured._id));
        } else {
          setBlogs(list);
        }
      }
    } catch (err) {
      console.error("Public catalog fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPublicBlogs();
  }, [search, category]);

  const categoriesList = ["All", "Tutorials", "Study Guides", "Notifications", "Tips & Tricks", "Rankings"];

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] py-12 px-4 md:px-8 select-none">
      <div className="max-w-6xl mx-auto space-y-12">
        
        {/* Header section */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-[var(--primary)] bg-[var(--primary-glow)] px-3.5 py-1.5 rounded-full">
            <BookOpen size={12} />
            <span>Topperzy Academy Blog</span>
          </span>
          <h1 className="text-4xl md:text-6xl font-black text-[var(--text-primary)] font-sans tracking-tight leading-none">
            Knowledge Hub
          </h1>
          <p className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed">
            Read detailed tutorials, exam syllabus reviews, toppers interview reports, and strategy logs curated by veteran educators.
          </p>
        </div>

        {/* Toolbar panel */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border-color)] pb-6">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 order-2 md:order-1">
            {categoriesList.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat === "All" ? "" : cat)}
                className={`py-1.5 px-4 text-xs font-bold rounded-full transition-all border ${
                  (cat === "All" && !category) || category === cat
                    ? "bg-[var(--primary)] border-[var(--primary)] text-white"
                    : "bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search bar */}
          <div className="relative w-full md:max-w-xs order-1 md:order-2">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[var(--text-muted)] pointer-events-none">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder="Search tutorial slug or content..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-control w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-full pl-9 pr-4 py-2 text-xs outline-none focus:border-[var(--primary)] transition-all"
            />
          </div>
        </div>

        {/* Content catalog */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={36} className="animate-spin text-[var(--primary)]" />
            <span className="text-xs font-semibold text-[var(--text-secondary)]">Opening books catalog...</span>
          </div>
        ) : !featuredPost ? (
          <div className="border border-[var(--border-color)] bg-[var(--bg-secondary)] rounded-3xl p-16 text-center flex flex-col items-center justify-center gap-3 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-full bg-[var(--bg-hover)] flex items-center justify-center text-[var(--text-muted)]">
              <FolderOpen size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[var(--text-primary)]">No articles published</h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Please check back later or modify your filter settings.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            
            {/* 1. FEATURED HERO SPOTLIGHT */}
            {!category && !search && featuredPost && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-3xl overflow-hidden shadow-md group hover:border-[var(--primary)] transition-all"
              >
                {/* Hero image */}
                <div className="h-64 md:h-auto overflow-hidden bg-[var(--bg-primary)]">
                  {featuredPost.coverImage ? (
                    <img
                      src={featuredPost.coverImage}
                      alt={featuredPost.title}
                      className="w-full h-full object-cover group-hover:scale-101 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                      <BookOpen size={48} />
                    </div>
                  )}
                </div>

                {/* Hero description */}
                <div className="p-6 md:p-12 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="bg-[var(--primary)] text-white text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md flex items-center gap-1">
                        <Sparkles size={9} />
                        <span>Featured Spotlight</span>
                      </span>
                      <span className="text-[10px] font-extrabold uppercase text-[var(--text-muted)] tracking-wider">
                        {featuredPost.category || "Strategy"}
                      </span>
                    </div>

                    <h2
                      onClick={() => router.push(`/blogs/${featuredPost.slug}`)}
                      className="text-2xl md:text-4xl font-black text-[var(--text-primary)] hover:text-[var(--primary)] transition-colors leading-tight cursor-pointer font-sans"
                    >
                      {featuredPost.title}
                    </h2>
                    
                    {featuredPost.excerpt && (
                      <p className="text-xs md:text-sm text-[var(--text-secondary)] leading-relaxed font-semibold">
                        {featuredPost.excerpt}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-color)]/60 pt-4 text-[10px] text-[var(--text-muted)] font-bold">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        {new Date(featuredPost.publishedAt || featuredPost.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {featuredPost.readingTime || 1} min read
                      </span>
                    </div>
                    
                    <button
                      onClick={() => router.push(`/blogs/${featuredPost.slug}`)}
                      className="flex items-center gap-1 text-[var(--primary)] hover:underline font-extrabold"
                    >
                      <span>Read Article</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 2. REGULAR GRID LIST */}
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[var(--text-primary)] font-sans select-none">
                {category || search ? "Matching Articles" : "Recent Publications"}
              </h2>

              {blogs.length === 0 && (!featuredPost || category || search) ? (
                <div className="py-12 text-center text-xs text-[var(--text-muted)] font-semibold select-none">
                  No other articles matching your filters.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* If we filtered and featuredPost matches, we display it here too */}
                  {(category || search) && featuredPost && (
                    <div
                      onClick={() => router.push(`/blogs/${featuredPost.slug}`)}
                      className="card bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-sm hover:border-[var(--primary)] group cursor-pointer transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="h-44 overflow-hidden bg-[var(--bg-primary)]">
                          {featuredPost.coverImage ? (
                            <img
                              src={featuredPost.coverImage}
                              alt={featuredPost.title}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                              <BookOpen size={24} />
                            </div>
                          )}
                        </div>
                        <div className="p-5 space-y-2">
                          <span className="text-[9px] font-extrabold uppercase text-[var(--primary)] tracking-wider">
                            {featuredPost.category || "Strategy"}
                          </span>
                          <h3 className="font-bold text-base text-[var(--text-primary)] group-hover:text-[var(--primary)] leading-snug line-clamp-2 transition-colors">
                            {featuredPost.title}
                          </h3>
                          {featuredPost.excerpt && (
                            <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 leading-relaxed font-semibold">
                              {featuredPost.excerpt}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="px-5 pb-5 pt-3 border-t border-[var(--border-color)]/60 text-[10px] text-[var(--text-muted)] font-bold flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Calendar size={11} />
                          {new Date(featuredPost.publishedAt || featuredPost.createdAt).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={11} />
                          {featuredPost.readingTime || 1} min read
                        </span>
                      </div>
                    </div>
                  )}

                  {blogs.map((blog) => (
                    <div
                      key={blog._id}
                      onClick={() => router.push(`/blogs/${blog.slug}`)}
                      className="card bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-sm hover:border-[var(--primary)] group cursor-pointer transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="h-44 overflow-hidden bg-[var(--bg-primary)]">
                          {blog.coverImage ? (
                            <img
                              src={blog.coverImage}
                              alt={blog.title}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                              <BookOpen size={24} />
                            </div>
                          )}
                        </div>
                        <div className="p-5 space-y-2">
                          <span className="text-[9px] font-extrabold uppercase text-[var(--primary)] tracking-wider">
                            {blog.category || "General"}
                          </span>
                          <h3 className="font-bold text-base text-[var(--text-primary)] group-hover:text-[var(--primary)] leading-snug line-clamp-2 transition-colors">
                            {blog.title}
                          </h3>
                          {blog.excerpt && (
                            <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 leading-relaxed font-semibold">
                              {blog.excerpt}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="px-5 pb-5 pt-3 border-t border-[var(--border-color)]/60 text-[10px] text-[var(--text-muted)] font-bold flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Calendar size={11} />
                          {new Date(blog.publishedAt || blog.createdAt).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={11} />
                          {blog.readingTime || 1} min read
                        </span>
                      </div>
                    </div>
                  ))}

                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
