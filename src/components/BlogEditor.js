"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Youtube from "@tiptap/extension-youtube";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { useState, useEffect } from "react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Highlighter,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Code,
  Terminal,
  Minus,
  Link2,
  Image as ImageIcon,
  Table as TableIcon,
  Video,
  Undo2,
  Redo2,
  Loader2,
  ChevronDown,
  X,
} from "lucide-react";

// Lucide React doesn't have a YouTube icon in some versions, so we use a custom inline SVG
const YoutubeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
  </svg>
);

export default function BlogEditor({ value, onChange, onImageUpload }) {
  const [isUploading, setIsUploading] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [showYoutubeModal, setShowYoutubeModal] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [showTableModal, setShowTableModal] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  // Background image uploader
  const uploadAndInsertImage = async (file) => {
    if (!file) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload/editor-image", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to upload image.");
      }

      const data = await res.json();
      editor.chain().focus().setImage({ src: data.secure_url }).run();
      
      // Notify parent of the uploaded image publicId so it can track it
      if (onImageUpload) {
        onImageUpload(data.public_id);
      }
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to upload image inside editor.");
    } finally {
      setIsUploading(false);
    }
  };

  // Configure TipTap Editor
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: { keepMarks: true, keepAttributes: false },
        orderedList: { keepMarks: true, keepAttributes: false },
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Youtube.configure({
        width: 640,
        height: 480,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "editor-link",
        },
      }),
      Image.configure({
        inline: true,
        allowBase64: true,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value || "<p>Start writing your thoughts here...</p>",
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: "prose prose-slate max-w-none focus:outline-none min-h-[400px] p-4 text-[var(--text-primary)]",
      },
      handleDrop: (view, event, slice, moved) => {
        if (!moved && event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
          const file = event.dataTransfer.files[0];
          uploadAndInsertImage(file);
          return true;
        }
        return false;
      },
      handlePaste: (view, event, slice) => {
        if (event.clipboardData && event.clipboardData.files && event.clipboardData.files[0]) {
          const file = event.clipboardData.files[0];
          uploadAndInsertImage(file);
          return true;
        }
        return false;
      },
    },
  });

  // Track initial value loading
  useEffect(() => {
    if (editor && value && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  if (!editor) return null;

  // Formatting actions
  const setLink = () => {
    if (linkUrl) {
      editor.chain().focus().extendMarkRange("link").setLink({ href: linkUrl }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
    setLinkUrl("");
    setShowLinkModal(false);
  };

  const addYoutubeVideo = () => {
    if (youtubeUrl) {
      editor.chain().focus().setYoutubeVideo({ src: youtubeUrl }).run();
    }
    setYoutubeUrl("");
    setShowYoutubeModal(false);
  };

  const insertTable = () => {
    editor.chain().focus().insertTable({ rows: tableRows, cols: tableCols, withHeaderRow: true }).run();
    setShowTableModal(false);
  };

  const triggerLocalImageUpload = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = e.target.files?.[0];
      if (file) uploadAndInsertImage(file);
    };
    input.click();
  };

  return (
    <div className="blog-editor-wrap relative border border-[var(--border-color)] rounded-2xl bg-[var(--bg-secondary)] overflow-hidden transition-all duration-300 shadow-sm focus-within:ring-2 focus-within:ring-blue-600/10 focus-within:border-blue-600">
      
      {/* Editor overlay loader */}
      {isUploading && (
        <div className="blog-editor-overlay-loader absolute inset-0 z-50 flex items-center justify-center gap-3 bg-[var(--bg-primary)]/80 backdrop-blur-xs text-[var(--text-primary)] font-semibold text-sm">
          <Loader2 size={18} className="animate-spin text-blue-600" />
          <span>Uploading Image...</span>
        </div>
      )}

      {/* Formatting Toolbar */}
      <div className="blog-editor-toolbar flex flex-wrap items-center gap-1.5 p-3 bg-slate-50/50 dark:bg-slate-900/30 border-b border-[var(--border-color)] select-none">
        
        {/* Headings dropdown */}
        <div className="blog-editor-dropdown relative group">
          <button
            type="button"
            className="blog-editor-dropdown-trigger inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-blue-50/30 dark:hover:bg-blue-950/20 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors cursor-pointer"
          >
            <span>Paragraph / Headings</span>
            <ChevronDown size={12} />
          </button>
          <div className="blog-editor-dropdown-menu absolute left-0 top-full mt-1 z-30 hidden group-hover:block w-44 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl shadow-lg py-1.5 overflow-hidden">
            <button
              type="button"
              onClick={() => editor.chain().focus().setParagraph().run()}
              className={`blog-editor-dropdown-item w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-all duration-200 ${
                editor.isActive("paragraph")
                  ? "bg-blue-600 text-white font-bold"
                  : "text-[var(--text-primary)] hover:bg-blue-50/50 dark:hover:bg-blue-950/30 hover:text-blue-600 dark:hover:text-blue-400"
              }`}
            >
              Paragraph
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              className={`blog-editor-dropdown-item w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-all duration-200 ${
                editor.isActive("heading", { level: 1 })
                  ? "bg-blue-600 text-white font-bold"
                  : "text-[var(--text-primary)] hover:bg-blue-50/50 dark:hover:bg-blue-950/30 hover:text-blue-600 dark:hover:text-blue-400"
              }`}
            >
              Heading 1
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              className={`blog-editor-dropdown-item w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-all duration-200 ${
                editor.isActive("heading", { level: 2 })
                  ? "bg-blue-600 text-white font-bold"
                  : "text-[var(--text-primary)] hover:bg-blue-50/50 dark:hover:bg-blue-950/30 hover:text-blue-600 dark:hover:text-blue-400"
              }`}
            >
              Heading 2
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              className={`blog-editor-dropdown-item w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-all duration-200 ${
                editor.isActive("heading", { level: 3 })
                  ? "bg-blue-600 text-white font-bold"
                  : "text-[var(--text-primary)] hover:bg-blue-50/50 dark:hover:bg-blue-950/30 hover:text-blue-600 dark:hover:text-blue-400"
              }`}
            >
              Heading 3
            </button>
          </div>
        </div>

        <div className="blog-editor-divider w-[1px] h-5 bg-[var(--border-color)] mx-1" />

        {/* Formatting Marks */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("bold")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Bold"
        >
          <Bold size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("italic")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Italic"
        >
          <Italic size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("underline")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Underline"
        >
          <UnderlineIcon size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("strike")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Strikethrough"
        >
          <Strikethrough size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("highlight")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Highlight Text"
        >
          <Highlighter size={15} />
        </button>

        <div className="blog-editor-divider w-[1px] h-5 bg-[var(--border-color)] mx-1" />

        {/* Text Alignment */}
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive({ textAlign: "left" })
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Align Left"
        >
          <AlignLeft size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive({ textAlign: "center" })
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Align Center"
        >
          <AlignCenter size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive({ textAlign: "right" })
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Align Right"
        >
          <AlignRight size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("justify").run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive({ textAlign: "justify" })
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Align Justify"
        >
          <AlignJustify size={15} />
        </button>

        <div className="blog-editor-divider w-[1px] h-5 bg-[var(--border-color)] mx-1" />

        {/* Lists */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("bulletList")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Bullet List"
        >
          <List size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("orderedList")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Numbered List"
        >
          <ListOrdered size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("taskList")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Task Checklist"
        >
          <CheckSquare size={15} />
        </button>

        <div className="blog-editor-divider w-[1px] h-5 bg-[var(--border-color)] mx-1" />

        {/* Blocks */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("blockquote")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Blockquote"
        >
          <Quote size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("codeBlock")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Code Block"
        >
          <Terminal size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("code")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Inline Code"
        >
          <Code size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className="blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border border-transparent"
          title="Horizontal Rule Line"
        >
          <Minus size={15} />
        </button>

        <div className="blog-editor-divider w-[1px] h-5 bg-[var(--border-color)] mx-1" />

        {/* Links, Images, Tables & Video Embeds */}
        <button
          type="button"
          onClick={() => {
            setLinkUrl(editor.getAttributes("link").href || "");
            setShowLinkModal(true);
          }}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("link")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Insert URL Link"
        >
          <Link2 size={15} />
        </button>

        <button
          type="button"
          onClick={triggerLocalImageUpload}
          className="blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border border-transparent"
          title="Upload Content Image"
        >
          <ImageIcon size={15} />
        </button>

        <button
          type="button"
          onClick={() => setShowTableModal(true)}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("table")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Insert Grid Table"
        >
          <TableIcon size={15} />
        </button>

        <button
          type="button"
          onClick={() => setShowYoutubeModal(true)}
          className={`blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer border ${
            editor.isActive("youtube")
              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/50"
              : "text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border-transparent"
          }`}
          title="Embed YouTube Video"
        >
          <Video size={15} />
        </button>

        <div className="blog-editor-divider w-[1px] h-5 bg-[var(--border-color)] mx-1" />

        {/* Undo/Redo */}
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className="blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border border-transparent disabled:opacity-40 disabled:pointer-events-none"
          title="Undo"
        >
          <Undo2 size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className="blog-editor-toolbar-btn p-2 rounded-lg transition-all duration-200 cursor-pointer text-[var(--text-secondary)] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border border-transparent disabled:opacity-40 disabled:pointer-events-none"
          title="Redo"
        >
          <Redo2 size={15} />
        </button>

        {/* Color picker circle */}
        <input
          type="color"
          onInput={(e) => editor.chain().focus().setColor(e.target.value).run()}
          value={editor.getAttributes("textStyle").color || "#ffffff"}
          className="blog-editor-color-picker w-6.5 h-6.5 rounded-full border border-[var(--border-color)] cursor-pointer overflow-hidden p-0 bg-transparent outline-none flex-shrink-0"
          title="Text Color"
        />

      </div>

      {/* Editor Content Area */}
      <div className="editor-rich-content bg-[var(--bg-secondary)] min-h-[400px] border-t border-[var(--border-color)]">
        <EditorContent editor={editor} />
      </div>

      {/* Link Insertion Modal Dialog */}
      {showLinkModal && (
        <div className="blog-editor-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="blog-editor-modal-card bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-4">
            <div className="blog-editor-modal-header flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <h3 className="blog-editor-modal-title text-sm font-bold text-[var(--text-primary)]">Add Web Link URL</h3>
              <button type="button" onClick={() => setShowLinkModal(false)} className="blog-editor-modal-close-btn text-[var(--text-secondary)] hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <input
              type="url"
              placeholder="https://example.com"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="blog-editor-modal-input w-full px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 text-sm transition-all duration-200 placeholder-[var(--text-muted)]"
            />
            <div className="blog-editor-modal-actions flex items-center justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setShowLinkModal(false)} className="cancel px-4 py-2 text-xs font-semibold rounded-xl text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">Cancel</button>
              <button type="button" onClick={setLink} className="confirm px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-md shadow-blue-500/10 cursor-pointer">Apply Link</button>
            </div>
          </div>
        </div>
      )}

      {/* YouTube Embed Modal Dialog */}
      {showYoutubeModal && (
        <div className="blog-editor-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="blog-editor-modal-card wide bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-6 w-full max-w-md flex flex-col gap-4">
            <div className="blog-editor-modal-header flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <h3 className="blog-editor-modal-title text-sm font-bold text-[var(--text-primary)]">Embed YouTube Video</h3>
              <button type="button" onClick={() => setShowYoutubeModal(false)} className="blog-editor-modal-close-btn text-[var(--text-secondary)] hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              className="blog-editor-modal-input w-full px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 text-sm transition-all duration-200 placeholder-[var(--text-muted)]"
            />
            <div className="blog-editor-modal-actions flex items-center justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setShowYoutubeModal(false)} className="cancel px-4 py-2 text-xs font-semibold rounded-xl text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">Cancel</button>
              <button type="button" onClick={addYoutubeVideo} className="confirm px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-md shadow-blue-500/10 cursor-pointer">Insert Video</button>
            </div>
          </div>
        </div>
      )}

      {/* Grid Table Creation Modal Dialog */}
      {showTableModal && (
        <div className="blog-editor-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="blog-editor-modal-card bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-4">
            <div className="blog-editor-modal-header flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <h3 className="blog-editor-modal-title text-sm font-bold text-[var(--text-primary)]">Insert Grid Table</h3>
              <button type="button" onClick={() => setShowTableModal(false)} className="blog-editor-modal-close-btn text-[var(--text-secondary)] hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="blog-editor-modal-grid grid grid-cols-2 gap-4">
              <div className="blog-editor-modal-grid-col flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[var(--text-secondary)]">Rows Count</label>
                <input
                  type="number"
                  min="1"
                  max="15"
                  value={tableRows}
                  onChange={(e) => setTableRows(parseInt(e.target.value, 10))}
                  className="blog-editor-modal-input w-full px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 text-sm transition-all duration-200 placeholder-[var(--text-muted)]"
                />
              </div>
              <div className="blog-editor-modal-grid-col flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[var(--text-secondary)]">Columns Count</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={tableCols}
                  onChange={(e) => setTableCols(parseInt(e.target.value, 10))}
                  className="blog-editor-modal-input w-full px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 text-sm transition-all duration-200 placeholder-[var(--text-muted)]"
                />
              </div>
            </div>
            <div className="blog-editor-modal-actions flex items-center justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setShowTableModal(false)} className="cancel px-4 py-2 text-xs font-semibold rounded-xl text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">Cancel</button>
              <button type="button" onClick={insertTable} className="confirm px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-md shadow-blue-500/10 cursor-pointer">Create Table</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
