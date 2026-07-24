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

export default function BlogEditor({ value, onChange }) {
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
    <div className="border border-[var(--border-color)] bg-[var(--bg-primary)] rounded-xl overflow-hidden shadow-sm relative">
      
      {/* Editor overlay loader */}
      {isUploading && (
        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center gap-2 text-white font-semibold text-sm">
          <Loader2 size={18} className="animate-spin" />
          <span>Uploading Image...</span>
        </div>
      )}

      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-[var(--bg-hover)] border-b border-[var(--border-color)] text-[var(--text-secondary)] select-none">
        
        {/* Headings dropdown */}
        <div className="relative group">
          <button
            type="button"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] text-xs font-semibold"
          >
            <span>Paragraph / Headings</span>
            <ChevronDown size={12} />
          </button>
          <div className="absolute left-0 top-full mt-1 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg shadow-lg py-1 hidden group-hover:block z-30 min-w-[150px]">
            <button
              type="button"
              onClick={() => editor.chain().focus().setParagraph().run()}
              className={`w-full text-left px-3 py-1.5 text-xs hover:bg-[var(--bg-hover)] ${editor.isActive("paragraph") ? "font-bold text-[var(--primary)]" : ""}`}
            >
              Paragraph
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              className={`w-full text-left px-3 py-1.5 text-xs hover:bg-[var(--bg-hover)] ${editor.isActive("heading", { level: 1 }) ? "font-bold text-[var(--primary)]" : ""}`}
            >
              Heading 1
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              className={`w-full text-left px-3 py-1.5 text-xs hover:bg-[var(--bg-hover)] ${editor.isActive("heading", { level: 2 }) ? "font-bold text-[var(--primary)]" : ""}`}
            >
              Heading 2
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              className={`w-full text-left px-3 py-1.5 text-xs hover:bg-[var(--bg-hover)] ${editor.isActive("heading", { level: 3 }) ? "font-bold text-[var(--primary)]" : ""}`}
            >
              Heading 3
            </button>
          </div>
        </div>

        <div className="h-4 w-[1px] bg-[var(--border-color)] mx-1" />

        {/* Formatting Marks */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("bold") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Bold"
        >
          <Bold size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("italic") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Italic"
        >
          <Italic size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("underline") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Underline"
        >
          <UnderlineIcon size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("strike") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Strikethrough"
        >
          <Strikethrough size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("highlight") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Highlight Text"
        >
          <Highlighter size={15} />
        </button>

        <div className="h-4 w-[1px] bg-[var(--border-color)] mx-1" />

        {/* Text Alignment */}
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive({ textAlign: "left" }) ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Align Left"
        >
          <AlignLeft size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive({ textAlign: "center" }) ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Align Center"
        >
          <AlignCenter size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive({ textAlign: "right" }) ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Align Right"
        >
          <AlignRight size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("justify").run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive({ textAlign: "justify" }) ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Align Justify"
        >
          <AlignJustify size={15} />
        </button>

        <div className="h-4 w-[1px] bg-[var(--border-color)] mx-1" />

        {/* Lists */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("bulletList") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Bullet List"
        >
          <List size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("orderedList") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Numbered List"
        >
          <ListOrdered size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("taskList") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Task Checklist"
        >
          <CheckSquare size={15} />
        </button>

        <div className="h-4 w-[1px] bg-[var(--border-color)] mx-1" />

        {/* Blocks */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("blockquote") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Blockquote"
        >
          <Quote size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("codeBlock") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Code Block"
        >
          <Terminal size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("code") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Inline Code"
        >
          <Code size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className="p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)]"
          title="Horizontal Rule Line"
        >
          <Minus size={15} />
        </button>

        <div className="h-4 w-[1px] bg-[var(--border-color)] mx-1" />

        {/* Links, Images, Tables & Video Embeds */}
        <button
          type="button"
          onClick={() => {
            setLinkUrl(editor.getAttributes("link").href || "");
            setShowLinkModal(true);
          }}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("link") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Insert URL Link"
        >
          <Link2 size={15} />
        </button>

        <button
          type="button"
          onClick={triggerLocalImageUpload}
          className="p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)]"
          title="Upload Content Image"
        >
          <ImageIcon size={15} />
        </button>

        <button
          type="button"
          onClick={() => setShowTableModal(true)}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("table") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Insert Grid Table"
        >
          <TableIcon size={15} />
        </button>

        <button
          type="button"
          onClick={() => setShowYoutubeModal(true)}
          className={`p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] ${editor.isActive("youtube") ? "bg-[var(--primary-glow)] text-[var(--primary)]" : ""}`}
          title="Embed YouTube Video"
        >
          <Video size={15} />
        </button>

        <div className="h-4 w-[1px] bg-[var(--border-color)] mx-1" />

        {/* Undo/Redo */}
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className="p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none"
          title="Undo"
        >
          <Undo2 size={15} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className="p-1.5 rounded-lg hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none"
          title="Redo"
        >
          <Redo2 size={15} />
        </button>

        {/* Color picker circle */}
        <input
          type="color"
          onInput={(e) => editor.chain().focus().setColor(e.target.value).run()}
          value={editor.getAttributes("textStyle").color || "#ffffff"}
          className="w-5 h-5 rounded cursor-pointer border border-[var(--border-color)] bg-transparent p-0"
          title="Text Color"
        />

      </div>

      {/* Editor Content Area */}
      <div className="editor-rich-content bg-[var(--bg-primary)]">
        <EditorContent editor={editor} />
      </div>

      {/* Link Insertion Modal Dialog */}
      {showLinkModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 rounded-2xl w-full max-w-sm shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <h3 className="font-bold text-[var(--text-primary)] text-sm">Add Web Link URL</h3>
              <button type="button" onClick={() => setShowLinkModal(false)} className="text-[var(--text-secondary)] hover:text-rose-500">
                <X size={16} />
              </button>
            </div>
            <input
              type="url"
              placeholder="https://example.com"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="form-control w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowLinkModal(false)} className="btn btn-secondary text-xs py-2 px-4 rounded-xl">Cancel</button>
              <button type="button" onClick={setLink} className="btn btn-primary text-xs py-2 px-4 rounded-xl font-bold">Apply Link</button>
            </div>
          </div>
        </div>
      )}

      {/* YouTube Embed Modal Dialog */}
      {showYoutubeModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 rounded-2xl w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <h3 className="font-bold text-[var(--text-primary)] text-sm">Embed YouTube Video</h3>
              <button type="button" onClick={() => setShowYoutubeModal(false)} className="text-[var(--text-secondary)] hover:text-rose-500">
                <X size={16} />
              </button>
            </div>
            <input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              className="form-control w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowYoutubeModal(false)} className="btn btn-secondary text-xs py-2 px-4 rounded-xl">Cancel</button>
              <button type="button" onClick={addYoutubeVideo} className="btn btn-primary text-xs py-2 px-4 rounded-xl font-bold">Insert Video</button>
            </div>
          </div>
        </div>
      )}

      {/* Grid Table Creation Modal Dialog */}
      {showTableModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
          <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 rounded-2xl w-full max-w-sm shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <h3 className="font-bold text-[var(--text-primary)] text-sm">Insert Grid Table</h3>
              <button type="button" onClick={() => setShowTableModal(false)} className="text-[var(--text-secondary)] hover:text-rose-500">
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1 font-semibold">Rows Count</label>
                <input
                  type="number"
                  min="1"
                  max="15"
                  value={tableRows}
                  onChange={(e) => setTableRows(parseInt(e.target.value, 10))}
                  className="form-control w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1 font-semibold">Columns Count</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={tableCols}
                  onChange={(e) => setTableCols(parseInt(e.target.value, 10))}
                  className="form-control w-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowTableModal(false)} className="btn btn-secondary text-xs py-2 px-4 rounded-xl">Cancel</button>
              <button type="button" onClick={insertTable} className="btn btn-primary text-xs py-2 px-4 rounded-xl font-bold">Create Table</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
