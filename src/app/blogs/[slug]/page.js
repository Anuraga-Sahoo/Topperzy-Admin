import { notFound } from "next/navigation";
import Link from "next/link";
import { blogService } from "@/lib/blogService";
import {
  Calendar,
  Clock,
  Eye,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from "lucide-react";

// Generate Dynamic SEO Metadata
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const blog = await blogService.getBlogBySlug(slug);

  if (!blog) {
    return {
      title: "Article Not Found - Topperzy",
    };
  }

  const metaTitle = blog.seoTitle || `${blog.title} | Topperzy`;
  const metaDesc = blog.seoDescription || blog.excerpt || "";
  const canonical = blog.canonicalUrl || `https://topperzy.com/blogs/${blog.slug}`;
  const ogImg = blog.coverImage || "https://topperzy.com/images/default-og.jpg";

  return {
    title: metaTitle,
    description: metaDesc,
    alternates: {
      canonical,
    },
    openGraph: {
      title: metaTitle,
      description: metaDesc,
      url: `https://topperzy.com/blogs/${blog.slug}`,
      siteName: "Topperzy",
      type: "article",
      images: [
        {
          url: ogImg,
          width: 1200,
          height: 630,
        },
      ],
      publishedTime: blog.publishedAt || blog.createdAt,
      modifiedTime: blog.updatedAt,
      tags: blog.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDesc,
      images: [ogImg],
    },
  };
}

export default async function PublicBlogDetailPage({ params }) {
  // Await the Next.js 16 parameters promise
  const { slug } = await params;
  
  // Fetch details and increment views on load
  const blog = await blogService.getBlogBySlug(slug, true);
  if (!blog) {
    notFound();
  }

  // Fetch related posts (same category, excluding this one)
  const relatedResult = await blogService.getBlogs({
    category: blog.category,
    status: "Published",
    limit: 4,
  });
  const relatedBlogs = (relatedResult.blogs || []).filter((b) => b._id.toString() !== blog._id.toString()).slice(0, 3);

  // JSON-LD Article Schema
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": blog.title,
    "description": blog.excerpt || blog.seoDescription,
    "image": blog.coverImage || "https://topperzy.com/images/default-og.jpg",
    "datePublished": blog.publishedAt || blog.createdAt,
    "dateModified": blog.updatedAt,
    "author": {
      "@type": "Organization",
      "name": "Topperzy Academy",
      "url": "https://topperzy.com",
    },
    "publisher": {
      "@type": "Organization",
      "name": "Topperzy",
      "logo": {
        "@type": "ImageObject",
        "url": "https://topperzy.com/images/logo.png",
      },
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `https://topperzy.com/blogs/${blog.slug}`,
    },
  };

  // JSON-LD Breadcrumb Schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://topperzy.com",
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Blogs",
        "item": "https://topperzy.com/blogs",
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": blog.title,
        "item": `https://topperzy.com/blogs/${blog.slug}`,
      },
    ],
  };

  return (
    <article className="blog-detail-page w-full min-h-screen bg-[var(--bg-primary)] py-12 md:py-20 px-4 sm:px-6 lg:px-8 font-sans transition-colors duration-300">
      
      {/* Inject Structured Schema Script */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div className="blog-detail-container max-w-4xl mx-auto flex flex-col gap-10">
        
        {/* Navigation back Link */}
        <Link
          href="/blogs"
          className="blog-back-btn group inline-flex items-center gap-2 px-4 py-2 text-xs md:text-sm font-bold text-[var(--text-secondary)] bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl transition-all duration-200 shadow-sm hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800 hover:-translate-x-1 w-fit cursor-pointer"
        >
          <ArrowLeft size={14} className="transition-transform duration-200 group-hover:-translate-x-0.5" />
          <span>Blogs Catalog</span>
        </Link>

        {/* Header Metadata */}
        <div className="blog-detail-header flex flex-col gap-4 text-center max-w-3xl mx-auto">
          {blog.category && (
            <span className="blog-detail-category inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 w-fit mx-auto shadow-sm">
              {blog.category}
            </span>
          )}
          
          <h1 className="blog-detail-title text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight mt-2">
            {blog.title}
          </h1>

          {blog.excerpt && (
            <p className="blog-detail-excerpt text-sm sm:text-base md:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto italic mt-1">
              {blog.excerpt}
            </p>
          )}

          {/* Inline reading stats */}
          <div className="blog-detail-stats flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pt-6 border-t border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] w-full mt-4">
            <span className="flex items-center gap-1.5">
              <Calendar size={13} />
              {new Date(blog.publishedAt || blog.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock size={13} />
              {blog.readingTime || 1} min read ({blog.wordCount || 0} words)
            </span>
            <span className="flex items-center gap-1.5">
              <Eye size={13} />
              {blog.views || 0} views
            </span>
            {blog.featured && (
              <span className="featured-label inline-flex items-center gap-1 text-amber-500 font-bold">
                <Sparkles size={13} />
                Featured Post
              </span>
            )}
          </div>
        </div>

        {/* Cover view */}
        {blog.coverImage && (
          <div className="blog-detail-cover-wrap w-full rounded-2xl overflow-hidden shadow-md border border-[var(--border-color)] bg-slate-100 dark:bg-slate-900/30">
            <img
              src={blog.coverImage}
              alt={blog.title}
              className="blog-detail-cover w-full max-h-[480px] object-cover"
            />
          </div>
        )}

        {/* Tag list */}
        {blog.tags?.length > 0 && (
          <div className="blog-detail-tags flex flex-wrap justify-center gap-2 max-w-xl mx-auto">
            {blog.tags.map((t, i) => (
              <span key={i} className="blog-detail-tag px-3 py-1 rounded-full text-[10px] font-extrabold tracking-wider bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800 transition-colors duration-200 cursor-default">
                #{t.toUpperCase()}
              </span>
            ))}
          </div>
        )}

        {/* HTML Content renderer */}
        <div
          className="blog-detail-content editor-rich-content prose max-w-none text-base md:text-lg text-[var(--text-primary)] leading-relaxed pt-8 border-t border-[var(--border-color)]"
          dangerouslySetInnerHTML={{ __html: blog.content }}
        />

        {/* Related Articles section */}
        {relatedBlogs.length > 0 && (
          <div className="blog-related-section pt-12 border-t border-[var(--border-color)] flex flex-col gap-6">
            <h3 className="blog-related-title text-xl md:text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Keep Reading
            </h3>
            
            <div className="blog-related-grid grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedBlogs.map((rel) => (
                <Link
                  key={rel._id}
                  href={`/blogs/${rel.slug}`}
                  className="blog-related-card group flex flex-col justify-between bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 ease-in-out text-decoration-none h-full"
                >
                  <div className="flex flex-col flex-grow">
                    <div className="blog-related-card-image-wrap aspect-video overflow-hidden bg-slate-100 dark:bg-slate-900/20 relative border-b border-[var(--border-color)]">
                      {rel.coverImage ? (
                        <img
                          src={rel.coverImage}
                          alt={rel.title}
                          className="blog-related-card-image w-full h-full object-cover transition-transform duration-500 ease-in-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                          <BookOpen size={20} />
                        </div>
                      )}
                    </div>
                    <div className="blog-related-card-content p-4 flex flex-col gap-2 flex-grow">
                      <span className="blog-related-card-category text-[10px] font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                        {rel.category || "General"}
                      </span>
                      <h4 className="blog-related-card-title text-sm md:text-base font-bold text-[var(--text-primary)] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-200 leading-snug line-clamp-2">
                        {rel.title}
                      </h4>
                    </div>
                  </div>
                  <div className="blog-related-card-footer p-4 pt-3 border-t border-[var(--border-color)] flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)]">
                    <span className="flex items-center gap-1.5">
                      <Calendar size={10} />
                      {new Date(rel.publishedAt || rel.createdAt).toLocaleDateString()}
                    </span>
                    <span className="blog-related-card-read inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors duration-200 group/readbtn">
                      <span>Read</span>
                      <ArrowRight size={9} className="transition-transform duration-200 group-hover/readbtn:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

      </div>
    </article>
  );
}
