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

  const [categoriesList, setCategoriesList] = useState(["All"]);

  // Fetch active categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/blogs/categories");
        if (res.ok) {
          const data = await res.json();
          const list = data.categories || [];
          setCategoriesList(["All", ...list.map((c) => c.name)]);
        }
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchPublicBlogs();
  }, [search, category]);

  return (
    <div className="blog-catalog-page w-full min-h-screen bg-[var(--bg-primary)] py-12 md:py-20 px-4 sm:px-6 lg:px-8 font-sans transition-colors duration-300 relative overflow-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute top-10 left-1/4 w-96 h-96 bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none z-0"></div>
      <div className="absolute bottom-40 right-1/4 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl pointer-events-none z-0"></div>

      <div className="blog-catalog-container max-w-6xl mx-auto flex flex-col gap-12 md:gap-16 relative z-10">
        
        {/* Header section */}
        <div className="blog-catalog-header flex flex-col items-center text-center max-w-3xl mx-auto gap-4">
          <span className="blog-badge inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase text-blue-600 bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 shadow-sm transition-all duration-300 select-none">
            <BookOpen size={12} className="text-blue-600 dark:text-blue-400 animate-pulse" />
            <span>Topperzy Academy Blog</span>
          </span>
          <h1 className="blog-catalog-title text-4xl sm:text-5xl md:text-6xl font-black tracking-tight bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-600 dark:from-blue-400 dark:via-indigo-400 dark:to-blue-400 bg-clip-text text-transparent leading-tight mt-2 pb-1 select-none">
            Knowledge Hub
          </h1>
          <p className="blog-catalog-subtitle text-sm sm:text-base md:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mt-1">
            Read detailed tutorials, exam syllabus reviews, toppers interview reports, and strategy logs curated by veteran educators.
          </p>
        </div>

        {/* Toolbar panel */}
        <div className="blog-toolbar flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-[var(--border-color)]">
          {/* Category Tabs with scroll indicators */}
          <div className="relative flex-grow max-w-full overflow-hidden">
            {/* Scroll gradients */}
            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[var(--bg-primary)] to-transparent pointer-events-none z-10 md:hidden"></div>
            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[var(--bg-primary)] to-transparent pointer-events-none z-10 md:hidden"></div>
            
            <div 
              className="blog-categories flex items-center gap-2 overflow-x-auto py-1 px-2 select-none scrollbar-none"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {categoriesList.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat === "All" ? "" : cat)}
                  className={`blog-category-btn px-4 py-2 text-xs md:text-sm font-extrabold rounded-full border whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer shadow-xs ${
                    (cat === "All" && !category) || category === cat
                      ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/20 hover:bg-blue-700 active:scale-95"
                      : "bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-[var(--text-primary)] hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Search bar */}
          <div className="blog-search-wrapper relative w-full md:max-w-md">
            <span className="blog-search-icon absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[var(--text-secondary)]">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder="Search tutorial slug or content..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="blog-search-input w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-full py-2.5 pl-10 pr-4 text-sm outline-none transition-all duration-200 shadow-sm focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 focus:shadow-md placeholder-[var(--text-muted)]"
            />
          </div>
        </div>

        {/* Content catalog */}
        {loading ? (
          <div className="flex flex-col gap-12 md:gap-16">
            {/* Hero spotlight loading skeleton */}
            {!category && !search && (
              <div className="animate-pulse bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-3xl p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 shadow-sm">
                <div className="h-64 sm:h-80 lg:h-80 lg:col-span-6 bg-slate-200 dark:bg-slate-800 rounded-2xl w-full"></div>
                <div className="lg:col-span-6 flex flex-col justify-between py-2 gap-6">
                  <div className="flex flex-col gap-4">
                    <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/4"></div>
                    <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                    <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
                    <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                  </div>
                  <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
                </div>
              </div>
            )}
            
            {/* Card grid skeletons */}
            <div className="flex flex-col gap-6">
              <div className="h-7 bg-slate-200 dark:bg-slate-800 rounded w-1/4 animate-pulse mb-2"></div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-3xl p-5 flex flex-col gap-4 shadow-xs">
                    <div className="aspect-[16/10] bg-slate-200 dark:bg-slate-800 rounded-2xl w-full"></div>
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
                    <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
                    <div className="h-12 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                    <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/2 mt-2"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : !featuredPost ? (
          <div className="blog-empty flex flex-col items-center text-center py-16 px-6 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-sm max-w-md mx-auto gap-4">
            <div className="blog-empty-icon-wrap w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800/60 flex items-center justify-center text-[var(--text-secondary)] shadow-inner">
              <FolderOpen size={20} />
            </div>
            <div>
              <h3 className="blog-empty-title text-lg font-bold text-[var(--text-primary)] mb-1">No articles published</h3>
              <p className="blog-empty-text text-sm text-[var(--text-secondary)] leading-relaxed">Please check back later or modify your filter settings.</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-12 md:gap-16">
            
            {/* 1. FEATURED HERO SPOTLIGHT */}
            {!category && !search && featuredPost && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="blog-hero group overflow-hidden bg-[var(--bg-secondary)]/60 backdrop-blur-md border border-[var(--border-color)] rounded-3xl shadow-sm hover:shadow-xl hover:shadow-blue-500/5 hover:-translate-y-1 transition-all duration-500 grid grid-cols-1 lg:grid-cols-12 gap-0 relative z-10"
              >
                {/* Hero image */}
                <div className="blog-hero-image-wrap h-64 sm:h-80 lg:h-full min-h-[300px] lg:col-span-6 overflow-hidden bg-slate-100 dark:bg-slate-900/30 relative border-b lg:border-b-0 lg:border-r border-[var(--border-color)]">
                  {featuredPost.coverImage ? (
                    <img
                      src={featuredPost.coverImage}
                      alt={featuredPost.title}
                      className="blog-hero-image w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                      <BookOpen size={48} />
                    </div>
                  )}
                </div>

                {/* Hero description */}
                <div className="blog-hero-details p-6 sm:p-8 lg:p-10 lg:col-span-6 flex flex-col justify-between gap-6">
                  <div className="blog-hero-content flex flex-col gap-4">
                    <div className="blog-hero-meta flex flex-wrap items-center gap-3">
                      <span className="blog-featured-badge inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-sm">
                        <Sparkles size={9} className="animate-spin" style={{ animationDuration: '4s' }} />
                        <span>Featured Spotlight</span>
                      </span>
                      <span className="blog-hero-category px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30">
                        {featuredPost.category || "Strategy"}
                      </span>
                    </div>

                    <h2
                      onClick={() => router.push(`/blogs/${featuredPost.slug}`)}
                      className="blog-hero-title text-xl sm:text-2xl lg:text-3xl font-extrabold text-[var(--text-primary)] leading-snug cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200 line-clamp-2"
                    >
                      {featuredPost.title}
                    </h2>
                    
                    {featuredPost.excerpt && (
                      <p className="blog-hero-excerpt text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                        {featuredPost.excerpt}
                      </p>
                    )}
                  </div>

                  <div className="blog-hero-footer flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[var(--border-color)]">
                    <div className="blog-hero-stats flex items-center gap-4 text-xs font-semibold text-[var(--text-secondary)]">
                      <span className="flex items-center gap-1.5">
                        <Calendar size={12} />
                        {new Date(featuredPost.publishedAt || featuredPost.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock size={12} />
                        {featuredPost.readingTime || 1} min read
                      </span>
                    </div>
                    
                    <button
                      onClick={() => router.push(`/blogs/${featuredPost.slug}`)}
                      className="blog-hero-read-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 hover:border-blue-600 hover:shadow-md hover:shadow-blue-500/20 active:scale-95 transition-all duration-200 cursor-pointer group/btn"
                    >
                      <span>Read Article</span>
                      <ArrowRight size={12} className="transition-transform duration-200 group-hover/btn:translate-x-1" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 2. REGULAR GRID LIST */}
            <div className="flex flex-col gap-6 relative z-10">
              <h2 className="blog-grid-title text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {category || search ? "Matching Articles" : "Recent Publications"}
              </h2>

              {blogs.length === 0 && (!featuredPost || category || search) ? (
                <div className="py-16 text-center text-sm font-semibold text-[var(--text-secondary)] bg-[var(--bg-secondary)]/50 backdrop-blur-md rounded-3xl border border-[var(--border-color)]">
                  No other articles matching your filters.
                </div>
              ) : (
                <div className="blog-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                  
                  {/* If we filtered and featuredPost matches, we display it here too */}
                  {(category || search) && featuredPost && (
                    <div
                      onClick={() => router.push(`/blogs/${featuredPost.slug}`)}
                      className="blog-card group flex flex-col justify-between bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-blue-500/5 hover:border-blue-500/30 hover:-translate-y-2 transition-all duration-500 cursor-pointer h-full"
                    >
                      <div className="flex flex-col flex-grow">
                        <div className="blog-card-image-wrap aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-900/20 relative border-b border-[var(--border-color)]">
                          {featuredPost.coverImage ? (
                            <img
                              src={featuredPost.coverImage}
                              alt={featuredPost.title}
                              className="blog-card-image w-full h-full object-cover transition-transform duration-750 ease-in-out group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                              <BookOpen size={24} />
                            </div>
                          )}
                        </div>
                        <div className="blog-card-content p-5 flex flex-col gap-3 flex-grow">
                          <span className="blog-card-category w-fit px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30">
                            {featuredPost.category || "Strategy"}
                          </span>
                          <h3 className="blog-card-title text-base sm:text-lg font-extrabold text-[var(--text-primary)] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-200 leading-snug line-clamp-2">
                            {featuredPost.title}
                          </h3>
                          {featuredPost.excerpt && (
                            <p className="blog-card-excerpt text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                              {featuredPost.excerpt}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="blog-card-footer p-5 pt-4 border-t border-dashed border-[var(--border-color)] flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                        <span className="flex items-center gap-1.5">
                          <Calendar size={11} />
                          {new Date(featuredPost.publishedAt || featuredPost.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                        <span className="flex items-center gap-1.5">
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
                      className="blog-card group flex flex-col justify-between bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-blue-500/5 hover:border-blue-500/30 hover:-translate-y-2 transition-all duration-500 cursor-pointer h-full"
                    >
                      <div className="flex flex-col flex-grow">
                        <div className="blog-card-image-wrap aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-900/20 relative border-b border-[var(--border-color)]">
                          {blog.coverImage ? (
                            <img
                              src={blog.coverImage}
                              alt={blog.title}
                              className="blog-card-image w-full h-full object-cover transition-transform duration-750 ease-in-out group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                              <BookOpen size={24} />
                            </div>
                          )}
                        </div>
                        <div className="blog-card-content p-5 flex flex-col gap-3 flex-grow">
                          <span className="blog-card-category w-fit px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30">
                            {blog.category || "General"}
                          </span>
                          <h3 className="blog-card-title text-base sm:text-lg font-extrabold text-[var(--text-primary)] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-200 leading-snug line-clamp-2">
                            {blog.title}
                          </h3>
                          {blog.excerpt && (
                            <p className="blog-card-excerpt text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                              {blog.excerpt}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="blog-card-footer p-5 pt-4 border-t border-dashed border-[var(--border-color)] flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                        <span className="flex items-center gap-1.5">
                          <Calendar size={11} />
                          {new Date(blog.publishedAt || blog.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                        <span className="flex items-center gap-1.5">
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
